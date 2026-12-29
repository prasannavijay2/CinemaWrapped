import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Play, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AboutModal, BrandMark } from '../../components/BrandMark';
import { ConfirmResetModal } from '../../components/ConfirmResetModal';
import { MoviePoster } from '../../components/MoviePoster';
import { useCatalogueStats } from '../../hooks/useCatalogue';
import { useWrappedStore } from '../../store/useWrappedStore';
import {
  ensureAnalyticsSession,
  startNewJourneyId,
  trackEvent,
  trackEventOncePerJourney,
  updateJourneyStage,
} from '../../utils/analytics';

export function LandingPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { data: stats, isLoading, isError, refetch } = useCatalogueStats();

  const hasStartedJourney = useWrappedStore((s) => s.hasStartedJourney);
  const movieStates = useWrappedStore((s) => s.movieStates);
  const syncCatalogueVersion = useWrappedStore((s) => s.syncCatalogueVersion);
  const startJourney = useWrappedStore((s) => s.startJourney);
  const resetJourney = useWrappedStore((s) => s.resetJourney);

  const [aboutOpen, setAboutOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    ensureAnalyticsSession();
    trackEvent('page_view', { page: '/' }, false);
  }, []);

  useEffect(() => {
    if (stats?.version) {
      syncCatalogueVersion(stats.version);
    }
  }, [stats?.version, syncCatalogueVersion]);

  const savedDecisionCount = Object.keys(movieStates).length;
  const savedWatchedCount = Object.values(movieStates).filter((v) => v === 'watched').length;
  const hasResumableProgress = hasStartedJourney || savedDecisionCount > 0;

  const posters = stats?.samplePosters ?? [];
  const col1 = posters.filter((_, idx) => idx % 3 === 0);
  const col2 = posters.filter((_, idx) => idx % 3 === 1);
  const col3 = posters.filter((_, idx) => idx % 3 === 2);

  const handlePrimaryStart = () => {
    startJourney();
    trackEventOncePerJourney('journey_started', 'journey_started', { entry: 'landing' });
    updateJourneyStage('intro', 'in_progress');
    navigate('/intro');
  };

  const handleContinue = () => {
    if (savedDecisionCount > 0) {
      navigate('/select');
    } else {
      navigate('/languages');
    }
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0A0A10] text-[#F8F7F4] flex flex-col justify-between">
      {/* Moving multi-column poster collage backdrop */}
      {posters.length > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 grid grid-cols-3 gap-3 sm:gap-5 px-2 sm:px-6 opacity-35 scale-105 pointer-events-none select-none overflow-hidden"
        >
          {[col1, col2, col3].map((col, colIdx) => {
            const duplicated = [...col, ...col];
            return (
              <div
                key={colIdx}
                className={`flex flex-col gap-3 sm:gap-5 ${
                  colIdx === 1 ? 'animate-poster-down' : 'animate-poster-up'
                }`}
              >
                {duplicated.map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="aspect-[2/3] w-full rounded-[24px] overflow-hidden shadow-2xl border border-white/15"
                  >
                    <MoviePoster
                      movie={{
                        id: item.id,
                        title: item.title,
                        originalLanguage: item.originalLanguage,
                        posterPath: item.posterPath,
                        isFixture: item.isFixture,
                      }}
                      size="w185"
                      variant="mini"
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Refined iOS aurora lights & film grain */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0A0A10]/90 via-[#0A0A10]/70 to-[#0A0A10]"
      />
      <div
        aria-hidden="true"
        className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#7C5CFF]/30 blur-[130px] pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 right-0 w-[30rem] h-[30rem] rounded-full bg-[#FF5E8E]/22 blur-[140px] pointer-events-none"
      />
      <div aria-hidden="true" className="absolute inset-0 film-grain" />

      {/* Top iOS Frosted Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 sm:pt-7 flex items-center justify-between gap-3">
        <div className="px-3.5 py-2 rounded-full ios-glass">
          <BrandMark />
        </div>
        <div className="flex items-center gap-2">
          {stats?.isFixtureData && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full ios-glass text-[#FF8A5B] text-[11px] font-heading font-semibold uppercase tracking-wider">
              Dev Fixture Mode
            </span>
          )}
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full ios-glass-btn text-xs font-heading font-semibold cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-[#B9F36A]" />
            <span>About</span>
          </button>
        </div>
      </header>

      {/* Main Hero */}
      <section className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12 flex flex-col items-start">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full ios-glass text-[#B9F36A] text-[11px] sm:text-xs font-heading font-bold tracking-[0.2em] uppercase mb-5"
        >
          <span>Deep Breathe Cinema Presents</span>
        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="space-y-1 sm:space-y-2 mb-3"
        >
          <p className="font-heading text-base sm:text-xl md:text-2xl font-bold tracking-[0.12em] uppercase text-[#F8F7F4]/80">
            Wake Up Film Nation
          </p>
        </motion.div>

        <motion.h1
          initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20, delay: 0.14 }}
          className="font-display font-extrabold text-[3.25rem] leading-[0.94] sm:text-7xl md:text-[6.25rem] lg:text-[7.25rem] text-[#F8F7F4] uppercase"
        >
          CINEMA{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#B9F36A] via-[#F5C451] to-[#FF5E8E]">
            WRAPPED &apos;26
          </span>
        </motion.h1>

        {/* Dynamic Catalogue Stats — 3 Separate iOS Glass Cards */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24 }}
          className="mt-7 sm:mt-9 grid grid-cols-3 gap-2.5 sm:gap-4 w-full max-w-lg"
        >
          <div className="rounded-[26px] ios-glass-card px-3 sm:px-6 py-4 text-center">
            <span className="block font-display font-extrabold text-3xl sm:text-4xl text-[#B9F36A]">
              {isLoading ? '—' : stats?.totalMovies ?? 0}
            </span>
            <span className="block mt-1 text-[10px] sm:text-[11px] font-heading uppercase tracking-widest text-white/70">
              2026 Movies
            </span>
          </div>
          <div className="rounded-[26px] ios-glass-card px-3 sm:px-6 py-4 text-center">
            <span className="block font-display font-extrabold text-3xl sm:text-4xl text-[#FF5E8E]">
              {isLoading ? '—' : stats?.languageCount ?? 0}
            </span>
            <span className="block mt-1 text-[10px] sm:text-[11px] font-heading uppercase tracking-widest text-white/70">
              Languages
            </span>
          </div>
          <div className="rounded-[26px] ios-glass-card px-3 sm:px-6 py-4 text-center">
            <span className="block font-display font-extrabold text-3xl sm:text-4xl text-[#F5C451]">
              2026
            </span>
            <span className="block mt-1 text-[10px] sm:text-[11px] font-heading uppercase tracking-widest text-white/70">
              Year in Film
            </span>
          </div>
        </motion.div>

        {isError && (
          <div className="mt-6 rounded-[24px] ios-glass border-[#FF5E8E]/40 px-4 py-3 text-xs sm:text-sm text-white flex items-center gap-3">
            <span>Unable to reach the cinema catalogue right now.</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="underline font-bold text-[#B9F36A]"
            >
              Retry
            </button>
          </div>
        )}

        {/* iOS Translucent Glass CTAs */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.32 }}
          className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto"
        >
          <motion.button
            type="button"
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            onClick={handlePrimaryStart}
            className="group inline-flex items-center justify-center gap-3 px-8 py-4 rounded-full ios-glass-btn-accent font-heading font-extrabold text-base sm:text-lg cursor-pointer"
          >
            <span>Reveal My Cinema Journey</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </motion.button>

          {hasResumableProgress && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleContinue}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full ios-glass-btn text-[#F8F7F4] font-heading font-bold text-sm sm:text-base cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#B9F36A] fill-current" />
                <span>
                  Continue My Journey
                  {savedWatchedCount > 0 ? ` (${savedWatchedCount} watched)` : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                aria-label="Reset saved journey"
                title="Reset saved journey"
                className="px-5 py-4 rounded-full ios-glass-btn text-xs sm:text-sm font-heading font-bold uppercase tracking-wider text-white/85 hover:text-white cursor-pointer shrink-0"
              >
                RESET
              </button>
            </div>
          )}
        </motion.div>

        <p className="mt-4 text-xs sm:text-sm text-white/65 tracking-wide">
          No login. Just movies, memories and you.
        </p>
      </section>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-5 pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/50">
        <span>Presented by Deep Breathe Cinema</span>
        <span>
          Movie data powered by TMDB
          {stats?.isFixtureData ? ' • Development Fixture Mode' : ''}
        </span>
      </footer>

      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        isFixtureData={stats?.isFixtureData}
        catalogueVersion={stats?.version}
      />
      <ConfirmResetModal
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          trackEvent('journey_restarted', { source: 'landing' });
          updateJourneyStage('landing', 'restarted');
          startNewJourneyId();
          resetJourney();
          setResetOpen(false);
        }}
      />
    </main>
  );
}
