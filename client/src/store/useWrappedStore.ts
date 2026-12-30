import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type {
  ExperienceMode,
  Movie,
  MovieWatchCounts,
  SelectedSeriesEntry,
  SeriesRecord,
  SortOption,
  StoryTemplateId,
  WatchMedium,
} from '../types/movie';

export type StoredMovieDecision = 'watched' | 'unwatched';

export interface HistoryAction {
  type: 'single' | 'batch' | 'watch-counts';
  changes: Array<{
    movieId: number;
    previousState: StoredMovieDecision | undefined;
    previousCounts: MovieWatchCounts | undefined;
  }>;
  previousBatch?: { language: string; batchIndex: number };
}

export function resolveMovieWatchCounts(
  movieId: number,
  movieStates: Record<number, StoredMovieDecision>,
  movieWatchCounts: Record<number, MovieWatchCounts>,
  legacyWatchTypes?: Record<number, WatchMedium>
): MovieWatchCounts {
  const counts = movieWatchCounts[movieId];
  if (counts) {
    return {
      theatre: Math.max(0, counts.theatre ?? 0),
      ott: Math.max(0, counts.ott ?? 0),
    };
  }
  if (movieStates[movieId] === 'watched') {
    const legacy = legacyWatchTypes?.[movieId] ?? 'theatre';
    return legacy === 'ott' ? { theatre: 0, ott: 1 } : { theatre: 1, ott: 0 };
  }
  return { theatre: 0, ott: 0 };
}

interface WrappedState {
  userName: string;
  selectedLanguages: string[];
  experienceMode: ExperienceMode;
  sortBy: SortOption;
  defaultWatchType: WatchMedium;
  ticketPrice: number;
  currentLanguageIndex: number;
  currentBatchByLanguage: Record<string, number>;
  completedLanguages: string[];
  movieStates: Record<number, StoredMovieDecision>;
  movieWatchCounts: Record<number, MovieWatchCounts>;
  movieWatchTypes?: Record<number, WatchMedium>; // legacy migration support
  movieSnapshots: Record<number, Movie>;
  selectedSeries: Record<number, SelectedSeriesEntry>;
  historyStack: HistoryAction[];
  favouriteMovieId: number | null;
  favouriteTheatreMovieId: number | null;
  favouriteOttMovieId: number | null;
  topFiveIds: number[];
  topThreeIds: number[];
  favouriteTamilMovieId: number | null;
  selectedStoryTemplate: StoryTemplateId;
  soundEnabled: boolean;
  catalogueVersion: string | null;
  hasStartedJourney: boolean;
  lastUpdatedAt: string | null;

  // Actions
  setUserName: (name: string) => void;
  toggleLanguage: (code: string) => void;
  setSelectedLanguages: (codes: string[]) => void;
  setSortBy: (sort: SortOption) => void;
  setDefaultWatchType: (watchType: WatchMedium) => void;
  setTicketPrice: (price: number) => void;
  setCurrentLanguageIndex: (idx: number) => void;
  setBatchForLanguage: (lang: string, batchIndex: number) => void;
  markLanguageCompleted: (lang: string) => void;
  toggleWatchedInGrid: (movie: Movie, watchType?: WatchMedium) => void;
  incrementWatchCount: (movie: Movie, medium: WatchMedium) => void;
  decrementWatchCount: (movie: Movie, medium: WatchMedium) => void;
  setWatchCounts: (movie: Movie, counts: MovieWatchCounts) => void;
  addAndMarkMovieWatched: (movie: Movie, watchType?: WatchMedium) => void;
  markBatchWatchedAll: (movies: Movie[], watchType?: WatchMedium) => void;
  markBatchWatchedNone: (movies: Movie[], language: string, currentBatch: number) => void;
  confirmBatchAndAdvance: (movies: Movie[], language: string, currentBatch: number) => void;
  skipBatch: (language: string, currentBatch: number) => void;
  undoLast: () => HistoryAction | null;
  setFavouriteMovieId: (id: number | null) => void;
  setFavouriteTheatreMovieId: (id: number | null) => void;
  setFavouriteOttMovieId: (id: number | null) => void;
  toggleTopFiveId: (id: number) => void;
  toggleTopThreeId: (id: number) => void;
  setFavouriteTamilMovieId: (id: number | null) => void;
  toggleSeriesSeason: (series: SeriesRecord, seasonNumber: number) => void;
  selectAllSeriesSeasons: (series: SeriesRecord) => void;
  removeSeries: (seriesId: number) => void;
  setSelectedStoryTemplate: (tpl: StoryTemplateId) => void;
  setSoundEnabled: (enabled: boolean) => void;
  syncCatalogueVersion: (version: string) => void;
  startJourney: () => void;
  resetJourney: () => void;
}

const safeLocalStorage: StateStorage = {
  getItem(name) {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // ignore storage quota/privacy mode failures
    }
  },
  removeItem(name) {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore
    }
  },
};

const INITIAL_DATA = {
  userName: '',
  selectedLanguages: ['ta'],
  experienceMode: 'ultimate' as ExperienceMode,
  sortBy: 'popularity' as SortOption,
  defaultWatchType: 'theatre' as WatchMedium,
  ticketPrice: 200,
  currentLanguageIndex: 0,
  currentBatchByLanguage: {} as Record<string, number>,
  completedLanguages: [] as string[],
  movieStates: {} as Record<number, StoredMovieDecision>,
  movieWatchCounts: {} as Record<number, MovieWatchCounts>,
  movieSnapshots: {} as Record<number, Movie>,
  selectedSeries: {} as Record<number, SelectedSeriesEntry>,
  historyStack: [] as HistoryAction[],
  favouriteMovieId: null as number | null,
  favouriteTheatreMovieId: null as number | null,
  favouriteOttMovieId: null as number | null,
  topFiveIds: [] as number[],
  topThreeIds: [] as number[],
  favouriteTamilMovieId: null as number | null,
  selectedStoryTemplate: 'aurora-party' as StoryTemplateId,
  soundEnabled: false,
  catalogueVersion: null as string | null,
  hasStartedJourney: false,
  lastUpdatedAt: null as string | null,
};

function pushHistory(stack: HistoryAction[], entry: HistoryAction): HistoryAction[] {
  return [...stack.slice(-49), entry];
}

function clearFavouriteIfUnwatched(
  state: WrappedState,
  movieId: number,
  isStillWatched: boolean,
  counts?: MovieWatchCounts
) {
  const hasTheatre = isStillWatched && (counts ? counts.theatre > 0 : true);
  const hasOtt = isStillWatched && (counts ? counts.ott > 0 : true);
  return {
    favouriteMovieId:
      !isStillWatched && state.favouriteMovieId === movieId ? null : state.favouriteMovieId,
    favouriteTheatreMovieId:
      !hasTheatre && state.favouriteTheatreMovieId === movieId
        ? null
        : state.favouriteTheatreMovieId,
    favouriteOttMovieId:
      !hasOtt && state.favouriteOttMovieId === movieId ? null : state.favouriteOttMovieId,
    favouriteTamilMovieId:
      !isStillWatched && state.favouriteTamilMovieId === movieId
        ? null
        : state.favouriteTamilMovieId,
    topFiveIds: isStillWatched
      ? state.topFiveIds
      : state.topFiveIds.filter((id) => id !== movieId),
    topThreeIds: isStillWatched
      ? state.topThreeIds
      : state.topThreeIds.filter((id) => id !== movieId),
  };
}

export const useWrappedStore = create<WrappedState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,

      setUserName: (userName) =>
        set({ userName, hasStartedJourney: true, lastUpdatedAt: new Date().toISOString() }),

      toggleLanguage: (code) =>
        set((state) => {
          const exists = state.selectedLanguages.includes(code);
          const next = exists
            ? state.selectedLanguages.filter((c) => c !== code)
            : [...state.selectedLanguages, code];
          return {
            selectedLanguages: next,
            currentLanguageIndex: 0,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      setSelectedLanguages: (codes) =>
        set({
          selectedLanguages: Array.from(new Set(codes)),
          currentLanguageIndex: 0,
          lastUpdatedAt: new Date().toISOString(),
        }),

      setSortBy: (sortBy) =>
        set({ sortBy, currentBatchByLanguage: {}, lastUpdatedAt: new Date().toISOString() }),

      setDefaultWatchType: (defaultWatchType) =>
        set({ defaultWatchType, lastUpdatedAt: new Date().toISOString() }),

      setTicketPrice: (price) =>
        set({
          ticketPrice: Math.max(0, Math.min(5000, Math.round(price || 0))),
          lastUpdatedAt: new Date().toISOString(),
        }),

      setCurrentLanguageIndex: (currentLanguageIndex) =>
        set({ currentLanguageIndex, lastUpdatedAt: new Date().toISOString() }),

      setBatchForLanguage: (lang, batchIndex) =>
        set((state) => ({
          currentBatchByLanguage: {
            ...state.currentBatchByLanguage,
            [lang]: Math.max(0, batchIndex),
          },
          lastUpdatedAt: new Date().toISOString(),
        })),

      markLanguageCompleted: (lang) =>
        set((state) => ({
          completedLanguages: state.completedLanguages.includes(lang)
            ? state.completedLanguages
            : [...state.completedLanguages, lang],
          lastUpdatedAt: new Date().toISOString(),
        })),

      toggleWatchedInGrid: (movie, watchType) =>
        set((state) => {
          const prev = state.movieStates[movie.id];
          const prevCounts = state.movieWatchCounts[movie.id];
          const nextStates = { ...state.movieStates };
          const nextCounts = { ...state.movieWatchCounts };

          if (prev === 'watched') {
            delete nextStates[movie.id];
            delete nextCounts[movie.id];
          } else {
            const medium = watchType ?? state.defaultWatchType;
            nextStates[movie.id] = 'watched';
            nextCounts[movie.id] =
              medium === 'ott' ? { theatre: 0, ott: 1 } : { theatre: 1, ott: 0 };
          }
          const nextSnapshots = { ...state.movieSnapshots, [movie.id]: movie };
          const isStillWatched = nextStates[movie.id] === 'watched';

          return {
            movieStates: nextStates,
            movieWatchCounts: nextCounts,
            movieSnapshots: nextSnapshots,
            ...clearFavouriteIfUnwatched(state, movie.id, isStillWatched),
            historyStack: pushHistory(state.historyStack, {
              type: 'single',
              changes: [
                {
                  movieId: movie.id,
                  previousState: prev,
                  previousCounts: prevCounts,
                },
              ],
            }),
            hasStartedJourney: true,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      incrementWatchCount: (movie, medium) =>
        set((state) => {
          const prev = state.movieStates[movie.id];
          const prevCounts = state.movieWatchCounts[movie.id];
          const resolved = resolveMovieWatchCounts(
            movie.id,
            state.movieStates,
            state.movieWatchCounts,
            state.movieWatchTypes
          );
          const updated: MovieWatchCounts = {
            theatre: medium === 'theatre' ? Math.min(99, resolved.theatre + 1) : resolved.theatre,
            ott: medium === 'ott' ? Math.min(99, resolved.ott + 1) : resolved.ott,
          };

          return {
            movieStates: { ...state.movieStates, [movie.id]: 'watched' },
            movieWatchCounts: { ...state.movieWatchCounts, [movie.id]: updated },
            movieSnapshots: { ...state.movieSnapshots, [movie.id]: movie },
            historyStack: pushHistory(state.historyStack, {
              type: 'watch-counts',
              changes: [
                {
                  movieId: movie.id,
                  previousState: prev,
                  previousCounts: prevCounts,
                },
              ],
            }),
            hasStartedJourney: true,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      decrementWatchCount: (movie, medium) =>
        set((state) => {
          const prev = state.movieStates[movie.id];
          const prevCounts = state.movieWatchCounts[movie.id];
          const resolved = resolveMovieWatchCounts(
            movie.id,
            state.movieStates,
            state.movieWatchCounts,
            state.movieWatchTypes
          );
          const updated: MovieWatchCounts = {
            theatre: medium === 'theatre' ? Math.max(0, resolved.theatre - 1) : resolved.theatre,
            ott: medium === 'ott' ? Math.max(0, resolved.ott - 1) : resolved.ott,
          };
          if (updated.theatre === resolved.theatre && updated.ott === resolved.ott) {
            return state;
          }

          const nextStates = { ...state.movieStates };
          const nextCounts = { ...state.movieWatchCounts };
          const total = updated.theatre + updated.ott;

          if (total <= 0) {
            delete nextStates[movie.id];
            delete nextCounts[movie.id];
          } else {
            nextStates[movie.id] = 'watched';
            nextCounts[movie.id] = updated;
          }

          return {
            movieStates: nextStates,
            movieWatchCounts: nextCounts,
            movieSnapshots: { ...state.movieSnapshots, [movie.id]: movie },
            ...clearFavouriteIfUnwatched(state, movie.id, total > 0, updated),
            historyStack: pushHistory(state.historyStack, {
              type: 'watch-counts',
              changes: [
                {
                  movieId: movie.id,
                  previousState: prev,
                  previousCounts: prevCounts,
                },
              ],
            }),
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      setWatchCounts: (movie, counts) =>
        set((state) => {
          const prev = state.movieStates[movie.id];
          const prevCounts = state.movieWatchCounts[movie.id];
          const clean: MovieWatchCounts = {
            theatre: Math.max(0, Math.min(99, Math.round(counts.theatre))),
            ott: Math.max(0, Math.min(99, Math.round(counts.ott))),
          };
          const nextStates = { ...state.movieStates };
          const nextCounts = { ...state.movieWatchCounts };
          const total = clean.theatre + clean.ott;
          if (total <= 0) {
            delete nextStates[movie.id];
            delete nextCounts[movie.id];
          } else {
            nextStates[movie.id] = 'watched';
            nextCounts[movie.id] = clean;
          }
          return {
            movieStates: nextStates,
            movieWatchCounts: nextCounts,
            movieSnapshots: { ...state.movieSnapshots, [movie.id]: movie },
            ...clearFavouriteIfUnwatched(state, movie.id, total > 0, clean),
            historyStack: pushHistory(state.historyStack, {
              type: 'watch-counts',
              changes: [
                {
                  movieId: movie.id,
                  previousState: prev,
                  previousCounts: prevCounts,
                },
              ],
            }),
            hasStartedJourney: true,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      addAndMarkMovieWatched: (movie, watchType) =>
        set((state) => {
          const prev = state.movieStates[movie.id];
          const prevCounts = state.movieWatchCounts[movie.id];
          const medium = watchType ?? state.defaultWatchType;
          const resolved = resolveMovieWatchCounts(
            movie.id,
            state.movieStates,
            state.movieWatchCounts,
            state.movieWatchTypes
          );
          const nextCountsForMovie: MovieWatchCounts =
            prev === 'watched'
              ? {
                  theatre: medium === 'theatre' ? resolved.theatre + 1 : resolved.theatre,
                  ott: medium === 'ott' ? resolved.ott + 1 : resolved.ott,
                }
              : medium === 'ott'
                ? { theatre: 0, ott: 1 }
                : { theatre: 1, ott: 0 };

          return {
            movieStates: { ...state.movieStates, [movie.id]: 'watched' },
            movieWatchCounts: { ...state.movieWatchCounts, [movie.id]: nextCountsForMovie },
            movieSnapshots: { ...state.movieSnapshots, [movie.id]: movie },
            historyStack: pushHistory(state.historyStack, {
              type: 'single',
              changes: [
                {
                  movieId: movie.id,
                  previousState: prev,
                  previousCounts: prevCounts,
                },
              ],
            }),
            hasStartedJourney: true,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      markBatchWatchedAll: (movies, watchType) =>
        set((state) => {
          const resolvedType = watchType ?? state.defaultWatchType;
          const nextStates = { ...state.movieStates };
          const nextCounts = { ...state.movieWatchCounts };
          const nextSnapshots = { ...state.movieSnapshots };
          const changes: HistoryAction['changes'] = [];
          for (const m of movies) {
            changes.push({
              movieId: m.id,
              previousState: state.movieStates[m.id],
              previousCounts: state.movieWatchCounts[m.id],
            });
            nextStates[m.id] = 'watched';
            if (!nextCounts[m.id]) {
              nextCounts[m.id] =
                resolvedType === 'ott' ? { theatre: 0, ott: 1 } : { theatre: 1, ott: 0 };
            }
            nextSnapshots[m.id] = m;
          }
          return {
            movieStates: nextStates,
            movieWatchCounts: nextCounts,
            movieSnapshots: nextSnapshots,
            historyStack: pushHistory(state.historyStack, { type: 'batch', changes }),
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      markBatchWatchedNone: (movies, language, currentBatch) =>
        set((state) => {
          const nextStates = { ...state.movieStates };
          const nextCounts = { ...state.movieWatchCounts };
          const nextSnapshots = { ...state.movieSnapshots };
          const changes: HistoryAction['changes'] = [];
          for (const m of movies) {
            changes.push({
              movieId: m.id,
              previousState: state.movieStates[m.id],
              previousCounts: state.movieWatchCounts[m.id],
            });
            nextStates[m.id] = 'unwatched';
            delete nextCounts[m.id];
            nextSnapshots[m.id] = m;
          }
          return {
            movieStates: nextStates,
            movieWatchCounts: nextCounts,
            movieSnapshots: nextSnapshots,
            currentBatchByLanguage: {
              ...state.currentBatchByLanguage,
              [language]: currentBatch + 1,
            },
            historyStack: pushHistory(state.historyStack, {
              type: 'batch',
              changes,
              previousBatch: { language, batchIndex: currentBatch },
            }),
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      confirmBatchAndAdvance: (movies, language, currentBatch) =>
        set((state) => {
          const nextStates = { ...state.movieStates };
          const nextSnapshots = { ...state.movieSnapshots };
          const changes: HistoryAction['changes'] = [];
          for (const m of movies) {
            nextSnapshots[m.id] = m;
            if (nextStates[m.id] === undefined) {
              changes.push({
                movieId: m.id,
                previousState: undefined,
                previousCounts: state.movieWatchCounts[m.id],
              });
              nextStates[m.id] = 'unwatched';
            }
          }
          return {
            movieStates: nextStates,
            movieSnapshots: nextSnapshots,
            currentBatchByLanguage: {
              ...state.currentBatchByLanguage,
              [language]: currentBatch + 1,
            },
            historyStack: pushHistory(state.historyStack, {
              type: 'batch',
              changes,
              previousBatch: { language, batchIndex: currentBatch },
            }),
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      skipBatch: (language, currentBatch) =>
        set((state) => ({
          currentBatchByLanguage: {
            ...state.currentBatchByLanguage,
            [language]: currentBatch + 1,
          },
          historyStack: pushHistory(state.historyStack, {
            type: 'batch',
            changes: [],
            previousBatch: { language, batchIndex: currentBatch },
          }),
          lastUpdatedAt: new Date().toISOString(),
        })),

      undoLast: () => {
        const state = get();
        if (state.historyStack.length === 0) return null;
        const last = state.historyStack[state.historyStack.length - 1];
        const nextStates = { ...state.movieStates };
        const nextCounts = { ...state.movieWatchCounts };
        for (const ch of last.changes) {
          if (ch.previousState === undefined) {
            delete nextStates[ch.movieId];
          } else {
            nextStates[ch.movieId] = ch.previousState;
          }
          if (ch.previousCounts === undefined) {
            delete nextCounts[ch.movieId];
          } else {
            nextCounts[ch.movieId] = ch.previousCounts;
          }
        }
        const nextBatches = { ...state.currentBatchByLanguage };
        if (last.previousBatch) {
          nextBatches[last.previousBatch.language] = last.previousBatch.batchIndex;
        }
        set({
          movieStates: nextStates,
          movieWatchCounts: nextCounts,
          currentBatchByLanguage: nextBatches,
          historyStack: state.historyStack.slice(0, -1),
          lastUpdatedAt: new Date().toISOString(),
        });
        return last;
      },

      setFavouriteMovieId: (favouriteMovieId) =>
        set({ favouriteMovieId, lastUpdatedAt: new Date().toISOString() }),

      setFavouriteTheatreMovieId: (favouriteTheatreMovieId) =>
        set({ favouriteTheatreMovieId, lastUpdatedAt: new Date().toISOString() }),

      setFavouriteOttMovieId: (favouriteOttMovieId) =>
        set({ favouriteOttMovieId, lastUpdatedAt: new Date().toISOString() }),

      toggleTopFiveId: (id) =>
        set((state) => {
          const exists = state.topFiveIds.includes(id);
          const next = exists
            ? state.topFiveIds.filter((x) => x !== id)
            : state.topFiveIds.length >= 5
              ? [...state.topFiveIds.slice(1), id]
              : [...state.topFiveIds, id];
          return {
            topFiveIds: next,
            topThreeIds: next.slice(0, 3),
            favouriteMovieId: next[0] ?? state.favouriteMovieId,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      toggleTopThreeId: (id) =>
        set((state) => {
          const exists = state.topThreeIds.includes(id);
          if (exists) {
            return {
              topThreeIds: state.topThreeIds.filter((x) => x !== id),
              lastUpdatedAt: new Date().toISOString(),
            };
          }
          if (state.topThreeIds.length >= 3) {
            return {
              topThreeIds: [...state.topThreeIds.slice(1), id],
              lastUpdatedAt: new Date().toISOString(),
            };
          }
          return {
            topThreeIds: [...state.topThreeIds, id],
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      setFavouriteTamilMovieId: (favouriteTamilMovieId) =>
        set({ favouriteTamilMovieId, lastUpdatedAt: new Date().toISOString() }),

      toggleSeriesSeason: (series, seasonNumber) =>
        set((state) => {
          const currentMap = state.selectedSeries ?? {};
          const existing = currentMap[series.id];
          const prevSeasons = existing ? existing.completedSeasonNumbers : [];
          const hasSeason = prevSeasons.includes(seasonNumber);
          const nextSeasons = hasSeason
            ? prevSeasons.filter((n) => n !== seasonNumber)
            : [...prevSeasons, seasonNumber].sort((a, b) => a - b);

          const nextMap = { ...currentMap };
          if (nextSeasons.length === 0) {
            delete nextMap[series.id];
          } else {
            nextMap[series.id] = {
              series,
              completedSeasonNumbers: nextSeasons,
            };
          }
          return {
            selectedSeries: nextMap,
            hasStartedJourney: true,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      selectAllSeriesSeasons: (series) =>
        set((state) => {
          const allNumbers = series.seasons.map((s) => s.seasonNumber).sort((a, b) => a - b);
          if (allNumbers.length === 0) return state;
          const currentMap = state.selectedSeries ?? {};
          return {
            selectedSeries: {
              ...currentMap,
              [series.id]: {
                series,
                completedSeasonNumbers: allNumbers,
              },
            },
            hasStartedJourney: true,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      removeSeries: (seriesId) =>
        set((state) => {
          const currentMap = state.selectedSeries ?? {};
          if (!(seriesId in currentMap)) return state;
          const nextMap = { ...currentMap };
          delete nextMap[seriesId];
          return {
            selectedSeries: nextMap,
            lastUpdatedAt: new Date().toISOString(),
          };
        }),

      setSelectedStoryTemplate: (selectedStoryTemplate) =>
        set({ selectedStoryTemplate, lastUpdatedAt: new Date().toISOString() }),

      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),

      syncCatalogueVersion: (catalogueVersion) =>
        set((state) => {
          if (state.catalogueVersion === catalogueVersion) return state;
          return { catalogueVersion };
        }),

      startJourney: () =>
        set({ hasStartedJourney: true, lastUpdatedAt: new Date().toISOString() }),

      resetJourney: () =>
        set({
          ...INITIAL_DATA,
          soundEnabled: get().soundEnabled,
          catalogueVersion: get().catalogueVersion,
        }),
    }),
    {
      name: 'dbc-cinema-wrapped-2026-v1',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({
        userName: state.userName,
        selectedLanguages: state.selectedLanguages,
        experienceMode: 'ultimate' as ExperienceMode,
        sortBy: state.sortBy,
        defaultWatchType: state.defaultWatchType,
        ticketPrice: state.ticketPrice,
        currentLanguageIndex: state.currentLanguageIndex,
        currentBatchByLanguage: state.currentBatchByLanguage,
        completedLanguages: state.completedLanguages,
        movieStates: state.movieStates,
        movieWatchCounts: state.movieWatchCounts,
        movieSnapshots: state.movieSnapshots,
        selectedSeries: state.selectedSeries,
        favouriteMovieId: state.favouriteMovieId,
        favouriteTheatreMovieId: state.favouriteTheatreMovieId,
        favouriteOttMovieId: state.favouriteOttMovieId,
        topFiveIds: state.topFiveIds,
        topThreeIds: state.topThreeIds,
        favouriteTamilMovieId: state.favouriteTamilMovieId,
        selectedStoryTemplate: state.selectedStoryTemplate,
        soundEnabled: state.soundEnabled,
        catalogueVersion: state.catalogueVersion,
        hasStartedJourney: state.hasStartedJourney,
        lastUpdatedAt: state.lastUpdatedAt,
      }),
    }
  )
);
