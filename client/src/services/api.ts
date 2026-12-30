import type {
  CatalogueStats,
  LanguageSummary,
  Movie,
  PaginatedMoviesResponse,
  SeriesRecord,
  SeriesSearchResult,
  SortOption,
} from '../types/movie';
import { readCachedCatalogue, writeCachedCatalogue } from '../utils/indexedDbCache';

const API_BASE = '/api';

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    let msg = 'Unable to load cinema catalogue right now.';
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch {
      // ignore json parse failures
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function fetchCatalogueStats(): Promise<CatalogueStats> {
  return fetchJson<CatalogueStats>('/catalogue/stats');
}

export async function fetchLanguages(): Promise<LanguageSummary[]> {
  const res = await fetchJson<{ languages: LanguageSummary[] }>('/movies/languages');
  return res.languages;
}

export async function fetchMovies(params: {
  languages: string[];
  mode: 'quick' | 'full';
  sort?: SortOption;
  page?: number;
  limit?: number;
  search?: string;
}): Promise<PaginatedMoviesResponse> {
  const sp = new URLSearchParams();
  if (params.languages.length > 0) sp.set('languages', params.languages.join(','));
  sp.set('mode', params.mode);
  if (params.sort) sp.set('sort', params.sort);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.search) sp.set('search', params.search);

  const cacheKey = `movies:${sp.toString()}`;
  try {
    const data = await fetchJson<PaginatedMoviesResponse>(`/movies?${sp.toString()}`);
    void writeCachedCatalogue(cacheKey, data.version, data);
    return data;
  } catch (err) {
    const cached = await readCachedCatalogue<PaginatedMoviesResponse>(cacheKey);
    if (cached) return cached;
    throw err;
  }
}

export async function searchCatalogueMovies(
  query: string,
  languages: string[] = []
): Promise<Movie[]> {
  const sp = new URLSearchParams({ q: query, limit: '30' });
  if (languages.length > 0) sp.set('languages', languages.join(','));
  const res = await fetchJson<{ movies: Movie[] }>(`/movies/search?${sp.toString()}`);
  return res.movies;
}

export async function searchExternalTmdbMovies(
  query: string
): Promise<{ movies: Movie[]; tmdbAvailable: boolean }> {
  const sp = new URLSearchParams({ q: query });
  return fetchJson<{ movies: Movie[]; tmdbAvailable: boolean }>(
    `/movies/search-tmdb?${sp.toString()}`
  );
}

export async function addMovieFromTmdb(tmdbId: number): Promise<Movie> {
  const res = await fetch(`${API_BASE}/movies/add-from-tmdb`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tmdbId }),
  });
  if (!res.ok) {
    let msg = 'Unable to add movie from TMDB.';
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) msg = body.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const data = (await res.json()) as { movie: Movie };
  return data.movie;
}

export async function searchSeriesTmdb(
  query: string
): Promise<{ series: SeriesSearchResult[]; tmdbAvailable: boolean }> {
  const sp = new URLSearchParams({ q: query });
  return fetchJson<{ series: SeriesSearchResult[]; tmdbAvailable: boolean }>(
    `/series/search-tmdb?${sp.toString()}`
  );
}

export async function fetchSeriesTmdbDetails(tvId: number): Promise<SeriesRecord> {
  const res = await fetchJson<{ series: SeriesRecord }>(`/series/tmdb/${tvId}`);
  return res.series;
}
