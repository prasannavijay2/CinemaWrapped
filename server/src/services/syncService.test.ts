import { describe, expect, it } from 'vitest';
import { generateFixtureCatalogue } from '../database/fixtureCatalogue.js';
import { getEligibleDateBounds, isEligibleMovie } from './syncService.js';

describe('syncService eligibility and fixture generation', () => {
  it('enforces eligible 2026 release date bounds capped at current date', () => {
    const bounds = getEligibleDateBounds(2026, new Date('2026-06-15T10:00:00Z'));
    expect(bounds).toEqual({ gte: '2026-01-01', lte: '2026-06-15' });

    const decBounds = getEligibleDateBounds(2026, new Date('2027-01-10T00:00:00Z'));
    expect(decBounds).toEqual({ gte: '2026-01-01', lte: '2026-12-31' });
  });

  it('rejects unreleased, adult, video, and non-movie entries while honoring overrides', () => {
    const bounds = { gte: '2026-01-01', lte: '2026-12-07' };
    const exclude = new Set([999]);
    const include = new Set([777]);

    expect(
      isEligibleMovie(
        { id: 1, title: 'Valid Film', release_date: '2026-05-01', adult: false, video: false, runtime: 135 },
        bounds,
        exclude,
        include
      )
    ).toBe(true);

    expect(
      isEligibleMovie(
        { id: 2, title: 'Upcoming Film', release_date: '2026-12-25', adult: false, video: false },
        bounds,
        exclude,
        include
      )
    ).toBe(false);

    expect(
      isEligibleMovie(
        { id: 3, title: 'Making Of Featurette', release_date: '2026-03-10', adult: false, video: false },
        bounds,
        exclude,
        include
      )
    ).toBe(false);

    expect(
      isEligibleMovie(
        { id: 4, title: 'Adult Title', release_date: '2026-03-10', adult: true, video: false },
        bounds,
        exclude,
        include
      )
    ).toBe(false);

    expect(
      isEligibleMovie(
        { id: 999, title: 'Manually Excluded', release_date: '2026-03-10', adult: false, video: false },
        bounds,
        exclude,
        include
      )
    ).toBe(false);

    expect(
      isEligibleMovie(
        { id: 777, title: 'Manually Included', release_date: '2025-12-30', adult: false, video: false },
        bounds,
        exclude,
        include
      )
    ).toBe(true);

    // Re-released classic film allowed when allowAnyPastYear=true, while upcoming still blocked
    expect(
      isEligibleMovie(
        { id: 888, title: 'Ghilli', release_date: '2004-04-17', adult: false, video: false },
        bounds,
        exclude,
        include,
        true
      )
    ).toBe(true);

    expect(
      isEligibleMovie(
        { id: 889, title: 'Future 2027 Film', release_date: '2027-05-01', adult: false, video: false },
        bounds,
        exclude,
        include,
        true
      )
    ).toBe(false);
  });

  it('generates 500+ unique fixture movies with nullable runtimes preserved', () => {
    const movies = generateFixtureCatalogue(2026, '2026-12-07');
    expect(movies.length).toBeGreaterThanOrEqual(500);
    const uniqueIds = new Set(movies.map((m) => m.id));
    expect(uniqueIds.size).toBe(movies.length);
    expect(movies.some((m) => m.runtime === null)).toBe(true);
    expect(movies.some((m) => m.runtime !== null)).toBe(true);
    expect(movies.every((m) => m.isFixture)).toBe(true);
  });
});
