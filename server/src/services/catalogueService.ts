import { env } from '../config/env.js';
import {
  PRIMARY_LANGUAGES,
  PRIMARY_LANGUAGE_CODES,
  WORLD_CINEMA_META,
  getLanguageConfig,
} from '../config/languages.js';
import type { DatabaseAdapter } from '../database/db.js';
import type {
  CatalogueStats,
  CatalogueVersionInfo,
  LanguageSummary,
  Movie,
} from '../types/movie.js';
import { apiCache } from '../utils/cache.js';
import {
  discoverToMovie,
  getEligibleDateBounds,
  isEligibleMovie,
  loadOverrides,
} from './syncService.js';
import { TmdbClient } from './tmdbClient.js';

export type SortOption = 'popularity' | 'release_date' | 'title';
export type SelectionModeParam = 'quick' | 'full';

export interface MoviesQueryOptions {
  languages?: string[];
  mode?: SelectionModeParam;
  sort?: SortOption;
  page?: number;
  limit?: number;
  search?: string;
}

export interface PaginatedMoviesResult {
  movies: Movie[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  mode: SelectionModeParam;
  version: string;
  isFixtureData: boolean;
}

function filterEligible(movies: Movie[]): Movie[] {
  const bounds = getEligibleDateBounds(env.CATALOGUE_TARGET_YEAR);
  return movies.filter(
    (m) => m.releaseDate >= bounds.gte && m.releaseDate <= bounds.lte
  );
}

function matchesLanguages(movie: Movie, selected: string[]): boolean {
  if (selected.length === 0) return true;
  const set = new Set(selected);
  if (set.has(movie.originalLanguage)) return true;
  if (set.has('world') && !PRIMARY_LANGUAGE_CODES.has(movie.originalLanguage)) return true;
  return false;
}

function applyQuickRecapSelection(movies: Movie[], selectedLanguages: string[]): Movie[] {
  // Quick Recap selects ~50-100 popular movies proportionally across selected languages
  const targetTotal = Math.min(90, Math.max(50, selectedLanguages.length * 25));
  if (movies.length <= targetTotal) return movies;

  const langGroups = new Map<string, Movie[]>();
  for (const m of movies) {
    const bucket = PRIMARY_LANGUAGE_CODES.has(m.originalLanguage) ? m.originalLanguage : 'world';
    const arr = langGroups.get(bucket) ?? [];
    arr.push(m);
    langGroups.set(bucket, arr);
  }

  for (const arr of langGroups.values()) {
    arr.sort((a, b) => b.popularity - a.popularity || b.voteCount - a.voteCount);
  }

  const keys = Array.from(langGroups.keys());
  const picked: Movie[] = [];
  const pickedIds = new Set<number>();

  // Give Tamil & primary languages proportional representation while keeping ~85-90 total
  const perLangBase = Math.max(8, Math.floor(targetTotal / Math.max(1, keys.length)));
  for (const key of keys) {
    const group = langGroups.get(key) ?? [];
    const quota = key === 'ta' && keys.length > 1 ? Math.min(group.length, Math.round(perLangBase * 1.6)) : perLangBase;
    for (const m of group.slice(0, quota)) {
      if (!pickedIds.has(m.id)) {
        picked.push(m);
        pickedIds.add(m.id);
      }
    }
  }

  if (picked.length < targetTotal) {
    for (const m of [...movies].sort((a, b) => b.popularity - a.popularity)) {
      if (picked.length >= targetTotal) break;
      if (!pickedIds.has(m.id)) {
        picked.push(m);
        pickedIds.add(m.id);
      }
    }
  }

  return picked.slice(0, targetTotal);
}

function sortMovies(movies: Movie[], sort: SortOption): Movie[] {
  const copy = [...movies];
  switch (sort) {
    case 'release_date':
      return copy.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || b.popularity - a.popularity);
    case 'title':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case 'popularity':
    default:
      return copy.sort((a, b) => b.popularity - a.popularity || b.voteCount - a.voteCount);
  }
}

export class CatalogueService {
  constructor(private readonly db: DatabaseAdapter) {}

  private async getBaseCatalogue(): Promise<{ movies: Movie[]; version: string; isFixtureData: boolean; lastSyncedAt: string; syncMode: 'tmdb' | 'fixture' }> {
    const cached = apiCache.get<{
      movies: Movie[];
      version: string;
      isFixtureData: boolean;
      lastSyncedAt: string;
      syncMode: 'tmdb' | 'fixture';
    }>('base_catalogue');
    if (cached) return cached;

    const all = filterEligible(await this.db.getAllMovies());
    const meta = await this.db.getMeta();
    const syncMode = meta?.syncMode ?? (all[0]?.isFixture ? 'fixture' : 'tmdb');
    const isFixtureData = syncMode === 'fixture' || all.some((m) => m.isFixture);
    const result = {
      movies: all,
      version: meta?.version ?? `v-${env.CATALOGUE_TARGET_YEAR}-${all.length}`,
      isFixtureData,
      lastSyncedAt: meta?.lastSyncedAt ?? new Date().toISOString(),
      syncMode,
    };
    apiCache.set('base_catalogue', result, 60_000);
    return result;
  }

  async getMovies(opts: MoviesQueryOptions): Promise<PaginatedMoviesResult> {
    const base = await this.getBaseCatalogue();
    const languages = (opts.languages ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean);
    const mode: SelectionModeParam = opts.mode === 'quick' ? 'quick' : 'full';
    const sort: SortOption = opts.sort ?? 'popularity';
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(1000, Math.max(1, opts.limit ?? 24));

    let filtered = base.movies.filter((m) => matchesLanguages(m, languages));

    if (opts.search && opts.search.trim().length > 0) {
      const q = opts.search.trim().toLowerCase();
      filtered = filtered.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.originalTitle.toLowerCase().includes(q) ||
          (m.director && m.director.toLowerCase().includes(q)) ||
          m.mainCast.some((c) => c.toLowerCase().includes(q))
      );
    } else if (mode === 'quick') {
      filtered = applyQuickRecapSelection(filtered, languages);
    }

    const sorted = sortMovies(filtered, sort);
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    return {
      movies: sorted.slice(offset, offset + limit),
      total,
      page: safePage,
      limit,
      totalPages,
      mode,
      version: base.version,
      isFixtureData: base.isFixtureData,
    };
  }

  async searchMovies(query: string, languages: string[] = [], limit = 25): Promise<Movie[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const bounds = getEligibleDateBounds(env.CATALOGUE_TARGET_YEAR);
    const allStored = (await this.db.getAllMovies()).filter(
      (m) => m.releaseDate && m.releaseDate <= bounds.lte
    );
    const matches = allStored.filter((m) => {
      if (languages.length > 0 && !matchesLanguages(m, languages)) return false;
      return (
        m.title.toLowerCase().includes(q) ||
        m.originalTitle.toLowerCase().includes(q) ||
        (m.director && m.director.toLowerCase().includes(q)) ||
        m.mainCast.some((c) => c.toLowerCase().includes(q))
      );
    });
    return sortMovies(matches, 'popularity').slice(0, Math.min(50, Math.max(1, limit)));
  }

  async searchExternalTmdb(query: string): Promise<{ movies: Movie[]; tmdbAvailable: boolean }> {
    const q = query.trim();
    if (!q || !env.hasTmdbApiKey) {
      return { movies: [], tmdbAvailable: env.hasTmdbApiKey };
    }

    const allStored = await this.db.getAllMovies();
    const existingIds = new Set(allStored.map((m) => m.id));

    const cacheKey = `tmdb_search_all:${q.toLowerCase()}`;
    let external = apiCache.get<Movie[]>(cacheKey);
    if (!external) {
      const client = new TmdbClient(env.TMDB_API_KEY);
      const bounds = getEligibleDateBounds(env.CATALOGUE_TARGET_YEAR);
      const overrides = loadOverrides();
      const excludeSet = new Set(overrides.excludeIds);
      const includeSet = new Set(overrides.includeIds);
      const flaggedSet = new Set(overrides.flaggedForReviewIds);

      const res = await client.searchMovies({
        query: q,
        page: 1,
      });

      external = res.results
        .filter((item) => isEligibleMovie(item, bounds, excludeSet, includeSet, true))
        .map((item) => discoverToMovie(item, flaggedSet, overrides.popularityOverrides));

      apiCache.set(cacheKey, external, 5 * 60_000);
    }

    return {
      movies: external.filter((m) => !existingIds.has(m.id)).slice(0, 20),
      tmdbAvailable: true,
    };
  }

  async getMovieById(id: number): Promise<Movie | null> {
    return this.db.getMovieById(id);
  }

  async getLanguageSummaries(): Promise<LanguageSummary[]> {
    const base = await this.getBaseCatalogue();
    const counts = new Map<string, number>();
    let worldCount = 0;

    for (const m of base.movies) {
      if (PRIMARY_LANGUAGE_CODES.has(m.originalLanguage)) {
        counts.set(m.originalLanguage, (counts.get(m.originalLanguage) ?? 0) + 1);
      } else {
        worldCount++;
      }
    }

    const summaries: LanguageSummary[] = PRIMARY_LANGUAGES.map((lang) => ({
      code: lang.code,
      englishName: lang.englishName,
      nativeName: lang.nativeName,
      accentColor: lang.accentColor,
      count: counts.get(lang.code) ?? 0,
    }));

    if (worldCount > 0) {
      summaries.push({
        code: WORLD_CINEMA_META.code,
        englishName: WORLD_CINEMA_META.englishName,
        nativeName: WORLD_CINEMA_META.nativeName,
        accentColor: WORLD_CINEMA_META.accentColor,
        count: worldCount,
        isWorldCinemaBucket: true,
      });
    }

    return summaries;
  }

  async getStats(): Promise<CatalogueStats> {
    const base = await this.getBaseCatalogue();
    const languages = await this.getLanguageSummaries();
    const distinctLangs = new Set(base.movies.map((m) => m.originalLanguage));

    // Curated sample posters (prefer items with posterPath, fallback to top popular)
    const withPosters = base.movies.filter((m) => Boolean(m.posterPath));
    const sampleSource = withPosters.length >= 18 ? withPosters : base.movies;

    return {
      totalMovies: base.movies.length,
      languageCount: Math.max(distinctLangs.size, languages.filter((l) => l.count > 0).length),
      targetYear: env.CATALOGUE_TARGET_YEAR,
      syncMode: base.syncMode,
      isFixtureData: base.isFixtureData,
      version: base.version,
      lastSyncedAt: base.lastSyncedAt,
      languages,
      samplePosters: sampleSource.slice(0, 24).map((m) => ({
        id: m.id,
        title: m.title,
        originalLanguage: m.originalLanguage,
        posterPath: m.posterPath,
        isFixture: m.isFixture,
      })),
    };
  }

  async getVersion(): Promise<CatalogueVersionInfo> {
    const base = await this.getBaseCatalogue();
    return {
      version: base.version,
      targetYear: env.CATALOGUE_TARGET_YEAR,
      lastSyncedAt: base.lastSyncedAt,
      syncMode: base.syncMode,
      isFixtureData: base.isFixtureData,
      totalMovies: base.movies.length,
    };
  }

  getLanguageLabel(code: string): string {
    return getLanguageConfig(code).englishName;
  }
}
