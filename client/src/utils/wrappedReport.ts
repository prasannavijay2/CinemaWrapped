import { resolveMovieWatchCounts } from '../store/useWrappedStore';
import type {
  CinemaPersonality,
  CompletedSeriesSummary,
  ExperienceMode,
  Movie,
  MovieSelectionState,
  MovieWatchCounts,
  RewatchedMovieSummary,
  SelectedSeriesEntry,
  WatchMedium,
  WrappedReportData,
} from '../types/movie';
import { getUnlockedAchievements } from './achievements';
import { TMDB_GENRES, getLanguageDisplay } from './genres';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const SHORT_MONTH_NAMES = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

export interface PersonalityInput {
  totalWatched: number;
  theatreCount?: number;
  ottCount?: number;
  totalWatchSessions?: number;
  topLanguageCode: string | null;
  topLanguageShare: number;
  distinctLanguageCount: number;
  topGenreName: string | null;
  topGenreShare: number;
  distinctGenreCount: number;
}

export function classifyCinemaPersonality(input: PersonalityInput): CinemaPersonality {
  const {
    totalWatched,
    theatreCount = 0,
    ottCount = 0,
    totalWatchSessions = totalWatched,
    topLanguageCode,
    topLanguageShare,
    distinctLanguageCount,
    topGenreName,
    topGenreShare,
    distinctGenreCount,
  } = input;

  if (totalWatched === 0) {
    return {
      id: 'fresh-screen',
      title: 'The Fresh Screen',
      tagline: 'Zero 2026 films marked yet — the theatre awaits.',
      description:
        'Your 2026 watchlist is wide open. Pick a movie from the catalogue anytime to start your streak.',
      accent: '#4169FF',
    };
  }

  if (totalWatched >= 200) {
    return {
      id: 'cinema-legend',
      title: 'The Cinema Legend',
      tagline: '200+ films watched in a single year.',
      description: 'You turned 2026 into an unstoppable film festival of your own.',
      accent: '#FFC857',
    };
  }

  if (totalWatched >= 140) {
    return {
      id: 'cinema-veriyan',
      title: 'Cinema Veriyan',
      tagline: 'Pure, unfiltered big-screen devotion.',
      description: 'First-day shows, late-night streams, and zero regrets. You breathed cinema all year.',
      accent: '#D4FF3F',
    };
  }

  const totalSessions = Math.max(1, totalWatchSessions);
  if (theatreCount >= 25 && theatreCount / totalSessions >= 0.7) {
    return {
      id: 'theatre-regular',
      title: 'The Big-Screen Purist',
      tagline: `${theatreCount} theatre visits — nothing beats the darkened hall.`,
      description: 'Popcorn, roaring crowds, and Dolby sound defined your 2026 movie calendar.',
      accent: '#FFC857',
    };
  }

  if (distinctLanguageCount >= 4 && topLanguageShare < 0.55) {
    return {
      id: 'world-cinema-explorer',
      title: 'The World Cinema Explorer',
      tagline: 'Subtitles are no barrier to great storytelling.',
      description: `You crossed ${distinctLanguageCount} languages in 2026, chasing great cinema wherever it was made.`,
      accent: '#4169FF',
    };
  }

  if (topLanguageCode === 'ta' && topLanguageShare >= 0.65 && totalWatched >= 10) {
    return {
      id: 'kollywood-loyalist',
      title: 'The Kollywood Loyalist',
      tagline: 'Tamil cinema runs in your veins.',
      description: 'From mass theatre openings to rooted indie gems, Tamil cinema defined your 2026.',
      accent: '#D4FF3F',
    };
  }

  if (totalWatched >= 75) {
    return {
      id: 'certified-cinephile',
      title: 'Certified Cinephile',
      tagline: 'Consistent, passionate, and always up to date.',
      description: 'With 75+ films under your belt, you never missed the stories everyone was talking about.',
      accent: '#8B5CF6',
    };
  }

  if (ottCount >= 12 && ottCount / totalSessions >= 0.75) {
    return {
      id: 'streaming-marathoner',
      title: 'The Midnight Streamer',
      tagline: `${ottCount} OTT streams — your living room is your cinema.`,
      description: 'You caught 2026 cinema on your own schedule with endless late-night marathons.',
      accent: '#8B5CF6',
    };
  }

  if (topGenreName && ['Thriller', 'Mystery', 'Crime'].includes(topGenreName) && topGenreShare >= 0.3) {
    return {
      id: 'thriller-hunter',
      title: 'The Thriller Hunter',
      tagline: 'Plot twists, tension, and edge-of-your-seat nights.',
      description: 'You gravitated toward suspenseful mysteries and gritty crime stories all year long.',
      accent: '#FF408C',
    };
  }

  if (topGenreName && ['Action', 'Adventure', 'Sci-Fi'].includes(topGenreName) && topGenreShare >= 0.3) {
    return {
      id: 'action-enthusiast',
      title: 'The Action Enthusiast',
      tagline: 'Big stakes, loud soundscapes, pure adrenaline.',
      description: 'You showed up for spectacle, high-octane set pieces, and larger-than-life heroes.',
      accent: '#FF713D',
    };
  }

  if (topGenreName && ['Drama', 'Romance', 'Music'].includes(topGenreName) && topGenreShare >= 0.3) {
    return {
      id: 'emotional-moviegoer',
      title: 'The Emotional Moviegoer',
      tagline: 'Stories that linger long after the credits roll.',
      description: 'Character-driven dramas and heartfelt romances made your 2026 unforgettable.',
      accent: '#FF408C',
    };
  }

  if (distinctGenreCount >= 6 && totalWatched >= 12) {
    return {
      id: 'genre-explorer',
      title: 'The Genre Explorer',
      tagline: 'Curious taste with zero predictability.',
      description: 'You bounced effortlessly from thrillers to comedies to dramas without getting boxed in.',
      accent: '#8B5CF6',
    };
  }

  return {
    id: 'weekend-watcher',
    title: 'The Weekend Watcher',
    tagline: 'Curated picks over endless scrolling.',
    description: 'You chose the standout moments of 2026 and made every movie night count.',
    accent: '#FFC857',
  };
}

export function buildWrappedReport(params: {
  userName: string;
  movieStates: Record<number, Exclude<MovieSelectionState, 'unreviewed'>>;
  movieWatchCounts?: Record<number, MovieWatchCounts>;
  movieWatchTypes?: Record<number, WatchMedium>;
  selectedSeries?: Record<number, SelectedSeriesEntry>;
  ticketPrice?: number;
  movieMap: Map<number, Movie>;
  eligibleCatalogueCount: number;
  experienceMode?: ExperienceMode;
  favouriteMovieId: number | null;
  favouriteTheatreMovieId?: number | null;
  favouriteOttMovieId?: number | null;
  topFiveIds?: number[];
  topThreeIds: number[];
  favouriteTamilMovieId: number | null;
  isFixtureData: boolean;
}): WrappedReportData {
  const {
    userName,
    movieStates,
    movieWatchCounts = {},
    movieWatchTypes = {},
    selectedSeries = {},
    ticketPrice = 200,
    movieMap,
    eligibleCatalogueCount,
    experienceMode = 'ultimate',
    favouriteMovieId,
    favouriteTheatreMovieId = null,
    favouriteOttMovieId = null,
    topFiveIds = [],
    topThreeIds,
    favouriteTamilMovieId,
    isFixtureData,
  } = params;

  const watchedMovies: Movie[] = [];
  let totalUnwatched = 0;

  for (const [idStr, state] of Object.entries(movieStates)) {
    const id = Number(idStr);
    if (state === 'watched') {
      const m = movieMap.get(id);
      if (m) watchedMovies.push(m);
    } else if (state === 'unwatched') {
      totalUnwatched++;
    }
  }

  const uniqueWatched = Array.from(new Map(watchedMovies.map((m) => [m.id, m])).values());
  const totalWatched = uniqueWatched.length;
  const totalReviewed = totalWatched + totalUnwatched;
  const totalUnreviewed = Math.max(0, eligibleCatalogueCount - totalReviewed);
  const coveragePercentage =
    eligibleCatalogueCount > 0
      ? Math.min(100, Math.round((totalReviewed / eligibleCatalogueCount) * 100))
      : 0;

  let knownRuntimeMinutes = 0;
  let moviesWithKnownRuntime = 0;
  let moviesWithoutKnownRuntime = 0;

  let theatreCount = 0; // total theatre visits
  let theatreUniqueMovies = 0;
  let ottCount = 0; // total OTT views
  let ottUniqueMovies = 0;
  let bothTheatreAndOttCount = 0;
  let totalWatchSessions = 0;

  let theatreKnownRuntimeMinutes = 0;
  let theatreMoviesWithRuntime = 0;
  let theatreMoviesWithoutRuntime = 0;
  let ottKnownRuntimeMinutes = 0;

  const rewatchedList: RewatchedMovieSummary[] = [];

  for (const m of uniqueWatched) {
    const counts = resolveMovieWatchCounts(
      m.id,
      movieStates,
      movieWatchCounts,
      movieWatchTypes
    );
    const t = counts.theatre;
    const o = counts.ott;
    const totalForMovie = t + o;

    if (totalForMovie <= 0) continue;

    totalWatchSessions += totalForMovie;
    theatreCount += t;
    ottCount += o;
    if (t > 0) theatreUniqueMovies++;
    if (o > 0) ottUniqueMovies++;
    if (t > 0 && o > 0) bothTheatreAndOttCount++;

    if (totalForMovie > 1) {
      rewatchedList.push({
        movie: m,
        theatreCount: t,
        ottCount: o,
        totalWatches: totalForMovie,
      });
    }

    const hasRuntime = typeof m.runtime === 'number' && m.runtime > 0;
    const rt = hasRuntime ? (m.runtime as number) : 0;

    if (hasRuntime) {
      knownRuntimeMinutes += rt * totalForMovie;
      moviesWithKnownRuntime++;
    } else {
      moviesWithoutKnownRuntime++;
    }

    if (t > 0) {
      if (hasRuntime) {
        theatreKnownRuntimeMinutes += rt * t;
        theatreMoviesWithRuntime++;
      } else {
        theatreMoviesWithoutRuntime++;
      }
    }

    if (o > 0 && hasRuntime) {
      ottKnownRuntimeMinutes += rt * o;
    }
  }

  const mostRewatchedMovies = rewatchedList.sort(
    (a, b) =>
      b.totalWatches - a.totalWatches ||
      b.theatreCount - a.theatreCount ||
      b.movie.popularity - a.movie.popularity
  );
  const topRewatchedMovie = mostRewatchedMovies[0] ?? null;

  // Top 5 watched movies ranked by: #1 favourite -> total watches -> theatre visits -> popularity
  const topMovies: RewatchedMovieSummary[] = uniqueWatched
    .map((m) => {
      const c = resolveMovieWatchCounts(m.id, movieStates, movieWatchCounts, movieWatchTypes);
      return {
        movie: m,
        theatreCount: c.theatre,
        ottCount: c.ott,
        totalWatches: c.theatre + c.ott,
      };
    })
    .filter((item) => item.totalWatches > 0)
    .sort((a, b) => {
      const aFav = a.movie.id === favouriteMovieId ? 1 : 0;
      const bFav = b.movie.id === favouriteMovieId ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      if (a.totalWatches !== b.totalWatches) return b.totalWatches - a.totalWatches;
      if (a.theatreCount !== b.theatreCount) return b.theatreCount - a.theatreCount;
      return b.movie.popularity - a.movie.popularity;
    })
    .slice(0, 5);

  // Aggregate completed TV / web series seasons & episodes
  // Each completed season adds +1 to OTT count, and its episodes' runtime minutes add to OTT & total hours.
  const completedSeries: CompletedSeriesSummary[] = [];
  let seriesSeasonCount = 0;
  let seriesEpisodeCount = 0;
  let seriesRuntimeMinutes = 0;

  for (const entry of Object.values(selectedSeries ?? {})) {
    if (!entry?.series || !Array.isArray(entry.completedSeasonNumbers)) continue;
    const pickedSet = new Set(entry.completedSeasonNumbers);
    const seasons = (entry.series.seasons ?? [])
      .filter((s) => pickedSet.has(s.seasonNumber))
      .sort((a, b) => a.seasonNumber - b.seasonNumber);
    if (seasons.length === 0) continue;

    let epSum = 0;
    let minSum = 0;
    for (const s of seasons) {
      epSum += Math.max(0, s.episodeCount || 0);
      minSum += Math.max(0, s.totalRuntimeMinutes || 0);
    }

    seriesSeasonCount += seasons.length;
    seriesEpisodeCount += epSum;
    seriesRuntimeMinutes += minSum;

    completedSeries.push({
      series: entry.series,
      completedSeasons: seasons,
      seasonCount: seasons.length,
      episodeCount: epSum,
      runtimeMinutes: minSum,
      runtimeHours: Number((minSum / 60).toFixed(1)),
    });
  }
  completedSeries.sort((a, b) => b.runtimeMinutes - a.runtimeMinutes || b.episodeCount - a.episodeCount);
  const seriesCount = completedSeries.length;
  const seriesRuntimeHours = Number((seriesRuntimeMinutes / 60).toFixed(1));

  const movieOttCount = ottCount;
  const movieOttKnownRuntimeMinutes = ottKnownRuntimeMinutes;
  const movieOttKnownRuntimeHours = Number((movieOttKnownRuntimeMinutes / 60).toFixed(1));

  const combinedOttCount = movieOttCount + seriesSeasonCount;
  const combinedOttKnownRuntimeMinutes = movieOttKnownRuntimeMinutes + seriesRuntimeMinutes;
  const combinedTotalWatchSessions = totalWatchSessions + seriesSeasonCount;
  const combinedKnownRuntimeMinutes = knownRuntimeMinutes + seriesRuntimeMinutes;

  const knownRuntimeHours = Math.round(combinedKnownRuntimeMinutes / 60);
  const knownRuntimeDays = Number((knownRuntimeHours / 24).toFixed(1));
  const isRuntimeEstimated = moviesWithoutKnownRuntime > 0 && moviesWithKnownRuntime > 0;

  const theatreKnownRuntimeHours = Number((theatreKnownRuntimeMinutes / 60).toFixed(1));
  const theatreKnownRuntimeDays = Number((theatreKnownRuntimeHours / 24).toFixed(1));
  const isTheatreRuntimeEstimated =
    theatreMoviesWithoutRuntime > 0 && theatreMoviesWithRuntime > 0;
  const ottKnownRuntimeHours = Number((combinedOttKnownRuntimeMinutes / 60).toFixed(1));

  const theatrePercentage =
    combinedTotalWatchSessions > 0
      ? Math.round((theatreCount / combinedTotalWatchSessions) * 100)
      : 0;
  const ottPercentage = combinedTotalWatchSessions > 0 ? 100 - theatrePercentage : 0;

  const normalizedTicketPrice = Math.max(0, Math.round(ticketPrice));
  const estimatedTheatreSpend = theatreCount * normalizedTicketPrice;

  const totalRewatches = rewatchedList.reduce(
    (sum, item) => sum + Math.max(0, item.totalWatches - 1),
    0
  );
  const rewatchedMovieCount = rewatchedList.length;

  let platformPreference = 'Balanced Hybrid Viewer';
  if (combinedTotalWatchSessions === 0) {
    platformPreference = 'Uncharted Screen';
  } else if (theatreCount > 0 && combinedOttCount === 0) {
    platformPreference = 'Pure Big-Screen Purist';
  } else if (combinedOttCount > 0 && theatreCount === 0) {
    platformPreference = '100% Home Streamer';
  } else if (theatrePercentage >= 65) {
    platformPreference = 'Theatre-First Cinephile';
  } else if (ottPercentage >= 65) {
    platformPreference = 'OTT-First Binger';
  }

  // Language distribution
  const langCounts = new Map<string, number>();
  for (const m of uniqueWatched) {
    langCounts.set(m.originalLanguage, (langCounts.get(m.originalLanguage) ?? 0) + 1);
  }
  const languageBreakdown = Array.from(langCounts.entries())
    .map(([code, count]) => {
      const info = getLanguageDisplay(code);
      return {
        code,
        englishName: info.englishName,
        nativeName: info.nativeName,
        accentColor: info.accentColor,
        count,
        percentage: totalWatched > 0 ? Math.round((count / totalWatched) * 100) : 0,
      };
    })
    .sort((a, b) => b.count - a.count || a.englishName.localeCompare(b.englishName));

  const topLanguage = languageBreakdown[0]
    ? {
        code: languageBreakdown[0].code,
        englishName: languageBreakdown[0].englishName,
        nativeName: languageBreakdown[0].nativeName,
        accentColor: languageBreakdown[0].accentColor,
        count: languageBreakdown[0].count,
      }
    : null;

  // Genre distribution
  const genreCounts = new Map<number, number>();
  for (const m of uniqueWatched) {
    for (const gid of m.genreIds) {
      if (TMDB_GENRES[gid]) {
        genreCounts.set(gid, (genreCounts.get(gid) ?? 0) + 1);
      }
    }
  }
  const genreBreakdown = Array.from(genreCounts.entries())
    .map(([id, count]) => ({
      id,
      name: TMDB_GENRES[id],
      count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const topGenres = genreBreakdown.slice(0, 3);

  // Release month distribution
  const monthCounts = Array.from({ length: 12 }, () => 0);
  for (const m of uniqueWatched) {
    const parts = m.releaseDate.split('-');
    const monthNum = Number(parts[1]);
    if (monthNum >= 1 && monthNum <= 12) {
      monthCounts[monthNum - 1]++;
    }
  }
  const releaseMonthBreakdown = monthCounts.map((count, idx) => ({
    monthIndex: idx,
    monthName: MONTH_NAMES[idx],
    shortName: SHORT_MONTH_NAMES[idx],
    count,
  }));
  const bestMonth = [...releaseMonthBreakdown].sort((a, b) => b.count - a.count)[0];
  const topReleaseMonth =
    bestMonth && bestMonth.count > 0
      ? { monthName: bestMonth.monthName, count: bestMonth.count }
      : null;

  // Favourites
  const watchedMap = new Map(uniqueWatched.map((m) => [m.id, m]));
  const favouriteMovie = favouriteMovieId ? watchedMap.get(favouriteMovieId) ?? null : null;
  const favouriteTheatreMovie = favouriteTheatreMovieId
    ? watchedMap.get(favouriteTheatreMovieId) ?? null
    : null;
  const favouriteOttMovie = favouriteOttMovieId
    ? watchedMap.get(favouriteOttMovieId) ?? null
    : null;
  const resolvedTopFiveIds = topFiveIds.length > 0 ? topFiveIds : topThreeIds;
  const topFiveMovies = resolvedTopFiveIds
    .map((id) => watchedMap.get(id))
    .filter((m): m is Movie => Boolean(m))
    .slice(0, 5);
  const topThreeMovies = topThreeIds
    .map((id) => watchedMap.get(id))
    .filter((m): m is Movie => Boolean(m));
  const favouriteTamilMovie = favouriteTamilMovieId
    ? watchedMap.get(favouriteTamilMovieId) ?? null
    : null;

  const totalGenreMentions = genreBreakdown.reduce((sum, g) => sum + g.count, 0);
  const topGenreShare =
    topGenres[0] && totalGenreMentions > 0 ? topGenres[0].count / totalGenreMentions : 0;

  const personality = classifyCinemaPersonality({
    totalWatched,
    theatreCount,
    ottCount: combinedOttCount,
    totalWatchSessions: combinedTotalWatchSessions,
    topLanguageCode: topLanguage?.code ?? null,
    topLanguageShare: topLanguage && totalWatched > 0 ? topLanguage.count / totalWatched : 0,
    distinctLanguageCount: languageBreakdown.length,
    topGenreName: topGenres[0]?.name ?? null,
    topGenreShare,
    distinctGenreCount: genreBreakdown.length,
  });

  // Playful deterministic Cinema Status & Screening Vibe (inspired by Wrapped identity cards)
  let cinemaStatus = 'Opening Night Regular';
  let cinemaStatusSubtitle = `You caught ${totalWatched} 2026 releases across ${languageBreakdown.length || 1} language${languageBreakdown.length === 1 ? '' : 's'}.`;
  if (totalWatched === 0 && seriesSeasonCount === 0) {
    cinemaStatus = 'Fresh Ticket';
    cinemaStatusSubtitle = 'No 2026 films logged yet — the projector is warming up.';
  } else if (languageBreakdown.length >= 3) {
    cinemaStatus = 'Long Distance Cinema';
    cinemaStatusSubtitle = `Your love for cinema crossed ${languageBreakdown.length} languages and genres from everywhere.`;
  } else if (bothTheatreAndOttCount >= 2) {
    cinemaStatus = 'Double Feature Mode';
    cinemaStatusSubtitle = `You revisited ${bothTheatreAndOttCount} films across both big screens and OTT.`;
  } else if (theatreCount > combinedOttCount * 2 && theatreCount >= 3) {
    cinemaStatus = 'Popcorn & Dolby Loyalist';
    cinemaStatusSubtitle = `${theatreCount} big-screen visits with an estimated ~₹${estimatedTheatreSpend.toLocaleString('en-IN')} at the box office.`;
  } else if (combinedOttCount > theatreCount * 2 && combinedOttCount >= 3) {
    cinemaStatus = 'After-Hours Streamer';
    cinemaStatusSubtitle = `${combinedOttCount} late-night OTT streams right from your personal screen.`;
  }

  let cinemaVibePlace = 'A packed Friday night FDFS screening with roaring applause';
  let cinemaVibeReason = 'Because you chased high-energy theatrical moments in 2026.';
  if (totalWatched === 0 && seriesSeasonCount === 0) {
    cinemaVibePlace = 'An empty front-row seat waiting for the lights to dim';
    cinemaVibeReason = 'Pick any 2026 movie to unlock your screening vibe.';
  } else if (combinedOttCount > theatreCount) {
    cinemaVibePlace = 'A cozy midnight living-room marathon with zero pause regrets';
    cinemaVibeReason = `Because ${combinedOttCount} of your ${combinedTotalWatchSessions} watches happened on OTT.`;
  } else if (topGenres[0]?.name === 'Thriller' || topGenres[0]?.name === 'Mystery') {
    cinemaVibePlace = 'A late-night thriller show where nobody checked their phone';
    cinemaVibeReason = `Because ${topGenres[0].name} led your 2026 watchlist.`;
  } else if (topGenres[0]?.name === 'Drama' || topGenres[0]?.name === 'Romance') {
    cinemaVibePlace = 'An indie theatre screening lingering long past the end credits';
    cinemaVibeReason = `Because ${topGenres[0].name} stories stayed with you most.`;
  }

  return {
    userName: userName.trim(),
    totalWatched,
    totalWatchSessions: combinedTotalWatchSessions,
    totalUnwatched,
    totalUnreviewed,
    eligibleCatalogueCount,
    coveragePercentage,
    experienceMode,
    knownRuntimeMinutes: combinedKnownRuntimeMinutes,
    knownRuntimeHours,
    knownRuntimeDays,
    moviesWithKnownRuntime,
    moviesWithoutKnownRuntime,
    isRuntimeEstimated,
    theatreCount,
    theatreUniqueMovies,
    ottCount: combinedOttCount,
    ottUniqueMovies,
    bothTheatreAndOttCount,
    theatrePercentage,
    ottPercentage,
    theatreKnownRuntimeMinutes,
    theatreKnownRuntimeHours,
    theatreKnownRuntimeDays,
    theatreMoviesWithRuntime,
    theatreMoviesWithoutRuntime,
    isTheatreRuntimeEstimated,
    ottKnownRuntimeMinutes: combinedOttKnownRuntimeMinutes,
    ottKnownRuntimeHours,
    movieOttCount,
    movieOttKnownRuntimeHours,
    seriesCount,
    seriesSeasonCount,
    seriesEpisodeCount,
    seriesRuntimeMinutes,
    seriesRuntimeHours,
    completedSeries,
    ticketPrice: normalizedTicketPrice,
    estimatedTheatreSpend,
    platformPreference,
    totalRewatches,
    rewatchedMovieCount,
    mostRewatchedMovies,
    topRewatchedMovie,
    topMovies,
    cinemaStatus,
    cinemaStatusSubtitle,
    cinemaVibePlace,
    cinemaVibeReason,
    languageBreakdown,
    topLanguage,
    genreBreakdown,
    topGenres,
    releaseMonthBreakdown,
    topReleaseMonth,
    favouriteMovie,
    favouriteTheatreMovie,
    favouriteOttMovie,
    topFiveMovies,
    topThreeMovies,
    favouriteTamilMovie,
    personality,
    unlockedAchievements: getUnlockedAchievements(totalWatched),
    isFixtureData,
  };
}
