import { describe, expect, it } from 'vitest';
import type { Movie } from '../types/movie';
import { buildWrappedReport, classifyCinemaPersonality } from './wrappedReport';

function makeMovie(overrides: Partial<Movie>): Movie {
  return {
    id: 1,
    title: 'Sample',
    originalTitle: 'Sample',
    originalLanguage: 'ta',
    releaseDate: '2026-07-14',
    posterPath: null,
    backdropPath: null,
    overview: '',
    popularity: 50,
    voteAverage: 7.5,
    voteCount: 100,
    genreIds: [53],
    runtime: 140,
    director: 'Director',
    mainCast: [],
    isFixture: false,
    needsReview: false,
    updatedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

describe('wrappedReport calculations and personality classification', () => {
  it('handles zero watched movies gracefully without breaking', () => {
    const report = buildWrappedReport({
      userName: 'Asha',
      movieStates: { 1: 'unwatched' },
      movieMap: new Map([[1, makeMovie({ id: 1 })]]),
      eligibleCatalogueCount: 500,
      experienceMode: 'ultimate',
      favouriteMovieId: null,
      topThreeIds: [],
      favouriteTamilMovieId: null,
      isFixtureData: true,
    });

    expect(report.totalWatched).toBe(0);
    expect(report.totalUnwatched).toBe(1);
    expect(report.totalUnreviewed).toBe(499);
    expect(report.knownRuntimeHours).toBe(0);
    expect(report.personality.id).toBe('fresh-screen');
  });

  it('calculates multi-watch Theatre & OTT counts, both-medium count, ₹200/ticket spend, and most rewatched movie', () => {
    const m1 = makeMovie({ id: 10, title: 'Jailer 2', runtime: 120, releaseDate: '2026-07-05', genreIds: [53, 80] });
    const m2 = makeMovie({ id: 11, title: 'Midnight Mystery', runtime: null, releaseDate: '2026-07-20', genreIds: [53] });
    const m3 = makeMovie({ id: 12, title: 'Kochi Monsoon', runtime: 90, originalLanguage: 'ml', releaseDate: '2026-02-10', genreIds: [18] });

    const report = buildWrappedReport({
      userName: '',
      movieStates: { 10: 'watched', 11: 'watched', 12: 'watched' },
      movieWatchCounts: {
        10: { theatre: 3, ott: 2 }, // Watched in BOTH: 5 total watches (4 rewatches)!
        11: { theatre: 1, ott: 0 },
        12: { theatre: 0, ott: 2 }, // 1 rewatch
      },
      ticketPrice: 200,
      movieMap: new Map([
        [10, m1],
        [11, m2],
        [12, m3],
      ]),
      eligibleCatalogueCount: 100,
      experienceMode: 'ultimate',
      favouriteMovieId: 10,
      favouriteTheatreMovieId: 10,
      favouriteOttMovieId: 12,
      topFiveIds: [10, 12, 11],
      topThreeIds: [10, 12],
      favouriteTamilMovieId: 10,
      isFixtureData: false,
    });

    expect(report.totalWatched).toBe(3); // 3 unique movies
    expect(report.totalWatchSessions).toBe(8); // 5 + 1 + 2 = 8 total screenings/streams
    expect(report.totalRewatches).toBe(5); // (5-1) + (2-1) = 5 rewatches
    expect(report.rewatchedMovieCount).toBe(2);
    expect(report.theatreCount).toBe(4); // 3 + 1 theatre visits
    expect(report.theatreUniqueMovies).toBe(2);
    expect(report.ottCount).toBe(4); // 2 + 2 OTT streams
    expect(report.ottUniqueMovies).toBe(2);
    expect(report.bothTheatreAndOttCount).toBe(1); // m1 watched in both!
    expect(report.estimatedTheatreSpend).toBe(800); // 4 theatre visits * 200
    expect(report.theatreKnownRuntimeHours).toBe(6); // 120*3 / 60 = 6h (m2 has null runtime)
    expect(report.theatreKnownRuntimeDays).toBe(0.3);
    expect(report.isTheatreRuntimeEstimated).toBe(true);
    expect(report.ottKnownRuntimeHours).toBe(7); // (120*2 + 90*2)/60 = 420/60 = 7h
    expect(report.knownRuntimeMinutes).toBe(780); // 120*5 + 90*2
    expect(report.knownRuntimeHours).toBe(13);
    expect(report.topRewatchedMovie?.movie.id).toBe(10);
    expect(report.topRewatchedMovie?.totalWatches).toBe(5);
    expect(report.mostRewatchedMovies.length).toBe(2);
    expect(report.favouriteTheatreMovie?.id).toBe(10);
    expect(report.favouriteOttMovie?.id).toBe(12);
    expect(report.topFiveMovies.map((m) => m.id)).toEqual([10, 12, 11]);
    expect(report.platformPreference).toBe('Balanced Hybrid Viewer');
  });

  it('classifies Cinema Personalities deterministically', () => {
    expect(
      classifyCinemaPersonality({
        totalWatched: 210,
        topLanguageCode: 'ta',
        topLanguageShare: 0.8,
        distinctLanguageCount: 2,
        topGenreName: 'Action',
        topGenreShare: 0.4,
        distinctGenreCount: 5,
      }).title
    ).toBe('The Cinema Legend');

    expect(
      classifyCinemaPersonality({
        totalWatched: 150,
        topLanguageCode: 'ta',
        topLanguageShare: 0.9,
        distinctLanguageCount: 2,
        topGenreName: 'Drama',
        topGenreShare: 0.4,
        distinctGenreCount: 4,
      }).title
    ).toBe('Cinema Veriyan');

    expect(
      classifyCinemaPersonality({
        totalWatched: 25,
        topLanguageCode: 'ta',
        topLanguageShare: 0.8,
        distinctLanguageCount: 2,
        topGenreName: 'Drama',
        topGenreShare: 0.25,
        distinctGenreCount: 4,
      }).title
    ).toBe('The Kollywood Loyalist');

    expect(
      classifyCinemaPersonality({
        totalWatched: 30,
        topLanguageCode: 'ml',
        topLanguageShare: 0.35,
        distinctLanguageCount: 5,
        topGenreName: 'Drama',
        topGenreShare: 0.3,
        distinctGenreCount: 5,
      }).title
    ).toBe('The World Cinema Explorer');
  });
});
