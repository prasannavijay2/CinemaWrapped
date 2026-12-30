import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Pause,
  Play,
  Repeat,
  Share2,
  Ticket,
  Tv,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import { BrandMark } from '../../components/BrandMark';
import { MoviePoster } from '../../components/MoviePoster';
import { useCatalogueStats } from '../../hooks/useCatalogue';
import { resolveMovieWatchCounts, useWrappedStore } from '../../store/useWrappedStore';
import type { Movie } from '../../types/movie';
import {
  submitWrappedReportAnalytics,
  trackEvent,
  trackEventOncePerJourney,
} from '../../utils/analytics';
import { buildWrappedReport } from '../../utils/wrappedReport';

interface SlideDef {
  num: string;
  id: string;
  title: string;
  subtitle: string;
  waveA: string;
  waveB: string;
  waveC: string;
  accent: string;
}

const SLIDE_DEFS: SlideDef[] = [
  { num: '01', id: '01', title: 'The Opening Credits', subtitle: 'Personalized cinematic introduction', waveA: '#4ADE80', waveB: '#38BDF8', waveC: '#FF5722', accent: '#D5F27E' },
  { num: '02', id: '02', title: 'Your Year in Numbers', subtitle: 'Total unique movies watched', waveA: '#8B5CF6', waveB: '#22D3EE', waveC: '#FDE047', accent: '#D5F27E' },
  { num: '03', id: '03', title: 'Your Big Screen Journey', subtitle: 'Theatre movies and total visits', waveA: '#FFC857', waveB: '#FF5722', waveC: '#8B5CF6', accent: '#FFC857' },
  { num: '04', id: '04', title: 'Your OTT Journey', subtitle: 'OTT movies and total viewings', waveA: '#6366F1', waveB: '#22D3EE', waveC: '#A855F7', accent: '#B6AEFF' },
  { num: '05', id: '05', title: 'Theatre vs OTT', subtitle: 'Viewing platform preference', waveA: '#FFC857', waveB: '#8B5CF6', waveC: '#22D3EE', accent: '#D5F27E' },
  { num: '06', id: '06', title: 'Time You Gave to Cinema', subtitle: 'Combined theatre and OTT watching hours', waveA: '#4ADE80', waveB: '#38BDF8', waveC: '#FF5722', accent: '#D5F27E' },
  { num: '07', id: '07', title: 'The Theatre Was Your Second Home', subtitle: 'Hours and days spent watching movies in theatres', waveA: '#FFC857', waveB: '#FF408C', waveC: '#38BDF8', accent: '#FFC857' },
  { num: '08', id: '08', title: 'Your Investment in Cinema', subtitle: 'Estimated theatre ticket expenditure', waveA: '#D5F27E', waveB: '#22C55E', waveC: '#FFC857', accent: '#D5F27E' },
  { num: '09', id: '09', title: 'Cinema Beyond Borders', subtitle: 'Language-wise movie breakdown', waveA: '#9333EA', waveB: '#22C55E', waveC: '#FFA8A8', accent: '#FFA8A8' },
  { num: '10', id: '10', title: 'Your Cinema Comfort Zone', subtitle: 'Most-watched language', waveA: '#22C55E', waveB: '#38BDF8', waveC: '#FF408C', accent: '#D4FF3F' },
  { num: '11', id: '11', title: 'Once Was Never Enough', subtitle: 'Total rewatches', waveA: '#FF408C', waveB: '#8B5CF6', waveC: '#FFC857', accent: '#FFA8A8' },
  { num: '12', id: '12', title: 'Your Movie on Repeat', subtitle: 'Most rewatched movie', waveA: '#6366F1', waveB: '#22D3EE', waveC: '#FDE047', accent: '#B6AEFF' },
  { num: '13', id: '13', title: 'Your Theatre Movie of the Year', subtitle: 'Favourite theatre movie', waveA: '#FFC857', waveB: '#FF5722', waveC: '#FDE047', accent: '#FFC857' },
  { num: '14', id: '14', title: 'Your OTT Movie of the Year', subtitle: 'Favourite OTT movie', waveA: '#8B5CF6', waveB: '#38BDF8', waveC: '#FF408C', accent: '#B6AEFF' },
  { num: '15', id: '15', title: 'The Unforgettable Five', subtitle: 'Top five favourite movies', waveA: '#FF408C', waveB: '#FFA8A8', waveC: '#8B5CF6', accent: '#FFA8A8' },
  { num: '16', id: '16', title: 'Your Cinema Personality', subtitle: 'Personalized cinema identity', waveA: '#6366F1', waveB: '#FF5722', waveC: '#4ADE80', accent: '#B6AEFF' },
  { num: '17', id: '17', title: 'My Cinema Wrapped 2026', subtitle: 'Consolidated shareable report', waveA: '#9333EA', waveB: '#22C55E', waveC: '#38BDF8', accent: '#FFA8A8' },
];

const TICKET_PRESETS = [150, 200, 250, 350];

export function WrappedReportPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { data: stats } = useCatalogueStats();

  const userName = useWrappedStore((s) => s.userName);
  const ticketPrice = useWrappedStore((s) => s.ticketPrice);
  const setTicketPrice = useWrappedStore((s) => s.setTicketPrice);
  const movieStates = useWrappedStore((s) => s.movieStates);
  const movieWatchCounts = useWrappedStore((s) => s.movieWatchCounts);
  const movieWatchTypes = useWrappedStore((s) => s.movieWatchTypes);
  const movieSnapshots = useWrappedStore((s) => s.movieSnapshots);
  const selectedSeries = useWrappedStore((s) => s.selectedSeries);
  const favouriteMovieId = useWrappedStore((s) => s.favouriteMovieId);
  const favouriteTheatreMovieId = useWrappedStore((s) => s.favouriteTheatreMovieId);
  const favouriteOttMovieId = useWrappedStore((s) => s.favouriteOttMovieId);
  const topFiveIds = useWrappedStore((s) => s.topFiveIds);
  const topThreeIds = useWrappedStore((s) => s.topThreeIds);
  const favouriteTamilMovieId = useWrappedStore((s) => s.favouriteTamilMovieId);

  const report = useMemo(() => {
    const map = new Map<number, Movie>(
      Object.entries(movieSnapshots).map(([k, v]) => [Number(k), v])
    );
    return buildWrappedReport({
      userName,
      movieStates,
      movieWatchCounts,
      movieWatchTypes,
      selectedSeries,
      ticketPrice,
      movieMap: map,
      eligibleCatalogueCount:
        stats?.totalMovies ?? Math.max(map.size, Object.keys(movieStates).length),
      experienceMode: 'ultimate',
      favouriteMovieId,
      favouriteTheatreMovieId,
      favouriteOttMovieId,
      topFiveIds,
      topThreeIds,
      favouriteTamilMovieId,
      isFixtureData: stats?.isFixtureData ?? false,
    });
  }, [
    userName,
    movieStates,
    movieWatchCounts,
    movieWatchTypes,
    selectedSeries,
    ticketPrice,
    movieSnapshots,
    stats?.totalMovies,
    stats?.isFixtureData,
    favouriteMovieId,
    favouriteTheatreMovieId,
    favouriteOttMovieId,
    topFiveIds,
    topThreeIds,
    favouriteTamilMovieId,
  ]);

  const [slideIndex, setSlideIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const safeIndex = Math.min(slideIndex, SLIDE_DEFS.length - 1);
  const currentSlide = SLIDE_DEFS[safeIndex];

  useEffect(() => {
    const movieCounts = Object.entries(movieStates)
      .filter(([, state]) => state === 'watched')
      .map(([idStr]) => {
        const id = Number(idStr);
        const c = resolveMovieWatchCounts(id, movieStates, movieWatchCounts, movieWatchTypes);
        return { tmdbMovieId: id, theatreCount: c.theatre, ottCount: c.ott };
      })
      .filter((x) => x.theatreCount + x.ottCount > 0);

    submitWrappedReportAnalytics({ report, movieCounts, topFiveIds });
    trackEventOncePerJourney('report_generated', 'report_generated', {
      totalWatched: report.totalWatched,
      theatreCount: report.theatreCount,
      ottCount: report.ottCount,
    });
  }, [report, movieStates, movieWatchCounts, movieWatchTypes, topFiveIds]);

  useEffect(() => {
    trackEvent('report_slide_viewed', { slide: currentSlide.id });
  }, [currentSlide.id]);

  const goNext = () => setSlideIndex((i) => Math.min(SLIDE_DEFS.length - 1, i + 1));
  const goPrev = () => setSlideIndex((i) => Math.max(0, i - 1));

  useEffect(() => {
    if (!autoPlay) return undefined;
    if (safeIndex >= SLIDE_DEFS.length - 1) {
      setAutoPlay(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setSlideIndex((i) => Math.min(SLIDE_DEFS.length - 1, i + 1));
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [autoPlay, safeIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlideIndex((i) => Math.min(SLIDE_DEFS.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const samplePosters = useMemo(() => {
    const watchedList = Object.entries(movieStates)
      .filter(([, s]) => s === 'watched')
      .map(([id]) => movieSnapshots[Number(id)])
      .filter((m): m is Movie => Boolean(m));
    return watchedList.slice(0, 6);
  }, [movieStates, movieSnapshots]);

  const heroSummaryMovie =
    report.favouriteTheatreMovie ??
    report.favouriteMovie ??
    report.topFiveMovies[0] ??
    report.topMovies[0]?.movie ??
    null;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#0A0A10] text-[#F8F7F4] flex flex-col justify-between">
      {/* Holographic Thermal Aurora Backdrop */}
      <div
        aria-hidden="true"
        className="absolute -top-28 -left-24 -right-24 h-[54vh] pointer-events-none transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse 65% 55% at 25% 32%, ${currentSlide.waveA}cc 0%, transparent 68%),
             radial-gradient(ellipse 58% 52% at 78% 24%, ${currentSlide.waveB}cc 0%, transparent 66%),
             radial-gradient(ellipse 52% 45% at 52% 45%, ${currentSlide.waveC}b3 0%, transparent 68%)`,
          filter: 'blur(72px)',
          opacity: 0.65,
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 film-grain opacity-70" />

      {/* 17-Segment Progress Bar & Controls */}
      <header className="relative z-20 shrink-0 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 space-y-2.5">
        <div className="flex gap-1" role="tablist" aria-label="17 Wrapped story slides">
          {SLIDE_DEFS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Slide ${s.num}: ${s.title}`}
              title={`${s.num} • ${s.title}`}
              className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden cursor-pointer"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: idx <= safeIndex ? '100%' : '0%',
                  backgroundColor: idx === safeIndex ? currentSlide.accent : 'rgba(255,255,255,0.85)',
                }}
              />
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <BrandMark compact />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              aria-label={autoPlay ? 'Pause autoplay' : 'Play autoplay'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full ios-glass-btn text-xs font-heading font-semibold cursor-pointer"
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{autoPlay ? 'Pause' : 'Autoplay'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/share?card=${currentSlide.id}`)}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-[#0A0A10] text-xs font-heading font-extrabold cursor-pointer shadow-lg border border-white/30 whitespace-nowrap shrink-0"
              style={{ backgroundColor: currentSlide.accent }}
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>Share Card {currentSlide.num}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide Content */}
      <section className="relative z-10 flex-1 overflow-y-auto w-full max-w-4xl mx-auto px-4 sm:px-8 py-3 sm:py-4 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
            className="w-full my-auto"
          >
            {/* 01 — The Opening Credits */}
            {currentSlide.id === '01' && (
              <div className="text-center space-y-5">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.26em] text-[#D5F27E]">
                  01 • {currentSlide.title}
                </p>
                <h1 className="font-display text-6xl sm:text-8xl md:text-9xl leading-[0.88] uppercase">
                  2026.
                  <br />
                  <span className="text-[#FFA8A8]">What a year</span>
                  <br />
                  for cinema.
                </h1>
                <p className="font-heading text-lg sm:text-2xl text-white/90 max-w-xl mx-auto">
                  {report.userName
                    ? `${report.userName}, lights down — here are your 2026 opening credits.`
                    : 'Lights down — here is your personalized 2026 cinema story.'}
                </p>
                {samplePosters.length > 0 && (
                  <div className="flex items-center justify-center gap-2 sm:gap-3 pt-3">
                    {samplePosters.slice(0, 4).map((m, i) => (
                      <div
                        key={m.id}
                        className="w-16 sm:w-20 aspect-[2/3] rounded-xl overflow-hidden border-2 border-[#F8F7F2] shadow-2xl"
                        style={{ transform: `rotate(${(i - 1.5) * 6}deg)` }}
                      >
                        <MoviePoster movie={m} size="w185" variant="mini" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 02 — Your Year in Numbers */}
            {currentSlide.id === '02' && (
              <div className="text-center space-y-4">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.25em] text-[#D5F27E]">
                  02 • {currentSlide.title}
                </p>
                <div
                  className="font-display text-[7rem] sm:text-[10rem] md:text-[11.5rem] leading-none text-[#D5F27E]"
                  style={{ textShadow: '0 0 60px rgba(213,242,126,0.28)' }}
                >
                  <AnimatedNumber value={report.totalWatched} />
                </div>
                <h2 className="font-display text-3xl sm:text-5xl uppercase">
                  {report.totalWatched === 1 ? 'UNIQUE MOVIE WATCHED' : 'UNIQUE MOVIES WATCHED'}
                </h2>
                <p className="font-heading text-base sm:text-xl text-white/85 max-w-lg mx-auto">
                  {report.totalWatchSessions > report.totalWatched
                    ? `${report.totalWatchSessions} total viewings including rewatches across 2026.`
                    : `${report.totalWatched} stories experienced across 2026.`}
                </p>
              </div>
            )}

            {/* 03 — Your Big Screen Journey */}
            {currentSlide.id === '03' && (
              <div className="text-center space-y-5 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/50 border border-[#FFC857]/50 text-[#FFC857] text-xs font-heading font-bold uppercase tracking-widest">
                  <Ticket className="w-4 h-4" />
                  <span>03 • {currentSlide.title}</span>
                </div>
                <div className="font-display text-[6.5rem] sm:text-[9.5rem] leading-none text-[#FFC857]">
                  <AnimatedNumber value={report.theatreCount} />
                </div>
                <h2 className="font-display text-3xl sm:text-5xl uppercase">
                  {report.theatreCount === 1 ? 'THEATRE VISIT' : 'TOTAL THEATRE VISITS'}
                </h2>
                <p className="font-heading text-lg sm:text-2xl text-white/90">
                  Across <strong className="text-[#FFC857]">{report.theatreUniqueMovies}</strong>{' '}
                  {report.theatreUniqueMovies === 1 ? 'movie' : 'distinct movies'} on the big
                  screen.
                </p>
              </div>
            )}

            {/* 04 — Your OTT Journey */}
            {currentSlide.id === '04' && (
              <div className="text-center space-y-5 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/50 border border-[#B6AEFF]/50 text-[#B6AEFF] text-xs font-heading font-bold uppercase tracking-widest">
                  <Tv className="w-4 h-4" />
                  <span>04 • {currentSlide.title}</span>
                </div>
                <div className="font-display text-[6.5rem] sm:text-[9.5rem] leading-none text-[#B6AEFF]">
                  <AnimatedNumber value={report.ottCount} />
                </div>
                <h2 className="font-display text-3xl sm:text-5xl uppercase">
                  {report.ottCount === 1 ? 'OTT VIEWING' : 'TOTAL OTT VIEWINGS'}
                </h2>
                <p className="font-heading text-lg sm:text-2xl text-white/90">
                  Across <strong className="text-[#B6AEFF]">{report.ottUniqueMovies}</strong>{' '}
                  {report.ottUniqueMovies === 1 ? 'movie' : 'distinct movies'} streamed at home
                  {report.seriesSeasonCount > 0 ? (
                    <>
                      {' '}
                      + <strong className="text-[#D5F27E]">{report.seriesSeasonCount}</strong>{' '}
                      series {report.seriesSeasonCount === 1 ? 'season' : 'seasons'} (
                      {report.seriesEpisodeCount}{' '}
                      {report.seriesEpisodeCount === 1 ? 'episode' : 'episodes'})
                    </>
                  ) : null}
                  .
                </p>
              </div>
            )}

            {/* 05 — Theatre vs OTT */}
            {currentSlide.id === '05' && (
              <div className="max-w-xl mx-auto space-y-6 text-center">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#D5F27E]">
                  05 • {currentSlide.title}
                </p>
                <h2 className="font-display text-4xl sm:text-6xl uppercase leading-none text-[#D5F27E]">
                  {report.platformPreference}
                </h2>
                {report.totalWatchSessions > 0 && (
                  <div className="space-y-3">
                    <div className="h-6 rounded-full bg-white/10 overflow-hidden flex p-1">
                      {report.theatreCount > 0 && (
                        <motion.div
                          initial={prefersReducedMotion ? false : { width: 0 }}
                          animate={{
                            width: `${
                              report.ottCount === 0
                                ? 100
                                : Math.min(92, Math.max(8, report.theatrePercentage))
                            }%`,
                          }}
                          transition={{ duration: 0.7 }}
                          className={`h-full bg-[#FFC857] ${
                            report.ottCount === 0 ? 'rounded-full' : 'rounded-l-full'
                          }`}
                        />
                      )}
                      {report.ottCount > 0 && (
                        <motion.div
                          initial={prefersReducedMotion ? false : { width: 0 }}
                          animate={{
                            width: `${
                              report.theatreCount === 0
                                ? 100
                                : 100 - Math.min(92, Math.max(8, report.theatrePercentage))
                            }%`,
                          }}
                          transition={{ duration: 0.7 }}
                          className={`h-full bg-[#B8AEFF] ${
                            report.theatreCount === 0 ? 'rounded-full' : 'rounded-r-full'
                          }`}
                        />
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="rounded-[28px] ios-glass-card !border-[#F5C451]/45 p-5">
                        <span className="text-xs font-heading text-[#F5C451] uppercase">Theatre</span>
                        <div className="font-display text-5xl text-[#F5C451] mt-1">
                          {report.theatrePercentage}%
                        </div>
                        <span className="text-xs text-white/75">
                          {report.theatreCount} {report.theatreCount === 1 ? 'visit' : 'visits'}
                        </span>
                      </div>
                      <div className="rounded-[28px] ios-glass-card !border-[#B8AEFF]/45 p-5">
                        <span className="text-xs font-heading text-[#B8AEFF] uppercase">OTT</span>
                        <div className="font-display text-5xl text-[#B8AEFF] mt-1">
                          {report.ottPercentage}%
                        </div>
                        <span className="text-xs text-white/75">
                          {report.ottCount} {report.ottCount === 1 ? 'viewing' : 'viewings'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                {report.bothTheatreAndOttCount > 0 && (
                  <p className="text-sm font-heading font-bold text-[#D5F27E]">
                    {report.bothTheatreAndOttCount}{' '}
                    {report.bothTheatreAndOttCount === 1 ? 'movie was' : 'movies were'} watched on
                    BOTH Theatre &amp; OTT!
                  </p>
                )}
              </div>
            )}

            {/* 06 — Time You Gave to Cinema */}
            {currentSlide.id === '06' && (
              <div className="text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/45 border border-[#D5F27E]/40 text-[#D5F27E] text-xs font-heading font-bold uppercase tracking-widest">
                  <Clock className="w-4 h-4" />
                  <span>06 • {currentSlide.title}</span>
                </div>
                {report.moviesWithKnownRuntime > 0 || report.seriesRuntimeMinutes > 0 ? (
                  <>
                    <div
                      className="font-display text-[5.5rem] sm:text-[9rem] leading-none text-[#D5F27E]"
                      style={{ textShadow: '0 0 55px rgba(213,242,126,0.28)' }}
                    >
                      <AnimatedNumber value={report.knownRuntimeHours} />{' '}
                      <span className="text-4xl sm:text-6xl">HRS</span>
                    </div>
                    <p className="font-heading text-lg sm:text-2xl text-white/90">
                      <strong className="text-[#D5F27E]">
                        {report.knownRuntimeMinutes.toLocaleString()}
                      </strong>{' '}
                      {report.isRuntimeEstimated ? 'known' : 'total'} minutes (~
                      {report.knownRuntimeDays}{' '}
                      {report.knownRuntimeDays === 1 ? 'day' : 'days'}) —{' '}
                      <strong className="text-[#FFC857]">{report.theatreKnownRuntimeHours}h</strong>{' '}
                      Theatre +{' '}
                      <strong className="text-[#B6AEFF]">{report.ottKnownRuntimeHours}h</strong> OTT.
                    </p>
                    {report.seriesEpisodeCount > 0 && (
                      <p className="text-sm font-heading font-semibold text-[#D5F27E]/90 max-w-lg mx-auto">
                        Includes {report.seriesCount} series • {report.seriesSeasonCount}{' '}
                        {report.seriesSeasonCount === 1 ? 'season' : 'seasons'} •{' '}
                        {report.seriesEpisodeCount}{' '}
                        {report.seriesEpisodeCount === 1 ? 'episode' : 'episodes'} (
                        {report.seriesRuntimeHours}h)
                      </p>
                    )}
                    {report.moviesWithoutKnownRuntime > 0 && (
                      <p className="text-xs text-white/60 max-w-md mx-auto">
                        Known runtime across {report.moviesWithKnownRuntime} of{' '}
                        {report.totalWatched} movies with recorded runtime.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-display text-4xl uppercase">Runtime Data Unavailable</p>
                )}
              </div>
            )}

            {/* 07 — The Theatre Was Your Second Home */}
            {currentSlide.id === '07' && (
              <div className="text-center space-y-4 max-w-xl mx-auto">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#FFC857]">
                  07 • {currentSlide.title}
                </p>
                <div className="font-display text-[6rem] sm:text-[9rem] leading-none text-[#FFC857]">
                  {report.theatreKnownRuntimeHours}
                  <span className="text-4xl sm:text-6xl ml-2">HRS</span>
                </div>
                <h2 className="font-display text-3xl sm:text-5xl uppercase">
                  {report.theatreKnownRuntimeDays}{' '}
                  {report.theatreKnownRuntimeDays === 1 ? 'DAY' : 'DAYS'} INSIDE THEATRES
                </h2>
                <p className="font-heading text-base sm:text-xl text-white/85">
                  Across {report.theatreCount}{' '}
                  {report.theatreCount === 1 ? 'theatre visit' : 'theatre visits'} in 2026
                  {report.isTheatreRuntimeEstimated ? ' (based on movies with known runtime)' : ''}.
                </p>
              </div>
            )}

            {/* 08 — Your Investment in Cinema */}
            {currentSlide.id === '08' && (
              <div className="text-center space-y-5 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/50 border border-[#D5F27E]/50 text-[#D5F27E] text-xs font-heading font-bold uppercase tracking-widest">
                  <Wallet className="w-4 h-4" />
                  <span>08 • {currentSlide.title}</span>
                </div>
                <div
                  className="font-display text-6xl sm:text-8xl md:text-9xl leading-none text-[#D5F27E]"
                  style={{ textShadow: '0 0 55px rgba(213,242,126,0.28)' }}
                >
                  ~₹{report.estimatedTheatreSpend.toLocaleString('en-IN')}
                </div>
                <p className="font-heading text-lg sm:text-2xl text-white/90">
                  Estimated across <strong>{report.theatreCount}</strong> theatre{' '}
                  {report.theatreCount === 1 ? 'ticket' : 'tickets'} at ₹{report.ticketPrice} avg
                  per movie.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs pt-1">
                  <span className="text-white/65 font-heading">Adjust avg ticket:</span>
                  {TICKET_PRESETS.map((price) => (
                    <button
                      key={price}
                      type="button"
                      onClick={() => setTicketPrice(price)}
                      className={`px-3 py-1 rounded-full font-heading font-bold transition-colors cursor-pointer ${
                        ticketPrice === price
                          ? 'bg-[#D5F27E] text-[#08080D]'
                          : 'bg-white/10 text-white/75 hover:bg-white/20'
                      }`}
                    >
                      ₹{price}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 09 — Cinema Beyond Borders */}
            {currentSlide.id === '09' && (
              <div className="space-y-5 max-w-xl mx-auto">
                <div className="text-center space-y-1.5">
                  <p className="text-xs font-heading font-bold uppercase tracking-[0.22em] text-[#FFA8A8]">
                    09 • {currentSlide.title}
                  </p>
                  <h2 className="font-display text-4xl sm:text-6xl uppercase leading-none">
                    Language Breakdown
                  </h2>
                </div>
                {report.languageBreakdown.length === 0 ? (
                  <p className="text-center text-white/75">No watched languages recorded yet.</p>
                ) : (
                  <div className="space-y-3 pt-1">
                    {report.languageBreakdown.slice(0, 6).map((item, idx) => (
                      <div key={item.code} className="space-y-1">
                        <div className="flex items-center justify-between text-sm sm:text-base font-heading font-bold">
                          <span>
                            {item.nativeName}{' '}
                            <span className="text-white/60 text-xs">({item.englishName})</span>
                          </span>
                          <span style={{ color: item.accentColor }}>{item.count}</span>
                        </div>
                        <div className="h-3.5 rounded-full bg-black/45 overflow-hidden p-0.5">
                          <motion.div
                            initial={prefersReducedMotion ? false : { width: 0 }}
                            animate={{ width: `${Math.max(8, item.percentage)}%` }}
                            transition={{ duration: 0.7, delay: idx * 0.08 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: item.accentColor }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 10 — Your Cinema Comfort Zone */}
            {currentSlide.id === '10' && (
              <div className="text-center space-y-4">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#D4FF3F]">
                  10 • {currentSlide.title}
                </p>
                {report.topLanguage ? (
                  <>
                    <div
                      className="font-bold text-6xl sm:text-8xl md:text-9xl leading-tight"
                      style={{ color: report.topLanguage.accentColor }}
                    >
                      {report.topLanguage.nativeName}
                    </div>
                    <h2 className="font-display text-3xl sm:text-5xl uppercase">
                      {report.topLanguage.englishName} Cinema
                    </h2>
                    <p className="font-heading text-lg sm:text-2xl text-white/85">
                      Your most-watched language with {report.topLanguage.count}{' '}
                      {report.topLanguage.count === 1 ? 'movie' : 'movies'}.
                    </p>
                  </>
                ) : (
                  <h2 className="font-display text-4xl uppercase">Every language awaits!</h2>
                )}
              </div>
            )}

            {/* 11 — Once Was Never Enough */}
            {currentSlide.id === '11' && (
              <div className="text-center space-y-4 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/50 border border-[#FFA8A8]/50 text-[#FFA8A8] text-xs font-heading font-bold uppercase tracking-widest">
                  <Repeat className="w-4 h-4" />
                  <span>11 • {currentSlide.title}</span>
                </div>
                <div className="font-display text-[6.5rem] sm:text-[9.5rem] leading-none text-[#FFA8A8]">
                  <AnimatedNumber value={report.totalRewatches} />
                </div>
                <h2 className="font-display text-3xl sm:text-5xl uppercase">
                  {report.totalRewatches === 1 ? 'REWATCH IN 2026' : 'TOTAL REWATCHES IN 2026'}
                </h2>
                <p className="font-heading text-base sm:text-xl text-white/85">
                  {report.totalRewatches > 0
                    ? `You returned to ${report.rewatchedMovieCount} ${
                        report.rewatchedMovieCount === 1 ? 'film' : 'films'
                      } for extra viewings.`
                    : 'Zero repeats — every single film you saw in 2026 was a fresh watch.'}
                </p>
              </div>
            )}

            {/* 12 — Your Movie on Repeat */}
            {currentSlide.id === '12' && (
              <div className="max-w-lg mx-auto space-y-4 text-center">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#B6AEFF]">
                  12 • {currentSlide.title}
                </p>
                {report.topRewatchedMovie ? (
                  <>
                    <div className="relative mx-auto max-w-sm rounded-tl-[5rem] rounded-tr-[32px] rounded-br-[32px] rounded-bl-[32px] bg-gradient-to-br from-[#FDE047]/25 via-[#6366F1]/85 to-[#22D3EE]/85 backdrop-blur-xl p-6 pr-12 text-left shadow-2xl -rotate-1 border border-white/25">
                      <div className="absolute top-0 right-0 bottom-0 w-9 border-l border-white/30 bg-white/15 rounded-r-[32px] flex flex-col items-center justify-between py-4 text-[#0A0A10] font-heading font-black text-[10px] tracking-widest">
                        <span style={{ writingMode: 'vertical-rl' }}>2026 DBC WRAPPED</span>
                        <span style={{ writingMode: 'vertical-rl' }}>ON REPEAT</span>
                      </div>
                      <div className="w-36 h-36 mx-auto rounded-full overflow-hidden border-4 border-white/80 shadow-xl mb-4">
                        <MoviePoster movie={report.topRewatchedMovie.movie} size="w342" priority />
                      </div>
                      <h2 className="font-display text-3xl sm:text-4xl leading-none text-white">
                        {report.topRewatchedMovie.movie.title}
                      </h2>
                      <div className="mt-3 pt-3 border-t border-white/35 flex items-center justify-between text-white">
                        <span className="font-display text-3xl text-[#B9F36A]">
                          {report.topRewatchedMovie.totalWatches}× WATCHED
                        </span>
                        <span className="text-xs font-heading font-bold text-right">
                          {report.topRewatchedMovie.theatreCount}T /{' '}
                          {report.topRewatchedMovie.ottCount}O
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-[34px] ios-glass-card p-8 space-y-3">
                    <h2 className="font-display text-4xl">No Movie on Repeat Yet</h2>
                    <p className="text-sm text-white/75">
                      Use the + stepper on any watched movie if you saw it more than once.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 13 — Your Theatre Movie of the Year */}
            {currentSlide.id === '13' && (
              <div className="max-w-2xl mx-auto text-center sm:text-left">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#FFC857] text-center mb-4">
                  13 • {currentSlide.title}
                </p>
                {report.favouriteTheatreMovie ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
                    <div className="p-2.5 bg-[#F8F7F2] rounded-3xl shadow-2xl -rotate-1 shrink-0">
                      <div className="w-44 sm:w-52 aspect-[2/3] rounded-2xl overflow-hidden">
                        <MoviePoster movie={report.favouriteTheatreMovie} size="w500" priority />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC857] text-[#08080D] text-xs font-heading font-extrabold uppercase">
                        <Ticket className="w-3.5 h-3.5" />
                        Theatre Movie of 2026
                      </span>
                      <h2 className="font-display text-4xl sm:text-6xl uppercase leading-none text-[#FFC857]">
                        {report.favouriteTheatreMovie.title}
                      </h2>
                      <p className="text-sm text-white/80 font-heading">
                        {report.favouriteTheatreMovie.director
                          ? `Directed by ${report.favouriteTheatreMovie.director}`
                          : report.favouriteTheatreMovie.releaseDate}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-md mx-auto rounded-[34px] ios-glass-card p-7 text-center space-y-3">
                    <h2 className="font-display text-3xl">No Theatre Pick Selected</h2>
                    <p className="text-sm text-white/75">
                      Pick your Theatre Movie of the Year in Favourites to spotlight it here.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/favourites')}
                      className="px-5 py-2.5 rounded-full bg-[#F5C451] text-[#0A0A10] text-xs font-heading font-extrabold cursor-pointer"
                    >
                      Pick in Favourites
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 14 — Your OTT Movie of the Year */}
            {currentSlide.id === '14' && (
              <div className="max-w-2xl mx-auto text-center sm:text-left">
                <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#B6AEFF] text-center mb-4">
                  14 • {currentSlide.title}
                </p>
                {report.favouriteOttMovie ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
                    <div className="p-2.5 bg-[#F8F7F2] rounded-3xl shadow-2xl rotate-1 shrink-0">
                      <div className="w-44 sm:w-52 aspect-[2/3] rounded-2xl overflow-hidden">
                        <MoviePoster movie={report.favouriteOttMovie} size="w500" priority />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B6AEFF] text-[#08080D] text-xs font-heading font-extrabold uppercase">
                        <Tv className="w-3.5 h-3.5" />
                        OTT Movie of 2026
                      </span>
                      <h2 className="font-display text-4xl sm:text-6xl uppercase leading-none text-[#B6AEFF]">
                        {report.favouriteOttMovie.title}
                      </h2>
                      <p className="text-sm text-white/80 font-heading">
                        {report.favouriteOttMovie.director
                          ? `Directed by ${report.favouriteOttMovie.director}`
                          : report.favouriteOttMovie.releaseDate}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-md mx-auto rounded-[34px] ios-glass-card p-7 text-center space-y-3">
                    <h2 className="font-display text-3xl">No OTT Pick Selected</h2>
                    <p className="text-sm text-white/75">
                      Pick your OTT Movie of the Year in Favourites to spotlight it here.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/favourites')}
                      className="px-5 py-2.5 rounded-full bg-[#B8AEFF] text-[#0A0A10] text-xs font-heading font-extrabold cursor-pointer"
                    >
                      Pick in Favourites
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 15 — The Unforgettable Five */}
            {currentSlide.id === '15' && (
              <div className="max-w-2xl mx-auto space-y-5">
                <div className="text-center space-y-1">
                  <p className="text-xs font-heading font-bold uppercase tracking-[0.24em] text-[#FFA8A8]">
                    15 • {currentSlide.title}
                  </p>
                  <h2 className="font-display text-4xl sm:text-5xl uppercase">
                    Your Top 5 Favourites
                  </h2>
                </div>
                {report.topFiveMovies.length > 0 ? (
                  <div className="border-t border-[#FFA8A8]/55">
                    {report.topFiveMovies.map((m, idx) => (
                      <div
                        key={m.id}
                        className="border-b border-[#FFA8A8]/55 py-2.5 sm:py-3 flex items-center gap-3.5"
                      >
                        <span className="font-display text-2xl sm:text-3xl text-[#FFA8A8] w-7 shrink-0">
                          {idx + 1}
                        </span>
                        <div className="w-10 h-14 rounded-lg overflow-hidden shrink-0 border border-white/20">
                          <MoviePoster movie={m} size="w185" variant="mini" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-heading font-extrabold text-base sm:text-xl text-[#F8F7F2] truncate">
                            {m.title}
                          </p>
                          <p className="text-xs text-white/65 truncate">
                            {m.director || m.releaseDate}
                          </p>
                        </div>
                        {idx === 0 && <Crown className="w-5 h-5 text-[#FFC857] shrink-0" />}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="max-w-md mx-auto rounded-[34px] ios-glass-card p-7 text-center space-y-3">
                    <h2 className="font-display text-3xl">Pick Your Top 5</h2>
                    <p className="text-sm text-white/75">
                      Rank up to 5 unforgettable 2026 films in Favourites.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/favourites')}
                      className="px-5 py-2.5 rounded-full bg-[#FFA8B8] text-[#0A0A10] text-xs font-heading font-extrabold cursor-pointer"
                    >
                      Select Top 5
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 16 — Your Cinema Personality */}
            {currentSlide.id === '16' && (
              <div className="max-w-xl mx-auto space-y-5">
                <div className="text-center space-y-3">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/45 border border-white/20 text-xs font-heading font-bold uppercase tracking-[0.25em] text-[#B6AEFF]">
                    <span>16 • {currentSlide.title}</span>
                  </div>
                  <h2
                    className="font-display text-5xl sm:text-7xl uppercase leading-[0.92]"
                    style={{ color: report.personality.accent }}
                  >
                    {report.personality.title}
                  </h2>
                  <p className="text-sm sm:text-base text-white/85">
                    {report.personality.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/15">
                  <div>
                    <span className="text-xs text-white/60 font-heading block mb-1">
                      Cinema Status
                    </span>
                    <p className="font-heading font-extrabold text-xl text-[#D5F27E]">
                      {report.cinemaStatus}
                    </p>
                    <p className="text-xs text-white/70 mt-1">{report.cinemaStatusSubtitle}</p>
                  </div>
                  <div>
                    <span className="text-xs text-white/60 font-heading block mb-1">
                      My Screening Place
                    </span>
                    <p className="font-heading font-extrabold text-base sm:text-lg text-[#FFA8A8] leading-snug">
                      {report.cinemaVibePlace}
                    </p>
                    <p className="text-xs text-white/70 mt-1">{report.cinemaVibeReason}</p>
                  </div>
                </div>
              </div>
            )}

            {/* 17 — My Cinema Wrapped 2026 */}
            {currentSlide.id === '17' && (
              <div className="max-w-2xl mx-auto space-y-4 my-auto">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {heroSummaryMovie && (
                      <div className="w-16 sm:w-20 aspect-[2/3] rounded-xl overflow-hidden border-2 border-[#F8F7F2] shadow-xl shrink-0 -rotate-2">
                        <MoviePoster movie={heroSummaryMovie} size="w185" variant="mini" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-heading font-bold uppercase tracking-[0.22em] text-[#FFA8A8]">
                        17 • Deep Breathe Cinema
                      </p>
                      <h2 className="font-display text-2xl sm:text-4xl leading-[1.05] mt-0.5">
                        {report.userName ? `${report.userName}'s ` : 'My '}Cinema Wrapped 2026
                      </h2>
                      <p className="text-xs text-white/70 mt-1">
                        {report.totalWatched} unique movies ({report.totalWatchSessions} views) •{' '}
                        {report.personality.title}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 border-t border-white/15 pt-3.5">
                  <div>
                    <span className="text-[11px] font-heading text-white/60 block mb-1">
                      Top Movies
                    </span>
                    <div className="space-y-0.5">
                      {(report.topFiveMovies.length > 0
                        ? report.topFiveMovies
                        : report.topMovies.map((x) => x.movie)
                      )
                        .slice(0, 4)
                        .map((m, idx) => (
                          <p
                            key={m.id}
                            className="text-xs sm:text-sm font-heading font-extrabold text-[#FFA8A8] truncate"
                          >
                            <span className="opacity-70 mr-1.5">{idx + 1}</span>
                            {m.title}
                          </p>
                        ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-heading text-white/60 block mb-1">
                      Theatre &amp; OTT
                    </span>
                    <p className="text-sm font-heading font-extrabold text-[#FFC857]">
                      {report.theatreCount} Theatre ({report.theatreKnownRuntimeHours}h)
                    </p>
                    <p className="text-xs font-heading font-bold text-[#D5F27E]">
                      Est. ~₹{report.estimatedTheatreSpend.toLocaleString('en-IN')} spent
                    </p>
                    <p className="text-xs font-heading font-bold text-[#B6AEFF]">
                      {report.ottCount} OTT ({report.ottKnownRuntimeHours}h)
                    </p>
                    {report.seriesEpisodeCount > 0 && (
                      <p className="text-[11px] font-heading font-semibold text-[#D5F27E]">
                        Includes series: {report.seriesEpisodeCount}{' '}
                        {report.seriesEpisodeCount === 1 ? 'episode' : 'episodes'} (
                        {report.seriesSeasonCount}{' '}
                        {report.seriesSeasonCount === 1 ? 'season' : 'seasons'})
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] font-heading text-white/60 block">
                      Total Watch Time
                    </span>
                    <p className="font-display text-3xl text-[#D5F27E] leading-none mt-1">
                      {report.knownRuntimeHours}h ({report.knownRuntimeMinutes.toLocaleString()}m)
                    </p>
                    {report.seriesEpisodeCount > 0 && (
                      <p className="text-[11px] font-heading text-white/75 mt-1">
                        Includes {report.seriesCount} series • {report.seriesEpisodeCount} eps (
                        {report.seriesRuntimeHours}h)
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] font-heading text-white/60 block">
                      Top Language &amp; Repeat
                    </span>
                    <p className="text-sm font-heading font-extrabold text-[#FFA8A8] truncate mt-1">
                      {report.topLanguage?.englishName ?? '—'}
                      {report.topRewatchedMovie
                        ? ` • ${report.topRewatchedMovie.movie.title} (${report.topRewatchedMovie.totalWatches}×)`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/share')}
                    className="flex-1 py-3 px-5 rounded-full bg-[#FFA8B8] text-[#0A0A10] font-heading font-extrabold text-sm whitespace-nowrap flex items-center justify-center gap-2 hover:brightness-105 cursor-pointer shadow-lg"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>Open 17 Party Story Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/select')}
                    className="py-3 px-5 rounded-full ios-glass-btn text-xs sm:text-sm font-heading font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Edit Movies
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Bottom Slide Navigation */}
      <footer className="relative z-20 shrink-0 w-full max-w-4xl mx-auto px-4 sm:px-8 py-3 sm:pb-5 pb-[calc(0.75rem+var(--safe-bottom))] flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={goPrev}
          disabled={safeIndex === 0}
          aria-label="Previous slide"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full ios-glass-btn disabled:opacity-30 text-xs font-heading font-bold cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        <span className="text-xs font-heading text-white/75 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10">
          {currentSlide.num} / {SLIDE_DEFS.length}
        </span>

        {safeIndex < SLIDE_DEFS.length - 1 ? (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/90 text-[#0A0A10] hover:bg-[#B9F36A] text-xs font-heading font-extrabold cursor-pointer transition-colors shadow-lg"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/share')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FFA8B8] text-[#0A0A10] text-xs font-heading font-extrabold cursor-pointer shadow-lg"
          >
            <span>Export Cards</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </footer>
    </main>
  );
}
