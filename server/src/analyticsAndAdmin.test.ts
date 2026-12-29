import crypto from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { createDatabase, type DatabaseAdapter } from './database/db.js';
import { hashPassword } from './utils/password.js';

describe('Analytics & Admin Module', () => {
  let db: DatabaseAdapter;
  let app: ReturnType<typeof createApp>;
  const adminEmail = 'prasannavijay32@gmail.com';
  const initialPassword = 'TestAdminPassword!2026';

  beforeAll(async () => {
    db = createDatabase(':memory:');
    await db.init();
    app = createApp(db);

    const hash = await hashPassword(initialPassword);
    const now = new Date().toISOString();
    await db.execute(
      `INSERT INTO admin_users (id, email, password_hash, role, is_active, failed_attempts, created_at, updated_at)
       VALUES ($1, $2, $3, 'admin', $4, 0, $5, $6)`,
      [crypto.randomUUID(), adminEmail, hash, true, now, now]
    );
  });

  afterAll(async () => {
    await db.close();
  });

  it('reports database readiness on GET /api/ready', async () => {
    const res = await request(app).get('/api/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  it('rejects unauthenticated admin API access with 401', async () => {
    const res = await request(app).get('/api/admin/dashboard');
    expect(res.status).toBe(401);

    const exportRes = await request(app).get('/api/admin/export');
    expect(exportRes.status).toBe(401);
  });

  it('ingests anonymous visitor, session, deduplicated events, and idempotent reports', async () => {
    const visitorId = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    const journeyId = crypto.randomUUID();
    const eventId = crypto.randomUUID();

    const sessRes = await request(app).post('/api/analytics/session').send({
      visitorId,
      sessionId,
      deviceType: 'mobile',
      utmSource: 'instagram',
      utmMedium: 'social',
      utmCampaign: 'wrapped2026',
    });
    expect(sessRes.status).toBe(204);

    // Duplicate eventId should be accepted idempotently without creating 2 rows
    const evPayload = {
      events: [
        {
          eventId,
          visitorId,
          sessionId,
          journeyId,
          eventType: 'story_downloaded',
          metadata: { card: '17' },
        },
        {
          eventId,
          visitorId,
          sessionId,
          journeyId,
          eventType: 'story_downloaded',
          metadata: { card: '17' },
        },
      ],
    };
    const evRes = await request(app).post('/api/analytics/events').send(evPayload);
    expect(evRes.status).toBe(202);

    const evCount = await db.query<{ c: number }>('SELECT COUNT(*) AS c FROM analytics_events');
    expect(Number(evCount[0].c)).toBe(1);

    const reportPayload = {
      visitorId,
      sessionId,
      journeyId,
      userName: 'Karthik',
      totalUniqueMovies: 5,
      theatreUniqueMovies: 3,
      ottUniqueMovies: 2,
      bothPlatformMovies: 0,
      theatreViewings: 4,
      ottViewings: 2,
      totalRewatches: 1,
      theatreMinutes: 600,
      ottMinutes: 240,
      averageTicketPrice: 200,
      languagesCount: 2,
      mostWatchedLanguage: 'Tamil',
      languageBreakdown: [
        { code: 'ta', englishName: 'Tamil', count: 4 },
        { code: 'en', englishName: 'English', count: 1 },
      ],
      favouriteTheatreMovieId: 1001,
      favouriteOttMovieId: 1002,
      mostRewatchedMovieId: 1001,
      topFiveMovieIds: [1001, 1002],
      movieCounts: [{ tmdbMovieId: 1001, theatreCount: 4, ottCount: 0 }],
      cinemaPersonality: 'The First-Day FDFS Fan',
    };

    const r1 = await request(app).post('/api/analytics/report').send(reportPayload);
    expect(r1.status).toBe(201);
    const r2 = await request(app).post('/api/analytics/report').send(reportPayload);
    expect(r2.status).toBe(201);

    const repRows = await db.query<{ c: number }>('SELECT COUNT(*) AS c FROM reports');
    expect(Number(repRows[0].c)).toBe(1);
  });

  it('authenticates admin, enforces CSRF, returns analytics & CSV, and revokes on logout', async () => {
    const badLogin = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: adminEmail, password: 'wrong-password' });
    expect(badLogin.status).toBe(401);

    const loginRes = await request(app)
      .post('/api/admin/auth/login')
      .send({ email: adminEmail, password: initialPassword });
    expect(loginRes.status).toBe(200);
    const cookieHeader = loginRes.headers['set-cookie'];
    expect(cookieHeader).toBeDefined();
    const csrfToken = loginRes.body.admin.csrfToken as string;

    const dashRes = await request(app)
      .get('/api/admin/dashboard?preset=all')
      .set('Cookie', cookieHeader);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.metrics.uniqueVisitors).toBe(1);
    expect(dashRes.body.metrics.reportsGenerated).toBe(1);
    expect(dashRes.body.metrics.storyDownloads).toBe(1);

    const trafficRes = await request(app)
      .get('/api/admin/analytics/traffic?preset=all')
      .set('Cookie', cookieHeader);
    expect(trafficRes.status).toBe(200);
    expect(trafficRes.body.channels.find((c: { channel: string }) => c.channel === 'Instagram')?.sessions).toBe(1);

    const reportsRes = await request(app)
      .get('/api/admin/analytics/reports?preset=all')
      .set('Cookie', cookieHeader);
    expect(reportsRes.status).toBe(200);
    expect(reportsRes.body.records[0].userName).toBe('Karthik');

    const csvRes = await request(app)
      .get('/api/admin/export?preset=all')
      .set('Cookie', cookieHeader);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Karthik');
    expect(csvRes.text).toContain('The First-Day FDFS Fan');

    // Mutating request without CSRF header must fail with 403
    const noCsrfLogout = await request(app)
      .post('/api/admin/auth/logout')
      .set('Cookie', cookieHeader);
    expect(noCsrfLogout.status).toBe(403);

    // Valid logout with CSRF header
    const logoutRes = await request(app)
      .post('/api/admin/auth/logout')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrfToken);
    expect(logoutRes.status).toBe(200);

    // Session cookie should now be revoked
    const afterLogout = await request(app)
      .get('/api/admin/auth/me')
      .set('Cookie', cookieHeader);
    expect(afterLogout.status).toBe(401);
  });
});
