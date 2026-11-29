'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { problemKeys } from '@/features/problems/keys';
import { taskKeys } from '@/features/tasks/keys';
import { useSupabase } from '@/lib/supabase/use-client';

import { qualityKeys } from '../keys';

import { createCaseTask, type CaseTaskDraft } from '../sources/api';

import { decideCase, fetchCaseDetail, fetchPlaceCases, linkCaseProblem } from './api';
import type { CaseDecision, CaseDetail } from './schema';

/** Under «Качество объектов»'s key: a decision on a case reads the place again too. */
export const caseKeys = {
  place: (placeId: number) => [...qualityKeys.all, 'cases', placeId] as const,
  detail: (caseId: string) => [...qualityKeys.all, 'case', caseId] as const,
};

/** A case moves with the work and the night: a minute is fresh enough. */
const STALE_MS = 60 * 1000;

export function usePlaceCases(placeId: number) {
  const client = useSupabase();
  return useQuery({
    queryKey: caseKeys.place(placeId),
    queryFn: () => fetchPlaceCases(client, placeId),
    staleTime: STALE_MS,
  });
}

export function useCaseDetail(caseId: string) {
  const client = useSupabase();
  return useQuery({
    queryKey: caseKeys.detail(caseId),
    queryFn: () => fetchCaseDetail(client, caseId),
    staleTime: STALE_MS,
  });
}

/** The answer is the case as it is now; everything else of «Качество объектов» is read again. */
function useSettle(caseId: string) {
  const queryClient = useQueryClient();
  return (detail: CaseDetail) => {
    queryClient.setQueryData(caseKeys.detail(caseId), detail);
    return queryClient.invalidateQueries({
      queryKey: qualityKeys.all,
      predicate: (query) => query.queryKey[2] !== caseId,
    });
  };
}

/** A refusal means the case moved under the page: read it again, so it offers what holds now. */
function useReread(caseId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: caseKeys.detail(caseId) });
}

export function useDecideCase(caseId: string) {
  const client = useSupabase();
  const settle = useSettle(caseId);
  const reread = useReread(caseId);
  return useMutation({
    mutationFn: (decision: CaseDecision) => decideCase(client, caseId, decision),
    onSuccess: settle,
    onError: reread,
  });
}

/** A task made from a case: the case answers with the task linked to it. */
export function useCreateCaseTask(caseId: string) {
  const client = useSupabase();
  const queryClient = useQueryClient();
  const settle = useSettle(caseId);
  const reread = useReread(caseId);
  return useMutation({
    mutationFn: (draft: CaseTaskDraft) => createCaseTask(client, caseId, draft),
    // The new task is in «Задания» (and any work it makes in «Уборки») at once, not after a stale read.
    onSuccess: (detail: CaseDetail) =>
      Promise.all([
        settle(detail),
        queryClient.invalidateQueries({ queryKey: problemKeys.all }),
        queryClient.invalidateQueries({ queryKey: taskKeys.all }),
      ]),
    onError: reread,
  });
}

export interface LinkVariables {
  readonly problemId: string;
  readonly link: boolean;
}

export function useLinkCaseProblem(caseId: string) {
  const client = useSupabase();
  const settle = useSettle(caseId);
  const reread = useReread(caseId);
  return useMutation({
    mutationFn: ({ problemId, link }: LinkVariables) =>
      linkCaseProblem(client, caseId, problemId, link),
    onSuccess: settle,
    onError: reread,
  });
}
