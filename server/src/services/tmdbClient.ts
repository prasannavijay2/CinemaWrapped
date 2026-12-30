const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export interface TmdbDiscoverMovie {
  id: number;
  title: string;
  original_title: string;
  original_language: string;
  release_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  popularity: number;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
  adult: boolean;
  video: boolean;
}

export interface TmdbDiscoverResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbDiscoverMovie[];
}

export interface TmdbMovieDetails {
  id: number;
  title: string;
  original_title: string;
  original_language: string;
  release_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  popularity: number;
  vote_average: number;
  vote_count: number;
  genres: Array<{ id: number; name: string }>;
  runtime: number | null;
  adult: boolean;
  video: boolean;
  status: string;
  credits?: {
    cast?: Array<{ name: string; order: number }>;
    crew?: Array<{ name: string; job: string }>;
  };
}

export interface TmdbSearchTvItem {
  id: number;
  name: string;
  original_name: string;
  original_language: string;
  first_air_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  popularity: number;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
  adult?: boolean;
}

export interface TmdbSearchTvResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbSearchTvItem[];
}

export interface TmdbTvSeasonBasic {
  id: number;
  season_number: number;
  name: string;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
}

export interface TmdbTvDetails {
  id: number;
  name: string;
  original_name: string;
  original_language: string;
  first_air_date: string;
  poster_path: string | null;
  overview: string;
  episode_run_time: number[];
  last_episode_to_air?: { runtime?: number | null } | null;
  number_of_seasons: number;
  number_of_episodes: number;
  seasons: TmdbTvSeasonBasic[];
}

export interface TmdbTvSeasonDetails {
  id: number;
  season_number: number;
  name: string;
  air_date: string | null;
  poster_path: string | null;
  episodes: Array<{
    id: number;
    episode_number: number;
    name: string;
    runtime: number | null;
    air_date: string | null;
  }>;
}

export class TmdbApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = 'TmdbApiError';
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class TmdbClient {
  private readonly apiKey: string;
  private lastRequestAt = 0;
  private readonly minIntervalMs: number;

  constructor(apiKey: string, minIntervalMs = 55) {
    if (!apiKey || apiKey === 'YOUR_API_KEY') {
      throw new Error('A valid TMDB_API_KEY is required to initialize TmdbClient.');
    }
    this.apiKey = apiKey;
    this.minIntervalMs = minIntervalMs;
  }

  private async throttle(): Promise<void> {
    const now = Date.now();
    const wait = this.minIntervalMs - (now - this.lastRequestAt);
    if (wait > 0) {
      await sleep(wait);
    }
    this.lastRequestAt = Date.now();
  }

  private async request<T>(endpoint: string, params: Record<string, string | number | boolean> = {}): Promise<T> {
    const maxAttempts = 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await this.throttle();

      const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, String(v));
      }
      // Pass API key via query param without ever logging the full URL
      url.searchParams.set('api_key', this.apiKey);

      try {
        const res = await fetch(url.toString(), {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(15_000),
        });

        if (res.status === 401 || res.status === 403) {
          throw new TmdbApiError('TMDB authentication failed. Verify TMDB_API_KEY.', res.status);
        }

        if (res.status === 429) {
          const retryAfter = Number(res.headers.get('retry-after') ?? '2');
          const backoff = Math.max(retryAfter * 1000, 500 * Math.pow(2, attempt));
          await sleep(backoff);
          continue;
        }

        if (res.status >= 500) {
          if (attempt === maxAttempts) {
            throw new TmdbApiError(`TMDB server error (${res.status}) on ${endpoint}`, res.status);
          }
          await sleep(400 * Math.pow(2, attempt));
          continue;
        }

        if (!res.ok) {
          throw new TmdbApiError(`TMDB request failed (${res.status}) on ${endpoint}`, res.status);
        }

        return (await res.json()) as T;
      } catch (err) {
        if (err instanceof TmdbApiError && (err.statusCode === 401 || err.statusCode === 403 || err.statusCode === 404)) {
          throw err;
        }
        if (attempt === maxAttempts) {
          throw err instanceof Error
            ? new TmdbApiError(`TMDB network error on ${endpoint}: ${err.message}`, 503)
            : new TmdbApiError(`TMDB network error on ${endpoint}`, 503);
        }
        await sleep(400 * Math.pow(2, attempt));
      }
    }

    throw new TmdbApiError(`Exceeded retry attempts for ${endpoint}`, 503);
  }

  async discoverMovies(params: {
    year: number;
    releaseDateGte: string;
    releaseDateLte: string;
    language?: string;
    page?: number;
    minVoteCount?: number;
  }): Promise<TmdbDiscoverResponse> {
    const query: Record<string, string | number | boolean> = {
      primary_release_year: params.year,
      'primary_release_date.gte': params.releaseDateGte,
      'primary_release_date.lte': params.releaseDateLte,
      sort_by: 'popularity.desc',
      include_adult: false,
      include_video: false,
      page: params.page ?? 1,
    };
    if (params.language) {
      query.with_original_language = params.language;
    }
    if (params.minVoteCount !== undefined && params.minVoteCount > 0) {
      query['vote_count.gte'] = params.minVoteCount;
    }
    return this.request<TmdbDiscoverResponse>('/discover/movie', query);
  }

  async getMovieDetails(movieId: number): Promise<TmdbMovieDetails> {
    return this.request<TmdbMovieDetails>(`/movie/${movieId}`, {
      append_to_response: 'credits',
    });
  }

  async searchMovies(params: {
    query: string;
    year?: number;
    page?: number;
  }): Promise<TmdbDiscoverResponse> {
    const queryParams: Record<string, string | number | boolean> = {
      query: params.query,
      include_adult: false,
      page: params.page ?? 1,
    };
    if (params.year) {
      queryParams.primary_release_year = params.year;
    }
    return this.request<TmdbDiscoverResponse>('/search/movie', queryParams);
  }

  async searchTv(params: {
    query: string;
    page?: number;
  }): Promise<TmdbSearchTvResponse> {
    return this.request<TmdbSearchTvResponse>('/search/tv', {
      query: params.query,
      include_adult: false,
      page: params.page ?? 1,
    });
  }

  async getTvDetails(tvId: number): Promise<TmdbTvDetails> {
    return this.request<TmdbTvDetails>(`/tv/${tvId}`);
  }

  async getTvSeasonDetails(tvId: number, seasonNumber: number): Promise<TmdbTvSeasonDetails> {
    return this.request<TmdbTvSeasonDetails>(`/tv/${tvId}/season/${seasonNumber}`);
  }
}
