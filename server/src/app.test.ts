import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { createDatabase, type DatabaseAdapter } from './database/db.js';
import { seedFixtureCatalogue } from './services/syncService.js';

describe('DBC Cinema Wrapped REST API', () => {
  let db: DatabaseAdapter;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    db = createDatabase(':memory:');
    await db.init();
    await seedFixtureCatalogue(db);
    app = createApp(db);
  });

  afterAll(async () => {
    await db.close();
  });

  it('returns healthy status with catalogue metadata', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.totalMovies).toBeGreaterThanOrEqual(500);
    expect(res.body.isFixtureData).toBe(true);
  });

  it('returns catalogue stats and language breakdown', async () => {
    const statsRes = await request(app).get('/api/catalogue/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalMovies).toBeGreaterThanOrEqual(500);
    expect(Array.isArray(statsRes.body.samplePosters)).toBe(true);

    const langRes = await request(app).get('/api/movies/languages');
    expect(langRes.status).toBe(200);
    const tamil = langRes.body.languages.find((l: { code: string }) => l.code === 'ta');
    expect(tamil).toBeDefined();
    expect(tamil.count).toBeGreaterThanOrEqual(100);
  });

  it('filters movies by language and differentiates quick vs full mode', async () => {
    const fullRes = await request(app).get('/api/movies?languages=ta&mode=full&limit=500');
    expect(fullRes.status).toBe(200);
    expect(fullRes.body.movies.every((m: { originalLanguage: string }) => m.originalLanguage === 'ta')).toBe(true);

    const quickRes = await request(app).get('/api/movies?languages=ta,ml&mode=quick&limit=200');
    expect(quickRes.status).toBe(200);
    expect(quickRes.body.total).toBeLessThanOrEqual(90);
    expect(quickRes.body.total).toBeGreaterThanOrEqual(50);
  });

  it('searches movies and handles invalid search queries gracefully', async () => {
    const badRes = await request(app).get('/api/movies/search?q=');
    expect(badRes.status).toBe(400);

    const searchRes = await request(app).get('/api/movies/search?q=Kaveri');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.movies.length).toBeGreaterThan(0);
  });

  it('protects admin sync endpoint and blocks invalid poster proxy paths', async () => {
    const adminRes = await request(app).post('/api/admin/sync');
    expect(adminRes.status).toBe(403);

    const proxyRes = await request(app).get('/api/movies/poster-proxy?path=https://evil.example/ssrf.jpg');
    expect(proxyRes.status).toBe(400);
  });

  it('validates external TMDB search and add-from-tmdb endpoints', async () => {
    const badSearch = await request(app).get('/api/movies/search-tmdb?q=');
    expect(badSearch.status).toBe(400);

    const badAdd = await request(app).post('/api/movies/add-from-tmdb').send({ tmdbId: -5 });
    expect(badAdd.status).toBe(400);
  });
});
