import { useQuery } from '@tanstack/react-query';
import { fetchCatalogueStats, fetchLanguages, fetchMovies } from '../services/api';
import type { SortOption } from '../types/movie';

export function useCatalogueStats() {
  return useQuery({
    queryKey: ['catalogue-stats'],
    queryFn: fetchCatalogueStats,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLanguages() {
  return useQuery({
    queryKey: ['languages'],
    queryFn: fetchLanguages,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLanguageMovies(params: {
  language: string;
  mode: 'quick' | 'full';
  sort: SortOption;
  enabled?: boolean;
}) {
  return useQuery({
    queryKey: ['movies', params.language, params.mode, params.sort],
    queryFn: () =>
      fetchMovies({
        languages: [params.language],
        mode: params.mode,
        sort: params.sort,
        page: 1,
        limit: 1000,
      }),
    enabled: params.enabled ?? true,
    staleTime: 5 * 60 * 1000,
  });
}
