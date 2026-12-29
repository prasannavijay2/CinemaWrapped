import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { env } from '../config/env.js';
import { PRIMARY_LANGUAGE_CODES } from '../config/languages.js';
import type { DatabaseAdapter } from '../database/db.js';
import { generateFixtureCatalogue } from '../database/fixtureCatalogue.js';
import type { CatalogueOverrideConfig, Movie, SyncSummary } from '../types/movie.js';
import { apiCache } from '../utils/cache.js';
import { TmdbClient, type TmdbDiscoverMovie, type TmdbMovieDetails } from './tmdbClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OVERRIDES_PATH = path.resolve(__dirname, '../config/catalogueOverrides.json');

const overrideSchema = z.object({
  excludeIds: z.array(z.number().int()).default([]),
  includeIds: z.array(z.number().int()).default([]),
  popularityOverrides: z.record(z.string(), z.number()).default({}),
  flaggedForReviewIds: z.array(z.number().int()).default([]),
});

export function loadOverrides(customPath = OVERRIDES_PATH): CatalogueOverrideConfig {
  try {
    if (!fs.existsSync(customPath)) {
      return { excludeIds: [], includeIds: [], popularityOverrides: {}, flaggedForReviewIds: [] };
    }
    const raw = JSON.parse(fs.readFileSync(customPath, 'utf-8'));
    return overrideSchema.parse(raw);
  } catch {
    return { excludeIds: [], includeIds: [], popularityOverrides: {}, flaggedForReviewIds: [] };
  }
}

export function getEligibleDateBounds(targetYear: number, referenceDate = new Date()): { gte: string; lte: string } {
  const start = `${targetYear}-01-01`;
  const yearEnd = `${targetYear}-12-31`;
  const todayStr = referenceDate.toISOString().slice(0, 10);
  const lte = todayStr < yearEnd ? todayStr : yearEnd;
  return { gte: start, lte };
}

const NON_MOVIE_PATTERN = /\b(making of|behind the scenes|deleted scenes|trailer|teaser|documentary short|live concert)\b/i;

export function isEligibleMovie(
  item: {
    id: number;
    title?: string;
    original_title?: string;
    release_date?: string;
    adult?: boolean;
    video?: boolean;
    runtime?: number | null;
    status?: string;
  },
  bounds: { gte: string; lte: string },
  excludeIds: Set<number>,
  forceIncludeIds: Set<number>,
  allowAnyPastYear = false
): boolean {
  if (excludeIds.has(item.id)) return false;
  if (item.adult || item.video) return false;

  const title = (item.title ?? '').trim();
  if (!title) return false;

  if (!forceIncludeIds.has(item.id)) {
    const release = (item.release_date ?? '').trim();
    if (!release || release > bounds.lte) {
      return false;
    }
    if (!allowAnyPastYear && release < bounds.gte) {
      return false;
    }
    if (item.status && item.status !== 'Released') {
      return false;
    }
    if (NON_MOVIE_PATTERN.test(title)) {
      return false;
    }
    // Filter very short non-feature entries when runtime is known and below 40 mins
    if (typeof item.runtime === 'number' && item.runtime > 0 && item.runtime < 40) {
      return false;
    }
  }

  return true;
}

export function detailsToMovie(
  details: TmdbMovieDetails,
  flaggedSet: Set<number>,
  popOverrides: Record<string, number>
): Movie {
  const director =
    details.credits?.crew?.find((c) => c.job === 'Director')?.name ?? null;
  const mainCast = (details.credits?.cast ?? [])
    .slice(0, 5)
    .map((c) => c.name)
    .filter(Boolean);

  const overridePop = popOverrides[String(details.id)];
  const popularity = typeof overridePop === 'number' ? overridePop : Number(details.popularity ?? 0);

  return {
    id: details.id,
    title: details.title || details.original_title,
    originalTitle: details.original_title || details.title,
    originalLanguage: details.original_language || 'en',
    releaseDate: details.release_date,
    posterPath: details.poster_path ?? null,
    backdropPath: details.backdrop_path ?? null,
    overview: details.overview ?? '',
    popularity,
    voteAverage: Number(details.vote_average ?? 0),
    voteCount: Number(details.vote_count ?? 0),
    genreIds: (details.genres ?? []).map((g) => g.id),
    runtime: typeof details.runtime === 'number' && details.runtime > 0 ? details.runtime : null,
    director,
    mainCast,
    isFixture: false,
    needsReview: flaggedSet.has(details.id),
    updatedAt: new Date().toISOString(),
  };
}

export function discoverToMovie(
  item: TmdbDiscoverMovie,
  flaggedSet: Set<number>,
  popOverrides: Record<string, number>
): Movie {
  const overridePop = popOverrides[String(item.id)];
  return {
    id: item.id,
    title: item.title || item.original_title,
    originalTitle: item.original_title || item.title,
    originalLanguage: item.original_language || 'en',
    releaseDate: item.release_date,
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    overview: item.overview ?? '',
    popularity: typeof overridePop === 'number' ? overridePop : Number(item.popularity ?? 0),
    voteAverage: Number(item.vote_average ?? 0),
    voteCount: Number(item.vote_count ?? 0),
    genreIds: item.genre_ids ?? [],
    runtime: null,
    director: null,
    mainCast: [],
    isFixture: false,
    needsReview: flaggedSet.has(item.id),
    updatedAt: new Date().toISOString(),
  };
}

function computeCatalogueVersion(movies: Movie[], mode: 'tmdb' | 'fixture'): string {
  const hash = crypto.createHash('sha256');
  hash.update(mode);
  hash.update(String(movies.length));
  const sampleIds = movies
    .slice(0, 40)
    .map((m) => `${m.id}:${m.updatedAt}`)
    .join('|');
  hash.update(sampleIds);
  return `${mode}-${env.CATALOGUE_TARGET_YEAR}-${hash.digest('hex').slice(0, 10)}`;
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function next(): Promise<void> {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current]);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

export async function seedFixtureCatalogue(db: DatabaseAdapter): Promise<SyncSummary> {
  const bounds = getEligibleDateBounds(env.CATALOGUE_TARGET_YEAR);
  const overrides = loadOverrides();
  const excludeSet = new Set(overrides.excludeIds);
  const flaggedSet = new Set(overrides.flaggedForReviewIds);

  const raw = generateFixtureCatalogue(env.CATALOGUE_TARGET_YEAR, bounds.lte);
  const filtered = raw
    .filter((m) => !excludeSet.has(m.id))
    .map((m) => {
      const popOverride = overrides.popularityOverrides[String(m.id)];
      return {
        ...m,
        popularity: typeof popOverride === 'number' ? popOverride : m.popularity,
        needsReview: flaggedSet.has(m.id),
      };
    });

  await db.upsertMovies(filtered, true);

  const syncedAt = new Date().toISOString();
  const version = computeCatalogueVersion(filtered, 'fixture');
  await db.setMeta({
    version,
    targetYear: env.CATALOGUE_TARGET_YEAR,
    lastSyncedAt: syncedAt,
    syncMode: 'fixture',
  });
  apiCache.clear();

  const byLanguage: Record<string, number> = {};
  for (const m of filtered) {
    byLanguage[m.originalLanguage] = (byLanguage[m.originalLanguage] ?? 0) + 1;
  }

  return {
    mode: 'fixture',
    totalStored: filtered.length,
    addedOrUpdated: filtered.length,
    excludedCount: raw.length - filtered.length,
    version,
    syncedAt,
    byLanguage,
  };
}

export async function syncFromTmdb(
  db: DatabaseAdapter,
  options: { incremental?: boolean } = {}
): Promise<SyncSummary> {
  if (!env.hasTmdbApiKey) {
    throw new Error('TMDB_API_KEY is missing or unset. Use fixture mode or configure TMDB_API_KEY.');
  }

  const client = new TmdbClient(env.TMDB_API_KEY);
  const bounds = getEligibleDateBounds(env.CATALOGUE_TARGET_YEAR);
  const overrides = loadOverrides();
  const excludeSet = new Set(overrides.excludeIds);
  const includeSet = new Set(overrides.includeIds);
  const flaggedSet = new Set(overrides.flaggedForReviewIds);

  const existingMovies = options.incremental ? await db.getAllMovies() : [];
  const existingMap = new Map(existingMovies.map((m) => [m.id, m]));

  const discoveredById = new Map<number, TmdbDiscoverMovie>();
  let excludedCount = 0;

  // 1. Fetch ALL eligible Tamil movies across all pages
  let page = 1;
  let totalPages = 1;
  do {
    const res = await client.discoverMovies({
      year: env.CATALOGUE_TARGET_YEAR,
      releaseDateGte: bounds.gte,
      releaseDateLte: bounds.lte,
      language: 'ta',
      page,
    });
    totalPages = Math.min(res.total_pages || 1, 500);
    for (const item of res.results) {
      if (isEligibleMovie(item, bounds, excludeSet, includeSet)) {
        if (!discoveredById.has(item.id) && item.original_language === 'ta') {
          discoveredById.set(item.id, item);
        }
      } else {
        excludedCount++;
      }
    }
    page++;
  } while (page <= totalPages);

  // 2. Fetch curated top movies for major languages
  const configuredLanguages = ['ml', 'te', 'hi', 'en', 'kn', 'ko', 'ja', 'fr', 'es'];
  for (const lang of configuredLanguages) {
    const targetLimit = env.languageLimits[lang] ?? 25;
    let collected = 0;
    let langPage = 1;
    let langTotalPages = 1;

    while (collected < targetLimit && langPage <= langTotalPages && langPage <= 20) {
      const res = await client.discoverMovies({
        year: env.CATALOGUE_TARGET_YEAR,
        releaseDateGte: bounds.gte,
        releaseDateLte: bounds.lte,
        language: lang,
        page: langPage,
        minVoteCount: lang === 'en' ? 15 : 3,
      });
      langTotalPages = res.total_pages || 1;
      for (const item of res.results) {
        if (collected >= targetLimit) break;
        if (!isEligibleMovie(item, bounds, excludeSet, includeSet)) {
          excludedCount++;
          continue;
        }
        // Strictly classify by original_language and avoid duplicates
        if (item.original_language === lang && !discoveredById.has(item.id)) {
          discoveredById.set(item.id, item);
          collected++;
        }
      }
      langPage++;
    }
  }

  // 3. Dynamic curated World Cinema (languages outside the primary 10)
  const otherLimit = env.languageLimits.other ?? 40;
  let otherCollected = 0;
  let otherPage = 1;
  while (otherCollected < otherLimit && otherPage <= 15) {
    const res = await client.discoverMovies({
      year: env.CATALOGUE_TARGET_YEAR,
      releaseDateGte: bounds.gte,
      releaseDateLte: bounds.lte,
      page: otherPage,
      minVoteCount: 20,
    });
    for (const item of res.results) {
      if (otherCollected >= otherLimit) break;
      if (PRIMARY_LANGUAGE_CODES.has(item.original_language)) continue;
      if (!isEligibleMovie(item, bounds, excludeSet, includeSet)) continue;
      if (!discoveredById.has(item.id)) {
        discoveredById.set(item.id, item);
        otherCollected++;
      }
    }
    if (otherPage >= (res.total_pages || 1)) break;
    otherPage++;
  }

  // 4. Hydrate details (runtime, director, cast) + manual includeIds
  const candidateIds = Array.from(new Set([...discoveredById.keys(), ...includeSet]));
  const finalMovies: Movie[] = [];

  await runWithConcurrency(candidateIds, 5, async (id) => {
    const existing = existingMap.get(id);
    // In incremental mode, reuse existing hydrated details if updated within 24h
    if (
      options.incremental &&
      existing &&
      !existing.isFixture &&
      Date.now() - Date.parse(existing.updatedAt) < 24 * 60 * 60 * 1000
    ) {
      const popOverride = overrides.popularityOverrides[String(id)];
      finalMovies.push({
        ...existing,
        popularity: typeof popOverride === 'number' ? popOverride : existing.popularity,
        needsReview: flaggedSet.has(id),
      });
      return;
    }

    try {
      const details = await client.getMovieDetails(id);
      if (isEligibleMovie(details, bounds, excludeSet, includeSet)) {
        finalMovies.push(detailsToMovie(details, flaggedSet, overrides.popularityOverrides));
      } else {
        excludedCount++;
      }
    } catch {
      const fallback = discoveredById.get(id);
      if (fallback) {
        finalMovies.push(discoverToMovie(fallback, flaggedSet, overrides.popularityOverrides));
      }
    }
  });

  // Deduplicate strictly by TMDB movie ID and sort by popularity
  const deduped = Array.from(new Map(finalMovies.map((m) => [m.id, m])).values()).sort(
    (a, b) => b.popularity - a.popularity || a.id - b.id
  );

  await db.upsertMovies(deduped, !options.incremental);
  if (options.incremental) {
    await db.deleteMoviesExcept(deduped.map((m) => m.id));
  }

  const syncedAt = new Date().toISOString();
  const version = computeCatalogueVersion(deduped, 'tmdb');
  await db.setMeta({
    version,
    targetYear: env.CATALOGUE_TARGET_YEAR,
    lastSyncedAt: syncedAt,
    syncMode: 'tmdb',
  });
  apiCache.clear();

  const byLanguage: Record<string, number> = {};
  for (const m of deduped) {
    byLanguage[m.originalLanguage] = (byLanguage[m.originalLanguage] ?? 0) + 1;
  }

  return {
    mode: 'tmdb',
    totalStored: deduped.length,
    addedOrUpdated: deduped.length,
    excludedCount,
    version,
    syncedAt,
    byLanguage,
  };
}

export async function importSingleTmdbMovie(
  db: DatabaseAdapter,
  tmdbId: number
): Promise<Movie> {
  const existing = await db.getMovieById(tmdbId);
  if (existing && !existing.isFixture) {
    return existing;
  }

  if (!env.hasTmdbApiKey) {
    throw new Error('Live TMDB import requires TMDB_API_KEY.');
  }

  const client = new TmdbClient(env.TMDB_API_KEY);
  const bounds = getEligibleDateBounds(env.CATALOGUE_TARGET_YEAR);
  const overrides = loadOverrides();
  const excludeSet = new Set(overrides.excludeIds);
  const includeSet = new Set(overrides.includeIds);
  const flaggedSet = new Set(overrides.flaggedForReviewIds);

  const details = await client.getMovieDetails(tmdbId);
  if (!isEligibleMovie(details, bounds, excludeSet, includeSet, true)) {
    throw new Error('Movie is not an eligible released feature film.');
  }

  const movie = detailsToMovie(details, flaggedSet, overrides.popularityOverrides);
  await db.upsertMovies([movie], false);
  apiCache.clear();
  return movie;
}
