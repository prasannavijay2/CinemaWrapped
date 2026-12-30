import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { DatabaseAdapter } from '../database/db.js';
import { CatalogueService } from '../services/catalogueService.js';
import {
  importSingleTmdbMovie,
  seedFixtureCatalogue,
  syncFromTmdb,
} from '../services/syncService.js';
import { TmdbApiError, TmdbClient } from '../services/tmdbClient.js';

interface SeriesSeasonSummaryDto {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate: string | null;
  posterPath: string | null;
  totalRuntimeMinutes: number;
  episodesWithKnownRuntime: number;
  isRuntimeEstimated: boolean;
}

interface SeriesDetailsDto {
  id: number;
  name: string;
  originalLanguage: string;
  firstAirDate: string;
  posterPath: string | null;
  defaultEpisodeRuntime: number | null;
  seasons: SeriesSeasonSummaryDto[];
}

const SERIES_CACHE_TTL_MS = 60 * 60 * 1000;
const seriesDetailsCache = new Map<number, { value: SeriesDetailsDto; expiresAt: number }>();

function getCachedSeries(id: number): SeriesDetailsDto | null {
  const entry = seriesDetailsCache.get(id);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    seriesDetailsCache.delete(id);
    return null;
  }
  return entry.value;
}

function setCachedSeries(id: number, value: SeriesDetailsDto): void {
  if (seriesDetailsCache.size >= 300) {
    const firstKey = seriesDetailsCache.keys().next().value;
    if (firstKey !== undefined) seriesDetailsCache.delete(firstKey);
  }
  seriesDetailsCache.set(id, { value, expiresAt: Date.now() + SERIES_CACHE_TTL_MS });
}

const moviesQuerySchema = z.object({
  languages: z.string().optional(),
  mode: z.enum(['quick', 'full']).optional().default('full'),
  sort: z.enum(['popularity', 'release_date', 'title']).optional().default('popularity'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(1000).optional().default(24),
  search: z.string().max(100).optional(),
});

const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  languages: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(25),
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const posterProxySchema = z.object({
  path: z.string().regex(/^\/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/),
  size: z.enum(['w185', 'w342', 'w500', 'w780']).optional().default('w500'),
});

const addTmdbBodySchema = z.object({
  tmdbId: z.coerce.number().int().positive(),
});

export function createCatalogueController(db: DatabaseAdapter) {
  const service = new CatalogueService(db);

  return {
    async health(_req: Request, res: Response, next: NextFunction) {
      try {
        const version = await service.getVersion();
        res.json({
          status: 'ok',
          service: 'dbc-cinema-wrapped-api',
          driver: db.driver,
          targetYear: env.CATALOGUE_TARGET_YEAR,
          syncMode: version.syncMode,
          isFixtureData: version.isFixtureData,
          totalMovies: version.totalMovies,
        });
      } catch (err) {
        next(err);
      }
    },

    async getMovies(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = moviesQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid movie query parameters.' });
          return;
        }
        const { languages, mode, sort, page, limit, search } = parsed.data;
        const langList = languages
          ? languages.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
          : [];

        const result = await service.getMovies({
          languages: langList,
          mode,
          sort,
          page,
          limit,
          search,
        });
        res.set('Cache-Control', 'public, max-age=60');
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    async getLanguages(_req: Request, res: Response, next: NextFunction) {
      try {
        const languages = await service.getLanguageSummaries();
        res.set('Cache-Control', 'public, max-age=60');
        res.json({ languages });
      } catch (err) {
        next(err);
      }
    },

    async searchMovies(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = searchQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({ error: 'Search query must be between 1 and 100 characters.' });
          return;
        }
        const langList = parsed.data.languages
          ? parsed.data.languages.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
          : [];
        const movies = await service.searchMovies(parsed.data.q, langList, parsed.data.limit);
        res.json({ movies, total: movies.length });
      } catch (err) {
        next(err);
      }
    },

    async searchTmdb(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = searchQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({ error: 'Search query must be between 1 and 100 characters.' });
          return;
        }
        const result = await service.searchExternalTmdb(parsed.data.q);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    async addMovieFromTmdb(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = addTmdbBodySchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'Valid TMDB movie ID is required.' });
          return;
        }
        const movie = await importSingleTmdbMovie(db, parsed.data.tmdbId);
        res.status(201).json({ movie });
      } catch (err) {
        if (err instanceof Error && err.message.includes('not an eligible')) {
          res.status(400).json({ error: err.message });
          return;
        }
        next(err);
      }
    },

    async searchSeriesTmdb(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = searchQuerySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({ error: 'Search query must be between 1 and 100 characters.' });
          return;
        }
        if (!env.hasTmdbApiKey) {
          res.json({ series: [], tmdbAvailable: false });
          return;
        }
        const client = new TmdbClient(env.TMDB_API_KEY);
        const data = await client.searchTv({ query: parsed.data.q, page: 1 });
        const series = (data.results ?? [])
          .filter((item) => !item.adult)
          .slice(0, 15)
          .map((item) => ({
            id: item.id,
            name: item.name,
            originalName: item.original_name,
            originalLanguage: item.original_language || 'en',
            firstAirDate: item.first_air_date || '',
            posterPath: item.poster_path ?? null,
            voteAverage: item.vote_average ?? 0,
            overview: item.overview || '',
          }));
        res.set('Cache-Control', 'public, max-age=120');
        res.json({ series, tmdbAvailable: true });
      } catch (err) {
        if (err instanceof TmdbApiError && err.statusCode === 404) {
          res.json({ series: [], tmdbAvailable: true });
          return;
        }
        next(err);
      }
    },

    async getSeriesTmdbDetails(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = idParamSchema.safeParse(req.params);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid series ID.' });
          return;
        }
        if (!env.hasTmdbApiKey) {
          res.status(503).json({ error: 'Live TMDB series lookup is unavailable right now.' });
          return;
        }

        const cached = getCachedSeries(parsed.data.id);
        if (cached) {
          res.set('Cache-Control', 'public, max-age=3600');
          res.json({ series: cached });
          return;
        }

        const client = new TmdbClient(env.TMDB_API_KEY);
        const details = await client.getTvDetails(parsed.data.id);

        const validRunTimes = (details.episode_run_time ?? []).filter(
          (r) => typeof r === 'number' && Number.isFinite(r) && r > 0
        );
        const fallbackRuntime =
          validRunTimes.length > 0
            ? Math.round(validRunTimes.reduce((sum, r) => sum + r, 0) / validRunTimes.length)
            : details.last_episode_to_air?.runtime && details.last_episode_to_air.runtime > 0
              ? Math.round(details.last_episode_to_air.runtime)
              : null;

        const regularSeasons = (details.seasons ?? [])
          .filter((s) => s.season_number >= 1 && s.episode_count > 0)
          .sort((a, b) => a.season_number - b.season_number)
          .slice(0, 20);

        const seasonResults: SeriesSeasonSummaryDto[] = [];
        const batchSize = 4;
        for (let i = 0; i < regularSeasons.length; i += batchSize) {
          const chunk = regularSeasons.slice(i, i + batchSize);
          const fetched = await Promise.all(
            chunk.map(async (s): Promise<SeriesSeasonSummaryDto> => {
              try {
                const sd = await client.getTvSeasonDetails(details.id, s.season_number);
                const episodes = sd.episodes ?? [];
                const episodeCount = episodes.length > 0 ? episodes.length : s.episode_count;
                let totalMinutes = 0;
                let knownCount = 0;
                let estimatedCount = 0;

                for (const ep of episodes) {
                  if (typeof ep.runtime === 'number' && ep.runtime > 0) {
                    totalMinutes += Math.round(ep.runtime);
                    knownCount += 1;
                  } else if (fallbackRuntime !== null) {
                    totalMinutes += fallbackRuntime;
                    estimatedCount += 1;
                  }
                }

                // If season episodes list was empty but we have episode_count & fallbackRuntime
                if (episodes.length === 0 && fallbackRuntime !== null) {
                  totalMinutes = s.episode_count * fallbackRuntime;
                  estimatedCount = s.episode_count;
                }

                return {
                  seasonNumber: s.season_number,
                  name: sd.name || s.name || `Season ${s.season_number}`,
                  episodeCount,
                  airDate: sd.air_date ?? s.air_date ?? null,
                  posterPath: sd.poster_path ?? s.poster_path ?? details.poster_path ?? null,
                  totalRuntimeMinutes: totalMinutes,
                  episodesWithKnownRuntime: knownCount,
                  isRuntimeEstimated: estimatedCount > 0 || (knownCount === 0 && episodeCount > 0),
                };
              } catch {
                const estTotal = fallbackRuntime !== null ? s.episode_count * fallbackRuntime : 0;
                return {
                  seasonNumber: s.season_number,
                  name: s.name || `Season ${s.season_number}`,
                  episodeCount: s.episode_count,
                  airDate: s.air_date ?? null,
                  posterPath: s.poster_path ?? details.poster_path ?? null,
                  totalRuntimeMinutes: estTotal,
                  episodesWithKnownRuntime: 0,
                  isRuntimeEstimated: true,
                };
              }
            })
          );
          seasonResults.push(...fetched);
        }

        const dto: SeriesDetailsDto = {
          id: details.id,
          name: details.name,
          originalLanguage: details.original_language || 'en',
          firstAirDate: details.first_air_date || '',
          posterPath: details.poster_path ?? null,
          defaultEpisodeRuntime: fallbackRuntime,
          seasons: seasonResults,
        };

        setCachedSeries(parsed.data.id, dto);
        res.set('Cache-Control', 'public, max-age=3600');
        res.json({ series: dto });
      } catch (err) {
        if (err instanceof TmdbApiError && err.statusCode === 404) {
          res.status(404).json({ error: 'Series not found on TMDB.' });
          return;
        }
        next(err);
      }
    },

    async getMovieById(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = idParamSchema.safeParse(req.params);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid movie ID.' });
          return;
        }
        const movie = await service.getMovieById(parsed.data.id);
        if (!movie) {
          res.status(404).json({ error: 'Movie not found in the 2026 catalogue.' });
          return;
        }
        res.set('Cache-Control', 'public, max-age=300');
        res.json({ movie });
      } catch (err) {
        next(err);
      }
    },

    async getStats(_req: Request, res: Response, next: NextFunction) {
      try {
        const stats = await service.getStats();
        res.set('Cache-Control', 'public, max-age=60');
        res.json(stats);
      } catch (err) {
        next(err);
      }
    },

    async getVersion(_req: Request, res: Response, next: NextFunction) {
      try {
        const version = await service.getVersion();
        res.set('Cache-Control', 'public, max-age=60');
        res.json(version);
      } catch (err) {
        next(err);
      }
    },

    async proxyPoster(req: Request, res: Response, next: NextFunction) {
      try {
        const parsed = posterProxySchema.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({ error: 'Invalid poster path.' });
          return;
        }
        const tmdbUrl = `https://image.tmdb.org/t/p/${parsed.data.size}${parsed.data.path}`;
        const upstream = await fetch(tmdbUrl, { signal: AbortSignal.timeout(10_000) });
        if (!upstream.ok) {
          res.status(404).json({ error: 'Poster image unavailable.' });
          return;
        }
        const contentType = upstream.headers.get('content-type') || 'image/jpeg';
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.set('Content-Type', contentType);
        res.set('Cache-Control', 'public, max-age=86400');
        res.send(buf);
      } catch (err) {
        next(err);
      }
    },

    async adminSync(req: Request, res: Response, next: NextFunction) {
      try {
        const useFixture = req.query.fixture === 'true' || !env.hasTmdbApiKey;
        const incremental = req.query.incremental === 'true';
        const summary = useFixture
          ? await seedFixtureCatalogue(db)
          : await syncFromTmdb(db, { incremental });
        res.json({ ok: true, summary });
      } catch (err) {
        next(err);
      }
    },
  };
}
