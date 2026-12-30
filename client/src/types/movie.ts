export type MovieSelectionState = 'unreviewed' | 'watched' | 'unwatched';
export type WatchMedium = 'theatre' | 'ott';
export type ExperienceMode = 'ultimate';
export type SortOption = 'popularity' | 'release_date' | 'title';

export interface MovieWatchCounts {
  theatre: number;
  ott: number;
}

export interface SeriesSearchResult {
  id: number;
  name: string;
  originalName: string;
  originalLanguage: string;
  firstAirDate: string;
  posterPath: string | null;
  voteAverage: number;
  overview: string;
}

export interface SeriesSeasonSummary {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate: string | null;
  posterPath: string | null;
  totalRuntimeMinutes: number;
  episodesWithKnownRuntime: number;
  isRuntimeEstimated: boolean;
}

export interface SeriesRecord {
  id: number;
  name: string;
  originalLanguage: string;
  firstAirDate: string;
  posterPath: string | null;
  defaultEpisodeRuntime: number | null;
  seasons: SeriesSeasonSummary[];
}

export interface SelectedSeriesEntry {
  series: SeriesRecord;
  completedSeasonNumbers: number[];
}

export interface CompletedSeriesSummary {
  series: SeriesRecord;
  completedSeasons: SeriesSeasonSummary[];
  seasonCount: number;
  episodeCount: number;
  runtimeMinutes: number;
  runtimeHours: number;
}

export interface RewatchedMovieSummary {
  movie: Movie;
  theatreCount: number;
  ottCount: number;
  totalWatches: number;
}

export type StoryTemplateId =
  | 'aurora-party'
  | 'peach-hologram'
  | 'lavender-pass'
  | 'sunburst-26'
  | 'tamil-party';

export interface Movie {
  id: number;
  title: string;
  originalTitle: string;
  originalLanguage: string;
  releaseDate: string;
  posterPath: string | null;
  backdropPath: string | null;
  overview: string;
  popularity: number;
  voteAverage: number;
  voteCount: number;
  genreIds: number[];
  runtime: number | null;
  director: string | null;
  mainCast: string[];
  isFixture: boolean;
  needsReview: boolean;
  updatedAt: string;
}

export interface LanguageSummary {
  code: string;
  englishName: string;
  nativeName: string;
  accentColor: string;
  count: number;
  isWorldCinemaBucket?: boolean;
}

export interface CatalogueStats {
  totalMovies: number;
  languageCount: number;
  targetYear: number;
  syncMode: 'tmdb' | 'fixture';
  isFixtureData: boolean;
  version: string;
  lastSyncedAt: string;
  languages: LanguageSummary[];
  samplePosters: Array<{
    id: number;
    title: string;
    originalLanguage: string;
    posterPath: string | null;
    isFixture: boolean;
  }>;
}

export interface PaginatedMoviesResponse {
  movies: Movie[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  mode: 'quick' | 'full';
  version: string;
  isFixtureData: boolean;
}

export interface AchievementTier {
  threshold: number;
  id: string;
  title: string;
  message: string;
  accent: string;
}

export interface CinemaPersonality {
  id: string;
  title: string;
  tagline: string;
  description: string;
  accent: string;
}

export interface WrappedReportData {
  userName: string;
  totalWatched: number; // unique movies watched
  totalWatchSessions: number; // sum of theatre + ott watches across all movies
  totalUnwatched: number;
  totalUnreviewed: number;
  eligibleCatalogueCount: number;
  coveragePercentage: number;
  experienceMode: ExperienceMode;
  knownRuntimeMinutes: number;
  knownRuntimeHours: number;
  knownRuntimeDays: number;
  moviesWithKnownRuntime: number;
  moviesWithoutKnownRuntime: number;
  isRuntimeEstimated: boolean;
  theatreCount: number; // total theatre visits (sum of theatre counts)
  theatreUniqueMovies: number; // distinct movies watched in theatre
  ottCount: number; // total OTT watches (sum of ott counts)
  ottUniqueMovies: number; // distinct movies watched on OTT
  bothTheatreAndOttCount: number; // distinct movies watched in BOTH theatre & OTT
  theatrePercentage: number;
  ottPercentage: number;
  theatreKnownRuntimeMinutes: number;
  theatreKnownRuntimeHours: number;
  theatreKnownRuntimeDays: number;
  theatreMoviesWithRuntime: number;
  theatreMoviesWithoutRuntime: number;
  isTheatreRuntimeEstimated: boolean;
  ottKnownRuntimeMinutes: number;
  ottKnownRuntimeHours: number;
  movieOttCount: number;
  movieOttKnownRuntimeHours: number;
  seriesCount: number;
  seriesSeasonCount: number;
  seriesEpisodeCount: number;
  seriesRuntimeMinutes: number;
  seriesRuntimeHours: number;
  completedSeries: CompletedSeriesSummary[];
  ticketPrice: number;
  estimatedTheatreSpend: number;
  platformPreference: string;
  totalRewatches: number;
  rewatchedMovieCount: number;
  mostRewatchedMovies: RewatchedMovieSummary[];
  topRewatchedMovie: RewatchedMovieSummary | null;
  topMovies: RewatchedMovieSummary[];
  cinemaStatus: string;
  cinemaStatusSubtitle: string;
  cinemaVibePlace: string;
  cinemaVibeReason: string;
  languageBreakdown: Array<{
    code: string;
    englishName: string;
    nativeName: string;
    accentColor: string;
    count: number;
    percentage: number;
  }>;
  topLanguage: {
    code: string;
    englishName: string;
    nativeName: string;
    accentColor: string;
    count: number;
  } | null;
  genreBreakdown: Array<{
    id: number;
    name: string;
    count: number;
  }>;
  topGenres: Array<{
    id: number;
    name: string;
    count: number;
  }>;
  releaseMonthBreakdown: Array<{
    monthIndex: number;
    monthName: string;
    shortName: string;
    count: number;
  }>;
  topReleaseMonth: {
    monthName: string;
    count: number;
  } | null;
  favouriteMovie: Movie | null;
  favouriteTheatreMovie: Movie | null;
  favouriteOttMovie: Movie | null;
  topFiveMovies: Movie[];
  topThreeMovies: Movie[];
  favouriteTamilMovie: Movie | null;
  personality: CinemaPersonality;
  unlockedAchievements: AchievementTier[];
  isFixtureData: boolean;
}
