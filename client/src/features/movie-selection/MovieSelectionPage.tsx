import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  EyeOff,
  RotateCcw,
  Search,
  SkipForward,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AchievementToast } from '../../components/AchievementToast';
import { useLanguageMovies } from '../../hooks/useCatalogue';
import { resolveMovieWatchCounts, useWrappedStore } from '../../store/useWrappedStore';
import { trackEventOncePerJourney, updateJourneyStage } from '../../utils/analytics';
import type { AchievementTier, SortOption } from '../../types/movie';
import {
  getNewlyCrossedAchievement,
  playMilestoneChime,
  triggerMilestoneConfetti,
} from '../../utils/achievements';
import { getLanguageDisplay } from '../../utils/genres';
import { MovieGridCard } from './MovieGridCard';
import { MovieSearchModal } from './MovieSearchModal';
import { SeriesSelectionPanel } from './SeriesSelectionPanel';

const BATCH_SIZE = 12;

export function MovieSelectionPage() {
  const navigate = useNavigate();

  const selectedLanguages = useWrappedStore((s) => s.selectedLanguages);
  const sortBy = useWrappedStore((s) => s.sortBy);
  const currentLanguageIndex = useWrappedStore((s) => s.currentLanguageIndex);
  const currentBatchByLanguage = useWrappedStore((s) => s.currentBatchByLanguage);
  const movieStates = useWrappedStore((s) => s.movieStates);
  const movieWatchCounts = useWrappedStore((s) => s.movieWatchCounts);
  const movieWatchTypes = useWrappedStore((s) => s.movieWatchTypes);
  const selectedSeries = useWrappedStore((s) => s.selectedSeries) ?? {};
  const historyStack = useWrappedStore((s) => s.historyStack);
  const soundEnabled = useWrappedStore((s) => s.soundEnabled);

  const setSortBy = useWrappedStore((s) => s.setSortBy);
  const setCurrentLanguageIndex = useWrappedStore((s) => s.setCurrentLanguageIndex);
  const setBatchForLanguage = useWrappedStore((s) => s.setBatchForLanguage);
  const markLanguageCompleted = useWrappedStore((s) => s.markLanguageCompleted);
  const toggleWatchedInGrid = useWrappedStore((s) => s.toggleWatchedInGrid);
  const incrementWatchCount = useWrappedStore((s) => s.incrementWatchCount);
  const decrementWatchCount = useWrappedStore((s) => s.decrementWatchCount);
  const markBatchWatchedAll = useWrappedStore((s) => s.markBatchWatchedAll);
  const markBatchWatchedNone = useWrappedStore((s) => s.markBatchWatchedNone);
  const confirmBatchAndAdvance = useWrappedStore((s) => s.confirmBatchAndAdvance);
  const skipBatch = useWrappedStore((s) => s.skipBatch);
  const undoLast = useWrappedStore((s) => s.undoLast);
  const setSoundEnabled = useWrappedStore((s) => s.setSoundEnabled);

  const activeLanguages = selectedLanguages.length > 0 ? selectedLanguages : ['ta'];
  const safeLangIndex = Math.min(currentLanguageIndex, activeLanguages.length - 1);
  const currentLang = activeLanguages[safeLangIndex];
  const langMeta = getLanguageDisplay(currentLang);
  const nextLang =
    safeLangIndex + 1 < activeLanguages.length
      ? getLanguageDisplay(activeLanguages[safeLangIndex + 1])
      : null;

  const { data, isLoading, isError, refetch } = useLanguageMovies({
    language: currentLang,
    mode: 'full',
    sort: sortBy,
  });

  const [activeTab, setActiveTab] = useState<'movies' | 'series'>('movies');
  const [searchOpen, setSearchOpen] = useState(false);
  const [showLanguageWrap, setShowLanguageWrap] = useState(false);
  const [milestoneToast, setMilestoneToast] = useState<AchievementTier | null>(null);

  const movies = useMemo(() => data?.movies ?? [], [data?.movies]);
  const totalBatches = Math.max(1, Math.ceil(movies.length / BATCH_SIZE));
  const rawBatch = currentBatchByLanguage[currentLang] ?? 0;
  const isFinishedCurrentLang = showLanguageWrap || (movies.length > 0 && rawBatch >= totalBatches);
  const currentBatch = Math.min(rawBatch, totalBatches - 1);

  const batchMovies = useMemo(() => {
    const start = currentBatch * BATCH_SIZE;
    return movies.slice(start, start + BATCH_SIZE);
  }, [movies, currentBatch]);

  // Stats across unique watched movies, total Theatre visits & total OTT watches (incl. completed series seasons)
  const { seriesCount, seriesSeasonCount, seriesEpisodeCount } = useMemo(() => {
    let sCount = 0;
    let seasonsTotal = 0;
    let episodesTotal = 0;
    for (const entry of Object.values(selectedSeries)) {
      if (!entry?.series || !Array.isArray(entry.completedSeasonNumbers)) continue;
      const picked = new Set(entry.completedSeasonNumbers);
      const matched = (entry.series.seasons ?? []).filter((s) => picked.has(s.seasonNumber));
      if (matched.length === 0) continue;
      sCount += 1;
      seasonsTotal += matched.length;
      episodesTotal += matched.reduce((acc, s) => acc + (s.episodeCount || 0), 0);
    }
    return { seriesCount: sCount, seriesSeasonCount: seasonsTotal, seriesEpisodeCount: episodesTotal };
  }, [selectedSeries]);

  const { totalWatched, totalTheatreVisits, totalOttWatches } = useMemo(() => {
    let watched = 0;
    let theatreVisits = 0;
    let ottWatches = 0;
    for (const [idStr, st] of Object.entries(movieStates)) {
      if (st === 'watched') {
        watched++;
        const counts = resolveMovieWatchCounts(
          Number(idStr),
          movieStates,
          movieWatchCounts,
          movieWatchTypes
        );
        theatreVisits += counts.theatre;
        ottWatches += counts.ott;
      }
    }
    return {
      totalWatched: watched,
      totalTheatreVisits: theatreVisits,
      totalOttWatches: ottWatches + seriesSeasonCount,
    };
  }, [movieStates, movieWatchCounts, movieWatchTypes, seriesSeasonCount]);

  const langReviewedCount = useMemo(
    () => movies.filter((m) => movieStates[m.id] !== undefined).length,
    [movies, movieStates]
  );
  const langWatchedCount = useMemo(
    () => movies.filter((m) => movieStates[m.id] === 'watched').length,
    [movies, movieStates]
  );

  // Milestone celebration watcher
  const prevWatchedRef = useRef(totalWatched);
  useEffect(() => {
    const prev = prevWatchedRef.current;
    if (totalWatched > prev) {
      const crossed = getNewlyCrossedAchievement(prev, totalWatched);
      if (crossed) {
        setMilestoneToast(crossed);
        triggerMilestoneConfetti();
        playMilestoneChime(soundEnabled);
        const timer = window.setTimeout(() => setMilestoneToast(null), 4500);
        prevWatchedRef.current = totalWatched;
        return () => window.clearTimeout(timer);
      }
    }
    prevWatchedRef.current = totalWatched;
    return undefined;
  }, [totalWatched, soundEnabled]);

  const handleAdvanceNextBatch = () => {
    if (rawBatch + 1 >= totalBatches) {
      confirmBatchAndAdvance(batchMovies, currentLang, currentBatch);
      markLanguageCompleted(currentLang);
      setShowLanguageWrap(true);
    } else {
      confirmBatchAndAdvance(batchMovies, currentLang, currentBatch);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWatchedNoneBatch = () => {
    if (rawBatch + 1 >= totalBatches) {
      markBatchWatchedNone(batchMovies, currentLang, currentBatch);
      markLanguageCompleted(currentLang);
      setShowLanguageWrap(true);
    } else {
      markBatchWatchedNone(batchMovies, currentLang, currentBatch);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSkipBatch = () => {
    if (rawBatch + 1 >= totalBatches) {
      skipBatch(currentLang, currentBatch);
      markLanguageCompleted(currentLang);
      setShowLanguageWrap(true);
    } else {
      skipBatch(currentLang, currentBatch);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviousBatch = () => {
    if (showLanguageWrap) {
      setShowLanguageWrap(false);
      setBatchForLanguage(currentLang, Math.max(0, totalBatches - 1));
      return;
    }
    if (currentBatch > 0) {
      setBatchForLanguage(currentLang, currentBatch - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNextLanguage = () => {
    setShowLanguageWrap(false);
    if (safeLangIndex + 1 < activeLanguages.length) {
      setCurrentLanguageIndex(safeLangIndex + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (totalTheatreVisits > 0) {
        trackEventOncePerJourney('theatre_selection_completed', 'theatre_selection_completed', {
          theatreVisits: totalTheatreVisits,
        });
      }
      if (totalOttWatches > 0) {
        trackEventOncePerJourney('ott_selection_completed', 'ott_selection_completed', {
          ottWatches: totalOttWatches,
        });
      }
      if (totalTheatreVisits + totalOttWatches > totalWatched) {
        trackEventOncePerJourney('rewatch_selection_completed', 'rewatch_selection_completed');
      }
      updateJourneyStage('favourites', 'in_progress');
      navigate('/favourites');
    }
  };

  const progressPct =
    movies.length > 0 ? Math.min(100, Math.round((langReviewedCount / movies.length) * 100)) : 0;

  return (
    <div className="min-h-screen bg-[#0A0A10] text-[#F8F7F4] flex flex-col pb-32 relative overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-[-10%] w-[26rem] h-[26rem] rounded-full bg-[#7C5CFF]/14 blur-[120px]" />
        <div className="absolute bottom-16 right-[-8%] w-[22rem] h-[22rem] rounded-full bg-[#B9F36A]/10 blur-[110px]" />
      </div>
      <AchievementToast achievement={milestoneToast} onDismiss={() => setMilestoneToast(null)} />

      {/* Sticky Progress Header */}
      <header className="sticky top-0 z-30 ios-glass border-x-0 border-t-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => navigate('/languages')}
                aria-label="Back to language selection"
                className="p-2.5 rounded-full ios-glass-btn shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h1 className="font-heading font-bold text-sm sm:text-lg whitespace-nowrap">
                    {activeTab === 'series' ? 'Web Series' : `${langMeta.englishName} Cinema`}
                  </h1>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-heading font-bold uppercase text-[#0A0A10] shrink-0 whitespace-nowrap shadow-sm"
                    style={{ backgroundColor: activeTab === 'series' ? '#B9F36A' : langMeta.accentColor }}
                  >
                    {activeTab === 'series'
                      ? `${seriesSeasonCount} Season${seriesSeasonCount === 1 ? '' : 's'}`
                      : `${totalWatched} Watched`}
                  </span>
                  {(totalWatched > 0 || seriesSeasonCount > 0) && (
                    <span className="hidden md:inline-flex items-center gap-2 text-[11px] font-heading text-white/75">
                      <span className="text-[#F5C451]">🎟 {totalTheatreVisits} Theatre</span>
                      <span>•</span>
                      <span className="text-[#DDD6FE]">📺 {totalOttWatches} OTT</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-white/60">
                  {activeTab === 'series'
                    ? `${seriesCount} series • ${seriesEpisodeCount} episodes selected`
                    : `${langReviewedCount}/${movies.length} reviewed • ${langWatchedCount} in ${langMeta.englishName}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {activeTab === 'movies' && (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Search or add movies"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-[#B9F36A]" />
                  <span>Search</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                title={soundEnabled ? 'Sound effects on' : 'Sound effects muted (default)'}
                className="p-2.5 rounded-full ios-glass-btn text-white/75 hover:text-white cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#B9F36A]" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Movies / Series Tab Switcher */}
          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Select Movies or Series"
              className="inline-flex items-center rounded-full bg-white/[0.07] border border-white/15 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'movies'}
                onClick={() => setActiveTab('movies')}
                className={`px-4 py-1.5 rounded-full text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'movies'
                    ? 'bg-[#B9F36A] text-[#0A0A10] shadow-sm'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Movies{totalWatched > 0 ? ` (${totalWatched})` : ''}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'series'}
                onClick={() => setActiveTab('series')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-heading font-bold transition-all cursor-pointer ${
                  activeTab === 'series'
                    ? 'bg-[#7C5CFF] text-white shadow-sm'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Series{seriesCount > 0 ? ` (${seriesCount})` : ''}</span>
              </button>
            </div>
          </div>

          {activeTab === 'movies' && (
            <>
              {/* Language Pills + Default Tap Mode (Theatre vs OTT) + Sort */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {activeLanguages.map((code, idx) => {
                    const info = getLanguageDisplay(code);
                    const active = idx === safeLangIndex;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setShowLanguageWrap(false);
                          setCurrentLanguageIndex(idx);
                        }}
                        className={`px-3 py-1 rounded-full text-[11px] font-heading font-bold whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'text-[#0A0A10] shadow-sm'
                            : 'bg-white/[0.08] border border-white/12 text-white/75 hover:bg-white/16'
                        }`}
                        style={{ backgroundColor: active ? info.accentColor : undefined }}
                      >
                        {info.englishName}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <label className="flex items-center gap-1 text-[11px] text-white/60 shrink-0">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Sort movies"
                      className="bg-white/[0.08] backdrop-blur-md border border-white/15 rounded-full px-3 py-1 text-[11px] text-[#F8F7F4] outline-none cursor-pointer"
                    >
                      <option value="popularity" className="bg-[#14141E]">Popular</option>
                      <option value="release_date" className="bg-[#14141E]">Release Date</option>
                      <option value="title" className="bg-[#14141E]">A–Z</option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: langMeta.accentColor }}
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35 }}
                />
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        {activeTab === 'series' ? (
          <SeriesSelectionPanel />
        ) : (
        <>
        {isLoading && (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-[26px] ios-glass-card animate-pulse" />
            ))}
          </div>
        )}

        {isError && (
          <div className="max-w-md mx-auto my-12 rounded-[32px] ios-glass-card border-[#FF5E8E]/40 p-7 text-center space-y-3">
            <p className="font-heading font-bold text-lg">Unable to load movies</p>
            <p className="text-sm text-white/70">
              Please check your connection and try loading {langMeta.englishName} cinema again.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-6 py-2.5 rounded-full ios-glass-btn-accent font-heading font-bold text-sm cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !isError && isFinishedCurrentLang && (
          <motion.section
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-xl mx-auto my-10 rounded-[34px] ios-glass-card border-2 p-7 sm:p-10 text-center space-y-5 shadow-2xl"
            style={{ borderColor: langMeta.accentColor }}
          >
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-heading font-bold uppercase tracking-widest text-[#0A0A10]"
              style={{ backgroundColor: langMeta.accentColor }}
            >
              <span>Language Complete</span>
            </div>

            <h2 className="font-display text-4xl sm:text-5xl leading-tight">
              That&apos;s a wrap for {langMeta.englishName} cinema!
            </h2>

            <p className="text-base sm:text-lg text-white/80 font-heading">
              You watched{' '}
              <strong style={{ color: langMeta.accentColor }}>
                {langWatchedCount} {langMeta.englishName}
              </strong>{' '}
              {langWatchedCount === 1 ? 'movie' : 'movies'} in 2026.
              {nextLang ? ` Next up: ${nextLang.englishName} cinema.` : ''}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={handleNextLanguage}
                className="flex-1 py-3.5 px-6 rounded-full ios-glass-btn-accent font-heading font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>
                  {nextLang ? `Continue to ${nextLang.englishName}` : 'Choose Favourite Movie'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {nextLang && (
                <button
                  type="button"
                  onClick={() => navigate('/favourites')}
                  className="py-3.5 px-5 rounded-full ios-glass-btn text-sm font-heading font-semibold cursor-pointer"
                >
                  Skip Remaining &amp; Finish
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-heading font-semibold text-[#C4B5FD] hover:text-[#B9F36A] underline cursor-pointer pt-1"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Watched a 2026 movie not listed here? Search &amp; Add from TMDB</span>
            </button>
          </motion.section>
        )}

        {!isLoading && !isError && !isFinishedCurrentLang && (
          <>
            {/* Batch Header & Quick Batch Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <p className="text-xs sm:text-sm text-white/75 font-heading">
                Ultimate Catalogue • Batch <strong className="text-[#F8F7F4]">{currentBatch + 1}</strong> of{' '}
                {totalBatches} • Use <span className="text-[#F5C451]">🎟</span> &amp;{' '}
                <span className="text-[#C4B5FD]">📺</span> steppers for multiple watches
              </p>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => markBatchWatchedAll(batchMovies)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full ios-glass-btn hover:bg-[#B9F36A] hover:text-[#0A0A10] text-xs font-heading font-semibold transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Watched All</span>
                </button>
                <button
                  type="button"
                  onClick={handleWatchedNoneBatch}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full ios-glass-btn hover:bg-[#FF5E8E] hover:text-white text-xs font-heading font-semibold transition-colors cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Watched None</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipBatch}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full ios-glass-btn text-xs font-heading font-semibold text-white/80 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Skip Batch</span>
                </button>
              </div>
            </div>

            {/* 3-col mobile / 4-col tablet / 6-col desktop poster grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-4">
              {batchMovies.map((movie) => (
                <MovieGridCard
                  key={movie.id}
                  movie={movie}
                  state={movieStates[movie.id] ?? 'unreviewed'}
                  counts={resolveMovieWatchCounts(
                    movie.id,
                    movieStates,
                    movieWatchCounts,
                    movieWatchTypes
                  )}
                  onToggle={(m) => toggleWatchedInGrid(m)}
                  onIncrement={incrementWatchCount}
                  onDecrement={decrementWatchCount}
                />
              ))}
            </div>
          </>
        )}
        </>
        )}
      </main>

      {/* Sticky One-Hand Bottom Navigation */}
      {activeTab === 'series' ? (
        <nav
          aria-label="Series navigation"
          className="fixed bottom-0 inset-x-0 z-30 ios-glass border-x-0 border-b-0 rounded-t-[28px] px-3 sm:px-6 py-3 pb-[calc(0.75rem+var(--safe-bottom))]"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('movies')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full ios-glass-btn text-xs font-heading font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Movies</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/favourites')}
              className="px-5 py-3 rounded-full ios-glass-btn-accent font-heading font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Continue to Favourites</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </nav>
      ) : !isFinishedCurrentLang && (
        <nav
          aria-label="Batch navigation"
          className="fixed bottom-0 inset-x-0 z-30 ios-glass border-x-0 border-b-0 rounded-t-[28px] px-3 sm:px-6 py-3 pb-[calc(0.75rem+var(--safe-bottom))]"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePreviousBatch}
                disabled={currentBatch === 0}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-full ios-glass-btn disabled:opacity-35 text-xs font-heading font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Previous</span>
              </button>

              <button
                type="button"
                onClick={() => undoLast()}
                disabled={historyStack.length === 0}
                aria-label="Undo last action"
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-full ios-glass-btn disabled:opacity-35 text-xs font-heading font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdvanceNextBatch}
              className="flex-1 max-w-xs py-3 px-5 rounded-full ios-glass-btn-accent font-heading font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>
                {rawBatch + 1 >= totalBatches ? 'Confirm & Wrap Language' : 'Next Movies'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/favourites')}
              className="px-4 py-2.5 rounded-full bg-[#7C5CFF]/85 hover:bg-[#7C5CFF] border border-white/25 backdrop-blur-md text-white font-heading font-bold text-xs sm:text-sm cursor-pointer shrink-0 shadow-lg"
            >
              Finish
            </button>
          </div>
        </nav>
      )}

      <MovieSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
