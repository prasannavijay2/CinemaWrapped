import { useState } from 'react';
import { getLanguageDisplay, getTmdbImageUrl } from '../utils/genres';

interface MoviePosterProps {
  movie: {
    id: number;
    title: string;
    originalTitle?: string;
    originalLanguage: string;
    posterPath: string | null;
    releaseDate?: string;
    director?: string | null;
    isFixture?: boolean;
  };
  size?: 'w185' | 'w342' | 'w500';
  priority?: boolean;
  variant?: 'full' | 'card-art' | 'mini';
  className?: string;
}

const POSTER_PALETTES = [
  ['#1A1033', '#8B5CF6', '#D4FF3F'],
  ['#1C0D16', '#FF408C', '#FFC857'],
  ['#0B1633', '#4169FF', '#D4FF3F'],
  ['#1E120C', '#FF713D', '#F8F7F2'],
  ['#12121C', '#FFC857', '#FF408C'],
  ['#0E1A14', '#D4FF3F', '#F8F7F2'],
];

export function MoviePoster({
  movie,
  size = 'w342',
  priority = false,
  variant = 'full',
  className = '',
}: MoviePosterProps) {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const imageUrl = !imgError ? getTmdbImageUrl(movie.posterPath, size) : null;

  const palette = POSTER_PALETTES[movie.id % POSTER_PALETTES.length];
  const langInfo = getLanguageDisplay(movie.originalLanguage);
  const releaseMonth = movie.releaseDate
    ? new Date(`${movie.releaseDate}T00:00:00`).toLocaleString('en-US', { month: 'short' }).toUpperCase()
    : '2026';

  if (imageUrl) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#14141E] ${className}`}>
        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#1B1B29] via-[#14141E] to-[#1F1F30]" />
        )}
        <img
          src={imageUrl}
          alt={`${movie.title} poster`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  // Stylized editorial cinema poster fallback (also powers clean development fixture posters)
  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between p-2.5 sm:p-3 select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 85% 18%, ${palette[1]}44 0%, transparent 58%), linear-gradient(155deg, ${palette[0]} 0%, #08080D 100%)`,
      }}
      aria-label={`${movie.title} poster`}
    >
      <div
        className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-25 blur-sm pointer-events-none"
        style={{ backgroundColor: palette[2] }}
      />

      {variant === 'full' ? (
        <div className="relative z-10 flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-heading uppercase tracking-widest text-white/75">
          <span
            className="px-1.5 py-0.5 rounded font-bold"
            style={{ backgroundColor: `${palette[1]}33`, color: palette[2] }}
          >
            {langInfo.code.toUpperCase()}
          </span>
          <span className="opacity-70 whitespace-nowrap">{releaseMonth} &apos;26</span>
        </div>
      ) : (
        <div className="h-4" />
      )}

      <div className="relative z-10 my-auto py-1 px-0.5">
        {variant !== 'mini' && movie.originalTitle && movie.originalTitle !== movie.title && (
          <p
            className="text-[10px] sm:text-[11px] font-medium truncate opacity-75 mb-0.5"
            style={{ color: palette[2] }}
          >
            {movie.originalTitle}
          </p>
        )}
        <p
          className={`font-display text-[#F8F7F2] uppercase tracking-wide ${
            variant === 'mini'
              ? 'text-xs leading-tight line-clamp-2 text-center'
              : 'text-sm sm:text-base md:text-lg leading-[1.06] line-clamp-3'
          }`}
        >
          {movie.title}
        </p>
      </div>

      {variant === 'full' ? (
        <div className="relative z-10 border-t border-white/15 pt-1.5 flex items-center justify-between gap-1 text-[8px] sm:text-[9px] text-white/60 uppercase tracking-wider">
          <span className="truncate">{movie.director || langInfo.englishName}</span>
          <span className="shrink-0 font-bold" style={{ color: palette[1] }}>
            2026
          </span>
        </div>
      ) : (
        <div className="h-5" />
      )}
    </div>
  );
}
