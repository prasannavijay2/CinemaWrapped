import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Globe2, Loader2, Minus, Plus, Search, Ticket, Tv, X } from 'lucide-react';
import { MoviePoster } from '../../components/MoviePoster';
import {
  addMovieFromTmdb,
  searchCatalogueMovies,
  searchExternalTmdbMovies,
} from '../../services/api';
import { resolveMovieWatchCounts, useWrappedStore } from '../../store/useWrappedStore';
import type { Movie, WatchMedium } from '../../types/movie';
import { getLanguageDisplay } from '../../utils/genres';

interface MovieSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function MovieSearchModal({ open, onClose }: MovieSearchModalProps) {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [localResults, setLocalResults] = useState<Movie[]>([]);
  const [tmdbResults, setTmdbResults] = useState<Movie[]>([]);
  const [tmdbAvailable, setTmdbAvailable] = useState(true);
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [loadingTmdb, setLoadingTmdb] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const movieStates = useWrappedStore((s) => s.movieStates);
  const movieWatchCounts = useWrappedStore((s) => s.movieWatchCounts);
  const movieWatchTypes = useWrappedStore((s) => s.movieWatchTypes);
  const incrementWatchCount = useWrappedStore((s) => s.incrementWatchCount);
  const decrementWatchCount = useWrappedStore((s) => s.decrementWatchCount);
  const addAndMarkMovieWatched = useWrappedStore((s) => s.addAndMarkMovieWatched);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setLocalResults([]);
      setTmdbResults([]);
      setError(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoadingLocal(true);
      setError(null);
      try {
        const list = await searchCatalogueMovies(trimmed);
        setLocalResults(list);
      } catch {
        setError('Unable to search catalogue right now.');
      } finally {
        setLoadingLocal(false);
      }

      if (trimmed.length >= 2) {
        setLoadingTmdb(true);
        try {
          const ext = await searchExternalTmdbMovies(trimmed);
          setTmdbResults(ext.movies);
          setTmdbAvailable(ext.tmdbAvailable);
        } catch {
          setTmdbResults([]);
        } finally {
          setLoadingTmdb(false);
        }
      } else {
        setTmdbResults([]);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query, open]);

  const handleAddExternal = async (candidate: Movie, medium: WatchMedium) => {
    setAddingId(candidate.id);
    setError(null);
    setAddedFeedback(null);
    try {
      const fullMovie = await addMovieFromTmdb(candidate.id);
      addAndMarkMovieWatched(fullMovie, medium);
      setTmdbResults((prev) => prev.filter((m) => m.id !== candidate.id));
      setLocalResults((prev) =>
        prev.some((m) => m.id === fullMovie.id) ? prev : [fullMovie, ...prev]
      );
      setAddedFeedback(
        `Added "${fullMovie.title}" from TMDB (+1 ${medium === 'theatre' ? 'Theatre' : 'OTT'})!`
      );
      void queryClient.invalidateQueries({ queryKey: ['catalogue-stats'] });
      void queryClient.invalidateQueries({ queryKey: ['languages'] });
      void queryClient.invalidateQueries({ queryKey: ['movies'] });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not import that movie from TMDB.'
      );
    } finally {
      setAddingId(null);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xl flex items-start justify-center p-4 sm:pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Search and add 2026 movies"
    >
      <div className="w-full max-w-2xl rounded-[34px] ios-glass overflow-hidden shadow-2xl flex flex-col max-h-[86vh]">
        <div className="p-4 sm:p-5 border-b border-white/12 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#B9F36A] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 2026 catalogue or any classic / re-released film across all years..."
            autoFocus
            className="flex-1 bg-transparent text-sm sm:text-base text-[#F8F7F4] placeholder:text-white/45 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-2 rounded-full ios-glass-btn cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {addedFeedback && (
            <div
              role="status"
              className="rounded-[20px] bg-[#B9F36A]/15 border border-[#B9F36A]/45 px-4 py-2.5 text-xs sm:text-sm text-[#B9F36A] font-medium"
            >
              {addedFeedback}
            </div>
          )}

          {error && <p className="text-sm text-[#FF5E8E] text-center py-2">{error}</p>}

          {!query.trim() && (
            <div className="text-center py-8 space-y-2">
              <p className="text-sm text-white/75">
                Search the 2026 catalogue or <strong className="text-[#F8F7F4]">any movie released over the years</strong>{' '}
                (including 2026 theatre re-releases!). Set exact{' '}
                <span className="text-[#F5C451]">Theatre</span> and{' '}
                <span className="text-[#DDD6FE]">OTT</span> watch counts.
              </p>
              <p className="text-xs text-white/50">
                Type at least 2 characters to search all TMDB releases across every year.
              </p>
            </div>
          )}

          {loadingLocal && (
            <p className="text-sm text-[#B9F36A] text-center py-4 animate-pulse">
              Searching 2026 catalogue...
            </p>
          )}

          {/* Local Catalogue Matches */}
          {localResults.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-heading font-bold uppercase tracking-widest text-white/55">
                In 2026 Catalogue ({localResults.length})
              </p>
              {localResults.map((movie) => {
                const counts = resolveMovieWatchCounts(
                  movie.id,
                  movieStates,
                  movieWatchCounts,
                  movieWatchTypes
                );
                const isWatched = movieStates[movie.id] === 'watched' && counts.theatre + counts.ott > 0;
                const lang = getLanguageDisplay(movie.originalLanguage);
                return (
                  <div
                    key={movie.id}
                    className={`rounded-[22px] p-3 flex flex-wrap sm:flex-nowrap items-center gap-3 ios-glass-card transition-colors ${
                      isWatched
                        ? '!border-[#B9F36A]/65 bg-[#B9F36A]/10'
                        : ''
                    }`}
                  >
                    <div className="w-12 h-16 rounded-[12px] overflow-hidden shrink-0">
                      <MoviePoster movie={movie} size="w185" variant="mini" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading font-bold text-sm sm:text-base text-[#F8F7F4] truncate">
                        {movie.title}
                      </p>
                      <p className="text-xs text-white/60 truncate">
                        {lang.englishName} • {movie.releaseDate}
                        {movie.director ? ` • ${movie.director}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-auto">
                      {/* Theatre Stepper */}
                      <div
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 backdrop-blur-md ${
                          counts.theatre > 0
                            ? 'bg-[#F5C451]/20 border-[#F5C451]/65 text-[#F5C451]'
                            : 'bg-white/[0.08] border-white/15 text-white/75'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => decrementWatchCount(movie, 'theatre')}
                          disabled={counts.theatre === 0}
                          aria-label={`Decrease theatre watches for ${movie.title}`}
                          className="p-0.5 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="inline-flex items-center gap-1 text-xs font-heading font-bold tabular-nums px-1">
                          <Ticket className="w-3 h-3" />
                          {counts.theatre}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementWatchCount(movie, 'theatre')}
                          aria-label={`Increase theatre watches for ${movie.title}`}
                          className="p-0.5 rounded-full hover:bg-white/15 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* OTT Stepper */}
                      <div
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 backdrop-blur-md ${
                          counts.ott > 0
                            ? 'bg-[#7C5CFF]/25 border-[#7C5CFF]/70 text-[#DDD6FE]'
                            : 'bg-white/[0.08] border-white/15 text-white/75'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => decrementWatchCount(movie, 'ott')}
                          disabled={counts.ott === 0}
                          aria-label={`Decrease OTT watches for ${movie.title}`}
                          className="p-0.5 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="inline-flex items-center gap-1 text-xs font-heading font-bold tabular-nums px-1">
                          <Tv className="w-3 h-3" />
                          {counts.ott}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementWatchCount(movie, 'ott')}
                          aria-label={`Increase OTT watches for ${movie.title}`}
                          className="p-0.5 rounded-full hover:bg-white/15 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* External 2026 TMDB Search Matches */}
          {query.trim().length >= 2 && (
            <div className="space-y-2.5 pt-2 border-t border-white/12">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-heading font-bold uppercase tracking-widest text-[#C4B5FD]">
                  <Globe2 className="w-3.5 h-3.5" />
                  <span>TMDB All Years (2026 &amp; Re-releases)</span>
                </p>
                {loadingTmdb && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-white/60">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Searching TMDB...
                  </span>
                )}
              </div>

              {!tmdbAvailable && (
                <p className="text-xs text-white/55 py-2">
                  Live TMDB search requires a configured TMDB API key on the server.
                </p>
              )}

              {tmdbAvailable && !loadingTmdb && tmdbResults.length === 0 && (
                <p className="text-xs text-white/55 py-2">
                  {localResults.length > 0
                    ? 'No additional TMDB releases found outside the catalogue.'
                    : `No eligible TMDB movies matched "${query.trim()}".`}
                </p>
              )}

              {tmdbResults.map((movie) => {
                const lang = getLanguageDisplay(movie.originalLanguage);
                const isAdding = addingId === movie.id;
                const releaseYear = movie.releaseDate?.slice(0, 4);
                const isReRelease = releaseYear && releaseYear !== '2026';
                return (
                  <div
                    key={movie.id}
                    className="rounded-[22px] p-3 flex flex-wrap sm:flex-nowrap items-center gap-3 ios-glass-card !border-[#7C5CFF]/40 bg-[#7C5CFF]/10"
                  >
                    <div className="w-12 h-16 rounded-[12px] overflow-hidden shrink-0">
                      <MoviePoster movie={movie} size="w185" variant="mini" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading font-bold text-sm sm:text-base text-[#F8F7F4] truncate">
                        {movie.title}
                      </p>
                      <p className="text-xs text-white/65 truncate">
                        {lang.englishName} • {movie.releaseDate} •{' '}
                        {isReRelease ? `Classic / Re-release (${releaseYear})` : 'TMDB 2026'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAddExternal(movie, 'theatre')}
                        disabled={isAdding}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F5C451]/90 hover:bg-[#F5C451] text-[#0A0A10] text-xs font-heading font-bold disabled:opacity-50 cursor-pointer shadow-sm"
                      >
                        {isAdding ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <Ticket className="w-3 h-3" />
                        <span>Theatre</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddExternal(movie, 'ott')}
                        disabled={isAdding}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#7C5CFF]/85 hover:bg-[#7C5CFF] border border-white/20 text-white text-xs font-heading font-bold disabled:opacity-50 cursor-pointer shadow-sm"
                      >
                        {isAdding ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <Tv className="w-3 h-3" />
                        <span>OTT</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
