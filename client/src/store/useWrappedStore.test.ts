import { beforeEach, describe, expect, it } from 'vitest';
import { useWrappedStore } from './useWrappedStore';
import type { Movie } from '../types/movie';

const sampleMovie = (id: number): Movie => ({
  id,
  title: `Movie ${id}`,
  originalTitle: `Movie ${id}`,
  originalLanguage: 'ta',
  releaseDate: '2026-04-14',
  posterPath: null,
  backdropPath: null,
  overview: '',
  popularity: 80,
  voteAverage: 7.4,
  voteCount: 120,
  genreIds: [28],
  runtime: 130,
  director: 'Dir',
  mainCast: [],
  isFixture: true,
  needsReview: false,
  updatedAt: '2026-12-01T00:00:00Z',
});

describe('useWrappedStore state management', () => {
  beforeEach(() => {
    useWrappedStore.getState().resetJourney();
  });

  it('defaults to Tamil language, ultimate mode, theatre default tap, and ₹200 ticket price', () => {
    const s = useWrappedStore.getState();
    expect(s.selectedLanguages).toEqual(['ta']);
    expect(s.experienceMode).toBe('ultimate');
    expect(s.defaultWatchType).toBe('theatre');
    expect(s.ticketPrice).toBe(200);
    expect(s.soundEnabled).toBe(false);
  });

  it('supports watching a movie multiple times in BOTH Theatre & OTT and supports undo', () => {
    const m1 = sampleMovie(101);
    useWrappedStore.getState().toggleWatchedInGrid(m1);
    expect(useWrappedStore.getState().movieStates[101]).toBe('watched');
    expect(useWrappedStore.getState().movieWatchCounts[101]).toEqual({ theatre: 1, ott: 0 });

    useWrappedStore.getState().incrementWatchCount(m1, 'theatre');
    useWrappedStore.getState().incrementWatchCount(m1, 'ott');
    expect(useWrappedStore.getState().movieWatchCounts[101]).toEqual({ theatre: 2, ott: 1 });

    // Undo last OTT increment
    useWrappedStore.getState().undoLast();
    expect(useWrappedStore.getState().movieWatchCounts[101]).toEqual({ theatre: 2, ott: 0 });

    // Decrement theatre back to 0 -> automatically unmarks watched
    useWrappedStore.getState().decrementWatchCount(m1, 'theatre');
    useWrappedStore.getState().decrementWatchCount(m1, 'theatre');
    expect(useWrappedStore.getState().movieStates[101]).toBeUndefined();
    expect(useWrappedStore.getState().movieWatchCounts[101]).toBeUndefined();
  });

  it('distinguishes confirmBatch (marks unreviewed as unwatched) from skipBatch (keeps unreviewed)', () => {
    const m1 = sampleMovie(1);
    const m2 = sampleMovie(2);
    const m3 = sampleMovie(3);

    useWrappedStore.getState().toggleWatchedInGrid(m1);
    useWrappedStore.getState().confirmBatchAndAdvance([m1, m2], 'ta', 0);

    expect(useWrappedStore.getState().movieStates[1]).toBe('watched');
    expect(useWrappedStore.getState().movieStates[2]).toBe('unwatched');
    expect(useWrappedStore.getState().currentBatchByLanguage.ta).toBe(1);

    useWrappedStore.getState().skipBatch('ta', 1);
    expect(useWrappedStore.getState().movieStates[m3.id]).toBeUndefined();
    expect(useWrappedStore.getState().currentBatchByLanguage.ta).toBe(2);
  });

  it('adds an external movie via addAndMarkMovieWatched with watch medium and supports undo', () => {
    const ext = sampleMovie(888123);
    useWrappedStore.getState().addAndMarkMovieWatched(ext, 'ott');
    expect(useWrappedStore.getState().movieStates[888123]).toBe('watched');
    expect(useWrappedStore.getState().movieWatchCounts[888123]).toEqual({ theatre: 0, ott: 1 });
    expect(useWrappedStore.getState().movieSnapshots[888123].title).toBe('Movie 888123');

    useWrappedStore.getState().undoLast();
    expect(useWrappedStore.getState().movieStates[888123]).toBeUndefined();
  });

  it('tracks Top 5 favourites, Theatre Movie of the Year, and OTT Movie of the Year', () => {
    const ids = [1, 2, 3, 4, 5, 6];
    ids.forEach((id) => useWrappedStore.getState().toggleTopFiveId(id));
    expect(useWrappedStore.getState().topFiveIds).toEqual([2, 3, 4, 5, 6]);

    useWrappedStore.getState().setFavouriteTheatreMovieId(2);
    useWrappedStore.getState().setFavouriteOttMovieId(3);
    expect(useWrappedStore.getState().favouriteTheatreMovieId).toBe(2);
    expect(useWrappedStore.getState().favouriteOttMovieId).toBe(3);
  });
});
