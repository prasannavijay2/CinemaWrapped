export const TMDB_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

export interface LanguageDisplayInfo {
  code: string;
  englishName: string;
  nativeName: string;
  accentColor: string;
}

export const LANGUAGE_DISPLAY_MAP: Record<string, LanguageDisplayInfo> = {
  ta: { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', accentColor: '#D4FF3F' },
  ml: { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', accentColor: '#8B5CF6' },
  te: { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', accentColor: '#FF713D' },
  hi: { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', accentColor: '#FF408C' },
  en: { code: 'en', englishName: 'English', nativeName: 'English', accentColor: '#4169FF' },
  kn: { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', accentColor: '#FFC857' },
  ko: { code: 'ko', englishName: 'Korean', nativeName: '한국어', accentColor: '#FF408C' },
  ja: { code: 'ja', englishName: 'Japanese', nativeName: '日本語', accentColor: '#4169FF' },
  fr: { code: 'fr', englishName: 'French', nativeName: 'Français', accentColor: '#8B5CF6' },
  es: { code: 'es', englishName: 'Spanish', nativeName: 'Español', accentColor: '#FF713D' },
  world: { code: 'world', englishName: 'World Cinema', nativeName: 'World', accentColor: '#FFC857' },
};

export function getLanguageDisplay(code: string): LanguageDisplayInfo {
  return (
    LANGUAGE_DISPLAY_MAP[code] ?? {
      code,
      englishName: code.toUpperCase(),
      nativeName: code.toUpperCase(),
      accentColor: '#FFC857',
    }
  );
}

export function getGenreNames(genreIds: number[]): string[] {
  return genreIds.map((id) => TMDB_GENRES[id]).filter(Boolean);
}

export function getTmdbImageUrl(
  posterPath: string | null,
  size: 'w185' | 'w342' | 'w500' | 'w780' = 'w500'
): string | null {
  if (!posterPath) return null;
  if (posterPath.startsWith('http://') || posterPath.startsWith('https://')) {
    return posterPath;
  }
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}

export function getProxiedTmdbPosterUrl(
  posterPath: string | null,
  size: 'w342' | 'w500' = 'w500'
): string | null {
  if (!posterPath || !posterPath.startsWith('/')) return null;
  return `/api/movies/poster-proxy?path=${encodeURIComponent(posterPath)}&size=${size}`;
}
