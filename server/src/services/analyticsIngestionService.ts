import crypto from 'node:crypto';
import { z } from 'zod';
import type { DatabaseAdapter } from '../database/db.js';

export const ALLOWED_EVENT_TYPES = [
  'page_view',
  'session_started',
  'journey_started',
  'language_selection_completed',
  'theatre_selection_completed',
  'ott_selection_completed',
  'rewatch_selection_completed',
  'favourite_theatre_selected',
  'favourite_ott_selected',
  'top_five_completed',
  'ticket_price_completed',
  'report_generated',
  'report_slide_viewed',
  'story_downloaded',
  'share_clicked',
  'native_share_completed',
  'journey_restarted',
] as const;

const DEVICE_TYPES = ['mobile', 'tablet', 'desktop', 'unknown'] as const;

function sanitizeReferrerDomain(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = trimmed.includes('://') ? new URL(trimmed) : new URL(`https://${trimmed}`);
    return url.hostname.toLowerCase().slice(0, 120);
  } catch {
    return trimmed.replace(/[^a-zA-Z0-9.-]/g, '').toLowerCase().slice(0, 120) || null;
  }
}

function sanitizeTag(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/[^\w.-]/g, '').slice(0, 80);
  return cleaned || null;
}

const FORBIDDEN_META_KEYS = new Set(['email', 'password', 'ip', 'ipaddress', 'username', 'name', 'token']);

function sanitizeMetadata(meta: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!meta) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta).slice(0, 15)) {
    if (FORBIDDEN_META_KEYS.has(k.toLowerCase())) continue;
    if (typeof v === 'string') {
      out[k] = v.slice(0, 120);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = v;
    } else if (typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

export const sessionSchema = z.object({
  visitorId: z.string().uuid(),
  sessionId: z.string().uuid(),
  deviceType: z.enum(DEVICE_TYPES).default('unknown'),
  referrerDomain: z.string().max(255).nullable().optional(),
  utmSource: z.string().max(100).nullable().optional(),
  utmMedium: z.string().max(100).nullable().optional(),
  utmCampaign: z.string().max(100).nullable().optional(),
});

export const journeySchema = z.object({
  visitorId: z.string().uuid(),
  sessionId: z.string().uuid(),
  journeyId: z.string().uuid(),
  status: z.enum(['in_progress', 'completed', 'restarted']).default('in_progress'),
  currentStage: z.string().trim().min(1).max(60).default('landing'),
  catalogueVersion: z.string().trim().min(1).max(40).default('2026.1'),
});

export const singleEventSchema = z.object({
  eventId: z.string().uuid(),
  visitorId: z.string().uuid(),
  sessionId: z.string().uuid(),
  journeyId: z.string().uuid().nullable().optional(),
  eventType: z.enum(ALLOWED_EVENT_TYPES),
  metadata: z.record(z.unknown()).optional(),
  timestamp: z.string().datetime().optional(),
});

export const eventsBatchSchema = z.union([
  z.object({ events: z.array(singleEventSchema).min(1).max(25) }),
  singleEventSchema,
]);

export const reportSubmissionSchema = z.object({
  visitorId: z.string().uuid(),
  sessionId: z.string().uuid(),
  journeyId: z.string().uuid(),
  userName: z.string().trim().max(120).nullable().optional(),
  totalUniqueMovies: z.number().int().min(0).max(2000),
  theatreUniqueMovies: z.number().int().min(0).max(2000),
  ottUniqueMovies: z.number().int().min(0).max(2000),
  bothPlatformMovies: z.number().int().min(0).max(2000),
  theatreViewings: z.number().int().min(0).max(5000),
  ottViewings: z.number().int().min(0).max(5000),
  totalRewatches: z.number().int().min(0).max(5000).optional(),
  theatreMinutes: z.number().int().min(0).max(500_000),
  ottMinutes: z.number().int().min(0).max(500_000),
  averageTicketPrice: z.number().int().min(0).max(10_000).nullable().optional(),
  languagesCount: z.number().int().min(0).max(50),
  mostWatchedLanguage: z.string().trim().max(40).nullable().optional(),
  languageBreakdown: z
    .array(
      z.object({
        code: z.string().trim().max(16),
        englishName: z.string().trim().max(40),
        count: z.number().int().min(0).max(2000),
      })
    )
    .max(30)
    .default([]),
  favouriteTheatreMovieId: z.number().int().positive().nullable().optional(),
  favouriteOttMovieId: z.number().int().positive().nullable().optional(),
  mostRewatchedMovieId: z.number().int().positive().nullable().optional(),
  topFiveMovieIds: z.array(z.number().int().positive()).max(5).default([]),
  movieCounts: z
    .array(
      z.object({
        tmdbMovieId: z.number().int().positive(),
        theatreCount: z.number().int().min(0).max(100),
        ottCount: z.number().int().min(0).max(100),
      })
    )
    .max(500)
    .default([]),
  cinemaPersonality: z.string().trim().min(1).max(80),
  catalogueVersion: z.string().trim().max(40).default('2026.1'),
});

export function createAnalyticsIngestionService(db: DatabaseAdapter) {
  async function ensureVisitorAndSession(params: {
    visitorId: string;
    sessionId: string;
    deviceType?: string;
    referrerDomain?: string | null;
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
  }) {
    const now = new Date().toISOString();
    const refDomain = sanitizeReferrerDomain(params.referrerDomain);
    const utmSource = sanitizeTag(params.utmSource);
    const utmMedium = sanitizeTag(params.utmMedium);
    const utmCampaign = sanitizeTag(params.utmCampaign);

    await db.execute(
      `INSERT INTO visitors (id, first_seen_at, last_seen_at, first_referrer_domain, first_utm_source, first_utm_campaign, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT(id) DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at`,
      [params.visitorId, now, now, refDomain, utmSource, utmCampaign, now]
    );

    await db.execute(
      `INSERT INTO sessions (id, visitor_id, started_at, last_activity_at, device_type, referrer_domain, utm_source, utm_medium, utm_campaign)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT(id) DO UPDATE SET last_activity_at = EXCLUDED.last_activity_at`,
      [
        params.sessionId,
        params.visitorId,
        now,
        now,
        params.deviceType ?? 'unknown',
        refDomain,
        utmSource,
        utmMedium,
        utmCampaign,
      ]
    );
  }

  return {
    async upsertSession(input: z.infer<typeof sessionSchema>) {
      await ensureVisitorAndSession(input);
    },

    async upsertJourney(input: z.infer<typeof journeySchema>) {
      await ensureVisitorAndSession({
        visitorId: input.visitorId,
        sessionId: input.sessionId,
      });

      const now = new Date().toISOString();
      const completedAt = input.status === 'completed' ? now : null;

      await db.execute(
        `INSERT INTO journeys (id, visitor_id, session_id, status, current_stage, started_at, completed_at, catalogue_version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT(id) DO UPDATE SET
           status = CASE WHEN journeys.status = 'completed' AND EXCLUDED.status != 'restarted' THEN 'completed' ELSE EXCLUDED.status END,
           current_stage = EXCLUDED.current_stage,
           completed_at = COALESCE(journeys.completed_at, EXCLUDED.completed_at)`,
        [
          input.journeyId,
          input.visitorId,
          input.sessionId,
          input.status,
          input.currentStage,
          now,
          completedAt,
          input.catalogueVersion,
        ]
      );
    },

    async recordEvents(events: Array<z.infer<typeof singleEventSchema>>) {
      if (events.length === 0) return { accepted: 0 };
      const first = events[0];
      await ensureVisitorAndSession({
        visitorId: first.visitorId,
        sessionId: first.sessionId,
      });

      const now = new Date().toISOString();
      for (const ev of events) {
        if (ev.journeyId) {
          await db.execute(
            `INSERT INTO journeys (id, visitor_id, session_id, status, current_stage, started_at, catalogue_version)
             VALUES ($1, $2, $3, 'in_progress', $4, $5, '2026.1')
             ON CONFLICT(id) DO NOTHING`,
            [ev.journeyId, ev.visitorId, ev.sessionId, ev.eventType, now]
          );
        }

        const sanitizedMeta = sanitizeMetadata(ev.metadata);
        const createdAt = ev.timestamp ?? now;
        await db.execute(
          `INSERT INTO analytics_events (id, visitor_id, session_id, journey_id, event_type, metadata, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT(id) DO NOTHING`,
          [
            ev.eventId,
            ev.visitorId,
            ev.sessionId,
            ev.journeyId ?? null,
            ev.eventType,
            JSON.stringify(sanitizedMeta),
            createdAt,
          ]
        );
      }
      return { accepted: events.length };
    },

    async saveReport(input: z.infer<typeof reportSubmissionSchema>) {
      await ensureVisitorAndSession({
        visitorId: input.visitorId,
        sessionId: input.sessionId,
      });

      const now = new Date().toISOString();
      const totalViewings = input.theatreViewings + input.ottViewings;
      const totalMinutes = input.theatreMinutes + input.ottMinutes;
      const estimatedTicketExpense =
        input.averageTicketPrice !== null && input.averageTicketPrice !== undefined
          ? input.theatreViewings * input.averageTicketPrice
          : 0;
      const totalRewatches =
        input.totalRewatches !== undefined
          ? input.totalRewatches
          : Math.max(0, totalViewings - input.totalUniqueMovies);

      const reportId = await db.withTransaction(async (tx) => {
        await tx.execute(
          `INSERT INTO journeys (id, visitor_id, session_id, status, current_stage, started_at, completed_at, catalogue_version)
           VALUES ($1, $2, $3, 'completed', 'report_generated', $4, $5, $6)
           ON CONFLICT(id) DO UPDATE SET
             status = 'completed',
             current_stage = 'report_generated',
             completed_at = COALESCE(journeys.completed_at, EXCLUDED.completed_at)`,
          [
            input.journeyId,
            input.visitorId,
            input.sessionId,
            now,
            now,
            input.catalogueVersion,
          ]
        );

        const existing = await tx.query<{ id: string }>(
          'SELECT id FROM reports WHERE journey_id = $1',
          [input.journeyId]
        );
        const id = existing[0]?.id ?? crypto.randomUUID();

        await tx.execute(
          `INSERT INTO reports (
            id, journey_id, visitor_id, user_name, total_unique_movies, theatre_unique_movies,
            ott_unique_movies, both_platform_movies, theatre_viewings, ott_viewings,
            total_viewings, total_rewatches, theatre_minutes, ott_minutes, total_minutes,
            estimated_ticket_expense, average_ticket_price, languages_count,
            most_watched_language, language_breakdown, favourite_theatre_movie_id,
            favourite_ott_movie_id, most_rewatched_movie_id, cinema_personality,
            catalogue_version, report_version, created_at, updated_at
          ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28
          )
          ON CONFLICT(journey_id) DO UPDATE SET
            user_name = COALESCE(EXCLUDED.user_name, reports.user_name),
            total_unique_movies = EXCLUDED.total_unique_movies,
            theatre_unique_movies = EXCLUDED.theatre_unique_movies,
            ott_unique_movies = EXCLUDED.ott_unique_movies,
            both_platform_movies = EXCLUDED.both_platform_movies,
            theatre_viewings = EXCLUDED.theatre_viewings,
            ott_viewings = EXCLUDED.ott_viewings,
            total_viewings = EXCLUDED.total_viewings,
            total_rewatches = EXCLUDED.total_rewatches,
            theatre_minutes = EXCLUDED.theatre_minutes,
            ott_minutes = EXCLUDED.ott_minutes,
            total_minutes = EXCLUDED.total_minutes,
            estimated_ticket_expense = EXCLUDED.estimated_ticket_expense,
            average_ticket_price = EXCLUDED.average_ticket_price,
            languages_count = EXCLUDED.languages_count,
            most_watched_language = EXCLUDED.most_watched_language,
            language_breakdown = EXCLUDED.language_breakdown,
            favourite_theatre_movie_id = EXCLUDED.favourite_theatre_movie_id,
            favourite_ott_movie_id = EXCLUDED.favourite_ott_movie_id,
            most_rewatched_movie_id = EXCLUDED.most_rewatched_movie_id,
            cinema_personality = EXCLUDED.cinema_personality,
            updated_at = EXCLUDED.updated_at`,
          [
            id,
            input.journeyId,
            input.visitorId,
            input.userName ? input.userName.trim() : null,
            input.totalUniqueMovies,
            input.theatreUniqueMovies,
            input.ottUniqueMovies,
            input.bothPlatformMovies,
            input.theatreViewings,
            input.ottViewings,
            totalViewings,
            totalRewatches,
            input.theatreMinutes,
            input.ottMinutes,
            totalMinutes,
            estimatedTicketExpense,
            input.averageTicketPrice ?? null,
            input.languagesCount,
            input.mostWatchedLanguage ?? null,
            JSON.stringify(input.languageBreakdown),
            input.favouriteTheatreMovieId ?? null,
            input.favouriteOttMovieId ?? null,
            input.mostRewatchedMovieId ?? null,
            input.cinemaPersonality,
            input.catalogueVersion,
            '2026.v1',
            now,
            now,
          ]
        );

        await tx.execute('DELETE FROM report_favourites WHERE report_id = $1', [id]);
        for (let i = 0; i < input.topFiveMovieIds.length; i += 1) {
          await tx.execute(
            `INSERT INTO report_favourites (id, report_id, tmdb_movie_id, rank, category)
             VALUES ($1, $2, $3, $4, 'top_five')`,
            [crypto.randomUUID(), id, input.topFiveMovieIds[i], i + 1]
          );
        }

        if (input.movieCounts.length > 0) {
          await tx.execute('DELETE FROM report_movie_counts WHERE report_id = $1', [id]);
          for (const mc of input.movieCounts) {
            const total = mc.theatreCount + mc.ottCount;
            if (total <= 0) continue;
            await tx.execute(
              `INSERT INTO report_movie_counts (id, report_id, tmdb_movie_id, theatre_count, ott_count, total_count)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [crypto.randomUUID(), id, mc.tmdbMovieId, mc.theatreCount, mc.ottCount, total]
            );
          }
        }

        return id;
      });

      return { reportId };
    },

    async pruneExpiredAnalytics(retentionDays: number): Promise<{ deletedEvents: number }> {
      const cutoff = new Date(Date.now() - retentionDays * 86_400_000).toISOString();
      const res = await db.execute('DELETE FROM analytics_events WHERE created_at < $1', [cutoff]);
      return { deletedEvents: res.rowCount };
    },
  };
}
