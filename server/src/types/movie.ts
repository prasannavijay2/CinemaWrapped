export type CatalogueMode = 'tmdb' | 'fixture';

export interface Movie {
  id: number; // TMDB movie ID
  title: string;
  originalTitle: string;
  originalLanguage: string;
  releaseDate: string; // YYYY-MM-DD
  posterPath: string | null;
  backdropPath: string | null;
  overview: string;
  popularity: number;
  voteAverage: number;
  voteCount: number;
  genreIds: number[];
  runtime: number | null; // null if unknown; never fabricated
  director: string | null;
  mainCast: string[];
  isFixture: boolean;
  needsReview: boolean;
  updatedAt: string;
}

export interface LanguageConfig {
  code: string;
  englishName: string;
  nativeName: string;
  accentColor: string;
  defaultLimit: number | null; // null = fetch all available
  displayOrder: number;
}

export interface LanguageSummary {
  code: string;
  englishName: string;
  nativeName: string;
  accentColor: string;
  count: number;
  isWorldCinemaBucket?: boolean;
}

export interface CatalogueVersionInfo {
  version: string;
  targetYear: number;
  lastSyncedAt: string;
  syncMode: CatalogueMode;
  isFixtureData: boolean;
  totalMovies: number;
}

export interface CatalogueStats {
  totalMovies: number;
  languageCount: number;
  targetYear: number;
  syncMode: CatalogueMode;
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

export interface CatalogueOverrideConfig {
  excludeIds: number[];
  includeIds: number[];
  popularityOverrides: Record<string, number>;
  flaggedForReviewIds: number[];
}

export interface SyncSummary {
  mode: CatalogueMode;
  totalStored: number;
  addedOrUpdated: number;
  excludedCount: number;
  version: string;
  syncedAt: string;
  byLanguage: Record<string, number>;
}
