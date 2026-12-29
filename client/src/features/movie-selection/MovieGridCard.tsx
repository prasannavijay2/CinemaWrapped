import { motion, useReducedMotion } from 'framer-motion';
import { Check, EyeOff, Minus, Plus, Ticket, Tv } from 'lucide-react';
import { MoviePoster } from '../../components/MoviePoster';
import type {
  Movie,
  MovieSelectionState,
  MovieWatchCounts,
  WatchMedium,
} from '../../types/movie';
import { getLanguageDisplay } from '../../utils/genres';

interface MovieGridCardProps {
  movie: Movie;
  state: MovieSelectionState;
  counts: MovieWatchCounts;
  onToggle: (movie: Movie) => void;
  onIncrement: (movie: Movie, medium: WatchMedium) => void;
  onDecrement: (movie: Movie, medium: WatchMedium) => void;
}

export function MovieGridCard({
  movie,
  state,
  counts,
  onToggle,
  onIncrement,
  onDecrement,
}: MovieGridCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const isWatched = state === 'watched' && counts.theatre + counts.ott > 0;
  const isUnwatched = state === 'unwatched';
  const lang = getLanguageDisplay(movie.originalLanguage);
  const monthLabel = new Date(`${movie.releaseDate}T00:00:00`).toLocaleString('en-US', {
    month: 'short',
  });

  const isBoth = counts.theatre > 0 && counts.ott > 0;
  const activeBorderColor = isWatched
    ? isBoth
      ? 'rgba(185, 243, 106, 0.72)'
      : counts.theatre > 0
        ? 'rgba(245, 196, 81, 0.72)'
        : 'rgba(124, 92, 255, 0.78)'
    : undefined;

  const badgeLabel = isBoth
    ? `🎟 ${counts.theatre} • 📺 ${counts.ott}`
    : counts.theatre > 0
      ? `🎟 ${counts.theatre}×`
      : `📺 ${counts.ott}×`;

  return (
    <motion.div
      animate={
        prefersReducedMotion
          ? undefined
          : {
              scale: isWatched ? 1.02 : 1,
            }
      }
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      className={`group relative rounded-[26px] overflow-hidden ios-glass-card transition-all flex flex-col ${
        isWatched
          ? 'shadow-[0_16px_38px_rgba(0,0,0,0.45)]'
          : isUnwatched
            ? 'opacity-60 hover:opacity-95'
            : 'hover:border-white/30'
      }`}
      style={{
        borderColor: activeBorderColor,
        boxShadow: isWatched
          ? `0 14px 32px -12px ${
              isBoth
                ? 'rgba(185,243,106,0.35)'
                : counts.theatre > 0
                  ? 'rgba(245,196,81,0.35)'
                  : 'rgba(124,92,255,0.4)'
            }`
          : undefined,
      }}
    >
      {/* Poster Tap Target */}
      <button
        type="button"
        onClick={() => onToggle(movie)}
        aria-pressed={isWatched}
        aria-label={`${movie.title} (${lang.englishName}), ${
          isWatched
            ? `watched ${counts.theatre} times in theatre and ${counts.ott} times on OTT`
            : isUnwatched
              ? 'not watched'
              : 'unreviewed'
        }`}
        className="relative aspect-[2/3] w-full overflow-hidden rounded-t-[24px] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B9F36A]"
      >
        <MoviePoster movie={movie} size="w342" variant="card-art" />

        {isWatched && (
          <>
            <span
              className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-heading font-extrabold uppercase tracking-wider shadow-md backdrop-blur-md whitespace-nowrap"
              style={{
                backgroundColor: isBoth
                  ? 'rgba(185, 243, 106, 0.92)'
                  : counts.theatre > 0
                    ? 'rgba(245, 196, 81, 0.92)'
                    : 'rgba(124, 92, 255, 0.92)',
                color: isBoth || counts.theatre > 0 ? '#0A0A10' : '#F8F7F4',
              }}
            >
              {badgeLabel}
            </span>

            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-2 right-2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#B9F36A] text-[#0A0A10] flex items-center justify-center shadow-lg"
            >
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
            </motion.div>
          </>
        )}

        {isUnwatched && (
          <div className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-[9px] font-heading font-semibold uppercase tracking-wider text-white/80 flex items-center gap-1">
            <EyeOff className="w-2.5 h-2.5" />
            <span>Skip</span>
          </div>
        )}

        {/* Language & Month Pill */}
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none">
          <span className="px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[9px] sm:text-[10px] font-heading font-bold uppercase tracking-wider text-white">
            {lang.englishName}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[9px] sm:text-[10px] text-white/85">
            {monthLabel}
          </span>
        </div>
      </button>

      {/* Title + Dual Theatre & OTT Count Steppers */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggle(movie)}
          className="text-left cursor-pointer"
        >
          <p className="font-heading font-bold text-xs sm:text-sm leading-tight text-[#F8F7F4] line-clamp-2">
            {movie.title}
          </p>
        </button>

        {isWatched ? (
          <div
            className="space-y-1.5"
            role="group"
            aria-label={`Watch counts for ${movie.title}`}
          >
            {/* Theatre Counter */}
            <div
              className={`grid grid-cols-[auto_1fr_auto] items-center rounded-[14px] border px-1 py-0.5 backdrop-blur-md transition-colors ${
                counts.theatre > 0
                  ? 'bg-[#F5C451]/16 border-[#F5C451]/45 text-[#F5C451]'
                  : 'bg-white/[0.06] border-white/14 text-white/60'
              }`}
            >
              <button
                type="button"
                onClick={() => onDecrement(movie, 'theatre')}
                aria-label={`Decrease theatre count for ${movie.title}`}
                disabled={counts.theatre === 0}
                className="p-1 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
              >
                <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              </button>
              <span className="text-[9px] sm:text-[10px] font-heading font-bold text-center tabular-nums flex items-center justify-center gap-1 whitespace-nowrap">
                <Ticket className="w-2.5 h-2.5 shrink-0" />
                <span>{counts.theatre}</span>
              </span>
              <button
                type="button"
                onClick={() => onIncrement(movie, 'theatre')}
                aria-label={`Increase theatre count for ${movie.title}`}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              </button>
            </div>

            {/* OTT Counter */}
            <div
              className={`grid grid-cols-[auto_1fr_auto] items-center rounded-[14px] border px-1 py-0.5 backdrop-blur-md transition-colors ${
                counts.ott > 0
                  ? 'bg-[#7C5CFF]/22 border-[#7C5CFF]/55 text-[#DDD6FE]'
                  : 'bg-white/[0.06] border-white/14 text-white/60'
              }`}
            >
              <button
                type="button"
                onClick={() => onDecrement(movie, 'ott')}
                aria-label={`Decrease OTT count for ${movie.title}`}
                disabled={counts.ott === 0}
                className="p-1 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer"
              >
                <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              </button>
              <span className="text-[9px] sm:text-[10px] font-heading font-bold text-center tabular-nums flex items-center justify-center gap-1 whitespace-nowrap">
                <Tv className="w-2.5 h-2.5 shrink-0" />
                <span>{counts.ott}</span>
              </span>
              <button
                type="button"
                onClick={() => onIncrement(movie, 'ott')}
                aria-label={`Increase OTT count for ${movie.title}`}
                className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5" role="group" aria-label={`Select watch medium for ${movie.title}`}>
            <button
              type="button"
              onClick={() => onIncrement(movie, 'theatre')}
              aria-label={`Mark ${movie.title} watched in Theatre`}
              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-[12px] bg-[#F5C451]/14 hover:bg-[#F5C451]/28 border border-[#F5C451]/40 text-[#F5C451] text-[10px] font-heading font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <Ticket className="w-2.5 h-2.5 shrink-0" />
              <span>Theatre</span>
            </button>
            <button
              type="button"
              onClick={() => onIncrement(movie, 'ott')}
              aria-label={`Mark ${movie.title} watched on OTT`}
              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-[12px] bg-[#7C5CFF]/18 hover:bg-[#7C5CFF]/32 border border-[#7C5CFF]/45 text-[#DDD6FE] text-[10px] font-heading font-bold cursor-pointer transition-colors whitespace-nowrap"
            >
              <Tv className="w-2.5 h-2.5 shrink-0" />
              <span>OTT</span>
            </button>
            {isUnwatched && (
              <p className="text-[9px] font-medium text-white/45 text-center truncate">
                Not watched
              </p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
