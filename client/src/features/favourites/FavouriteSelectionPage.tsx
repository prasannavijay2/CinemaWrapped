import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Heart, Plus, Search, Ticket, Tv } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MoviePoster } from '../../components/MoviePoster';
import { resolveMovieWatchCounts, useWrappedStore } from '../../store/useWrappedStore';
import { trackEventOncePerJourney, updateJourneyStage } from '../../utils/analytics';
import type { Movie } from '../../types/movie';
import { getLanguageDisplay } from '../../utils/genres';
import { MovieSearchModal } from '../movie-selection/MovieSearchModal';
import { SeriesSearchModal } from '../movie-selection/SeriesSearchModal';

type FavTab = 'top5' | 'theatre' | 'ott';

export function FavouriteSelectionPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const movieStates = useWrappedStore((s) => s.movieStates);
  const movieWatchCounts = useWrappedStore((s) => s.movieWatchCounts);
  const movieWatchTypes = useWrappedStore((s) => s.movieWatchTypes);
  const movieSnapshots = useWrappedStore((s) => s.movieSnapshots);
  const favouriteTheatreMovieId = useWrappedStore((s) => s.favouriteTheatreMovieId);
  const favouriteOttMovieId = useWrappedStore((s) => s.favouriteOttMovieId);
  const topFiveIds = useWrappedStore((s) => s.topFiveIds);

  const setFavouriteTheatreMovieId = useWrappedStore((s) => s.setFavouriteTheatreMovieId);
  const setFavouriteOttMovieId = useWrappedStore((s) => s.setFavouriteOttMovieId);
  const toggleTopFiveId = useWrappedStore((s) => s.toggleTopFiveId);

  const [filterQuery, setFilterQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FavTab>('top5');
  const [searchOpen, setSearchOpen] = useState(false);
  const [seriesSearchOpen, setSeriesSearchOpen] = useState(false);

  const watchedMovies = useMemo(() => {
    const list: Movie[] = [];
    for (const [idStr, state] of Object.entries(movieStates)) {
      if (state === 'watched') {
        const snap = movieSnapshots[Number(idStr)];
        if (snap) list.push(snap);
      }
    }
    return list.sort((a, b) => b.popularity - a.popularity);
  }, [movieStates, movieSnapshots]);

  const theatreMovies = useMemo(
    () =>
      watchedMovies.filter(
        (m) =>
          resolveMovieWatchCounts(m.id, movieStates, movieWatchCounts, movieWatchTypes).theatre > 0
      ),
    [watchedMovies, movieStates, movieWatchCounts, movieWatchTypes]
  );

  const ottMovies = useMemo(
    () =>
      watchedMovies.filter(
        (m) =>
          resolveMovieWatchCounts(m.id, movieStates, movieWatchCounts, movieWatchTypes).ott > 0
      ),
    [watchedMovies, movieStates, movieWatchCounts, movieWatchTypes]
  );

  const visibleList = useMemo(() => {
    const source =
      activeTab === 'theatre'
        ? theatreMovies
        : activeTab === 'ott'
          ? ottMovies
          : watchedMovies;
    const q = filterQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.originalTitle.toLowerCase().includes(q)
    );
  }, [activeTab, watchedMovies, theatreMovies, ottMovies, filterQuery]);

  if (watchedMovies.length === 0) {
    return (
      <main className="min-h-screen bg-[#08080D] text-[#F8F7F2] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#14141E] border border-white/15 p-8 text-center space-y-5">
          <p className="text-xs font-heading font-bold uppercase tracking-[0.2em] text-[#FFC857]">
            Zero Watched Movies Yet
          </p>
          <h1 className="font-display text-4xl uppercase">A blank slate for 2026!</h1>
          <p className="text-sm text-white/75 leading-relaxed">
            You haven&apos;t marked any movies as watched yet. You can go back to pick movies or
            still view your playful 17-slide 2026 Cinema Wrapped.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/select')}
              className="flex-1 py-3.5 px-5 rounded-full border border-white/20 hover:bg-white/10 font-heading font-bold text-sm cursor-pointer"
            >
              Pick Movies
            </button>
            <button
              type="button"
              onClick={() => setSeriesSearchOpen(true)}
              className="flex-1 py-3.5 px-5 rounded-full bg-[#7C5CFF]/85 hover:bg-[#7C5CFF] text-white font-heading font-bold text-sm cursor-pointer"
            >
              Add Missing Series of 2026
            </button>
            <button
              type="button"
              onClick={() => navigate('/wrapped')}
              className="flex-1 py-3.5 px-5 rounded-full bg-[#D4FF3F] text-[#08080D] font-heading font-extrabold text-sm cursor-pointer"
            >
              View Report Anyway
            </button>
          </div>
        </div>
        <SeriesSearchModal open={seriesSearchOpen} onClose={() => setSeriesSearchOpen(false)} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0A0A10] text-[#F8F7F4] flex flex-col pb-28 relative overflow-x-clip">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#FF5E8E]/16 blur-[120px]" />
        <div className="absolute bottom-12 -left-24 w-96 h-96 rounded-full bg-[#7C5CFF]/16 blur-[120px]" />
      </div>

      <header className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/select')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-semibold uppercase tracking-wider cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Movies</span>
        </button>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-bold text-[#F8F7F4] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#B9F36A]" />
            <span>Add Missing 2026 Movie</span>
          </button>

          <button
            type="button"
            onClick={() => setSeriesSearchOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full ios-glass-btn text-xs font-heading font-bold text-[#DDD6FE] cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5 text-[#C4B5FD]" />
            <span>Add Missing Series of 2026</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/wrapped')}
            className="text-xs font-heading font-semibold text-white/70 hover:text-white underline cursor-pointer"
          >
            Skip &amp; Reveal Wrapped
          </button>
        </div>
      </header>

      <section className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 flex-1">
        <p className="text-xs font-heading font-bold uppercase tracking-[0.2em] text-[#FF5E8E] mb-2">
          Pick Your Standouts for Slides 13, 14 &amp; 15
        </p>
        <h1 className="font-display text-4xl sm:text-6xl leading-[0.95]">
          Crown your <span className="text-[#F5C451]">2026 favourites</span>
        </h1>

        {/* Mode Tabs */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('top5')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                activeTab === 'top5'
                  ? 'bg-[#FF5E8E] text-white shadow-lg shadow-[#FF5E8E]/25'
                  : 'ios-glass-btn text-white/80'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Unforgettable Top 5 ({topFiveIds.length}/5)</span>
            </button>

            {theatreMovies.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('theatre')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                  activeTab === 'theatre'
                    ? 'bg-[#F5C451] text-[#0A0A10] shadow-lg shadow-[#F5C451]/25'
                    : 'ios-glass-btn text-white/80'
                }`}
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Theatre of the Year {favouriteTheatreMovieId ? '✓' : ''}</span>
              </button>
            )}

            {ottMovies.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('ott')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                  activeTab === 'ott'
                    ? 'bg-[#7C5CFF] text-white shadow-lg shadow-[#7C5CFF]/25'
                    : 'ios-glass-btn text-white/80'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>OTT of the Year {favouriteOttMovieId ? '✓' : ''}</span>
              </button>
            )}
          </div>

          {watchedMovies.length > 8 && (
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter watched movies..."
                className="w-full pl-9 pr-3.5 py-2 rounded-full bg-white/[0.07] backdrop-blur-md border border-white/15 text-xs text-white outline-none focus:border-[#F5C451]"
              />
            </div>
          )}
        </div>

        {/* Watched Poster Picker */}
        <div className="mt-6 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3 sm:gap-4">
          {visibleList.map((movie) => {
            const topIndex = topFiveIds.indexOf(movie.id);
            const isFavTheatre = favouriteTheatreMovieId === movie.id;
            const isFavOtt = favouriteOttMovieId === movie.id;
            const isHighlighted =
              (activeTab === 'top5' && topIndex >= 0) ||
              (activeTab === 'theatre' && isFavTheatre) ||
              (activeTab === 'ott' && isFavOtt);

            const handlePick = () => {
              if (activeTab === 'top5') {
                toggleTopFiveId(movie.id);
              } else if (activeTab === 'theatre') {
                setFavouriteTheatreMovieId(isFavTheatre ? null : movie.id);
              } else {
                setFavouriteOttMovieId(isFavOtt ? null : movie.id);
              }
            };

            const lang = getLanguageDisplay(movie.originalLanguage);

            return (
              <motion.button
                key={movie.id}
                type="button"
                onClick={handlePick}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                animate={
                  prefersReducedMotion ? undefined : { scale: isHighlighted ? 1.03 : 1 }
                }
                className={`relative rounded-[26px] overflow-hidden ios-glass-card text-left transition-all cursor-pointer flex flex-col ${
                  isHighlighted
                    ? '!border-[#F5C451] shadow-[0_0_28px_rgba(245,196,81,0.3)]'
                    : 'hover:border-white/30'
                }`}
              >
                <div className="relative aspect-[2/3] w-full overflow-hidden rounded-t-[24px]">
                  <MoviePoster movie={movie} size="w342" variant="card-art" />
                  {topIndex >= 0 && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#FF5E8E] text-white text-[10px] font-heading font-extrabold shadow">
                      #{topIndex + 1}
                    </span>
                  )}
                  {isFavTheatre && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#F5C451] text-[#0A0A10] text-[10px] font-heading font-extrabold shadow">
                      THEATRE ★
                    </span>
                  )}
                  {isFavOtt && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-[#7C5CFF] text-white text-[10px] font-heading font-extrabold shadow">
                      OTT ★
                    </span>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="font-heading font-bold text-xs sm:text-sm line-clamp-2 leading-tight">
                    {movie.title}
                  </p>
                  <p className="text-[10px] text-white/55 mt-0.5">{lang.englishName}</p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="fixed bottom-0 inset-x-0 z-30 ios-glass border-x-0 border-b-0 rounded-t-[28px] px-4 sm:px-5 py-3.5 pb-[calc(0.85rem+var(--safe-bottom))]">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-white/75 line-clamp-1">
            {topFiveIds.length > 0
              ? `Top 5: ${topFiveIds.length}/5 selected`
              : `${watchedMovies.length} watched`}
            {favouriteTheatreMovieId ? ' • Theatre ★ picked' : ''}
            {favouriteOttMovieId ? ' • OTT ★ picked' : ''}
          </p>
          <button
            type="button"
            onClick={() => {
              if (favouriteTheatreMovieId) {
                trackEventOncePerJourney('favourite_theatre_selected', 'favourite_theatre_selected');
              }
              if (favouriteOttMovieId) {
                trackEventOncePerJourney('favourite_ott_selected', 'favourite_ott_selected');
              }
              if (topFiveIds.length > 0) {
                trackEventOncePerJourney('top_five_completed', 'top_five_completed', {
                  count: topFiveIds.length,
                });
              }
              updateJourneyStage('wrapped', 'in_progress');
              navigate('/wrapped');
            }}
            className="inline-flex items-center gap-2 px-5 sm:px-7 py-3 sm:py-3.5 rounded-full ios-glass-btn-accent font-heading font-extrabold text-xs sm:text-base whitespace-nowrap cursor-pointer shrink-0"
          >
            <span>Reveal My 17 Slides</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <MovieSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <SeriesSearchModal open={seriesSearchOpen} onClose={() => setSeriesSearchOpen(false)} />
    </main>
  );
}
