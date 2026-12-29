import type { LanguageConfig } from '../types/movie.js';

export const PRIMARY_LANGUAGES: LanguageConfig[] = [
  {
    code: 'ta',
    englishName: 'Tamil',
    nativeName: 'தமிழ்',
    accentColor: '#D4FF3F',
    defaultLimit: null,
    displayOrder: 1,
  },
  {
    code: 'ml',
    englishName: 'Malayalam',
    nativeName: 'മലയാളം',
    accentColor: '#8B5CF6',
    defaultLimit: 50,
    displayOrder: 2,
  },
  {
    code: 'te',
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    accentColor: '#FF713D',
    defaultLimit: 50,
    displayOrder: 3,
  },
  {
    code: 'hi',
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    accentColor: '#FF408C',
    defaultLimit: 50,
    displayOrder: 4,
  },
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    accentColor: '#4169FF',
    defaultLimit: 80,
    displayOrder: 5,
  },
  {
    code: 'kn',
    englishName: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    accentColor: '#FFC857',
    defaultLimit: 30,
    displayOrder: 6,
  },
  {
    code: 'ko',
    englishName: 'Korean',
    nativeName: '한국어',
    accentColor: '#FF408C',
    defaultLimit: 20,
    displayOrder: 7,
  },
  {
    code: 'ja',
    englishName: 'Japanese',
    nativeName: '日本語',
    accentColor: '#4169FF',
    defaultLimit: 15,
    displayOrder: 8,
  },
  {
    code: 'fr',
    englishName: 'French',
    nativeName: 'Français',
    accentColor: '#8B5CF6',
    defaultLimit: 10,
    displayOrder: 9,
  },
  {
    code: 'es',
    englishName: 'Spanish',
    nativeName: 'Español',
    accentColor: '#FF713D',
    defaultLimit: 10,
    displayOrder: 10,
  },
];

export const PRIMARY_LANGUAGE_CODES = new Set(PRIMARY_LANGUAGES.map((l) => l.code));

export const WORLD_CINEMA_META: LanguageConfig = {
  code: 'world',
  englishName: 'World Cinema',
  nativeName: 'World',
  accentColor: '#FFC857',
  defaultLimit: 40,
  displayOrder: 11,
};

export function getLanguageConfig(code: string): LanguageConfig {
  const found = PRIMARY_LANGUAGES.find((l) => l.code === code);
  if (found) return found;
  return {
    code,
    englishName: code.toUpperCase(),
    nativeName: code.toUpperCase(),
    accentColor: '#FFC857',
    defaultLimit: 40,
    displayOrder: 99,
  };
}
