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
