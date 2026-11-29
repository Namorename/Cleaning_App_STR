'use client';

import type { QualityWindow } from '@str-ops/shared';
import { useQuery } from '@tanstack/react-query';

import { useSupabase } from '@/lib/supabase/use-client';

import { qualityKeys } from '../keys';

import { fetchCasesOverview, fetchThemePlaces, fetchThemeSources } from './api';

/** Under «Качество объектов»'s key: a decision on a case reads these again too. */
export const sourceKeys = {
  theme: (theme: string, placeId: number | null, window: QualityWindow) =>
    [...qualityKeys.all, 'sources', theme, placeId, window] as const,
  places: (theme: string) => [...qualityKeys.all, 'theme-places', theme] as const,
  cases: () => [...qualityKeys.all, 'cases-overview'] as const,
};

/** The episodes change once a night, the cases with the work: a minute is fresh enough. */
const STALE_MS = 60 * 1000;

export function useThemeSources(theme: string, placeId: number | null, window: QualityWindow) {
  const client = useSupabase();
  return useQuery({
    queryKey: sourceKeys.theme(theme, placeId, window),
    queryFn: () => fetchThemeSources(client, theme, placeId, window),
    staleTime: STALE_MS,
  });
}

export function useThemePlaces(theme: string) {
  const client = useSupabase();
  return useQuery({
    queryKey: sourceKeys.places(theme),
    queryFn: () => fetchThemePlaces(client, theme),
    staleTime: STALE_MS,
  });
}

export function useCasesOverview() {
  const client = useSupabase();
  return useQuery({
    queryKey: sourceKeys.cases(),
    queryFn: () => fetchCasesOverview(client),
    staleTime: STALE_MS,
  });
}
