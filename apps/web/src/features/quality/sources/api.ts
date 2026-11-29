import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, QualityWindow } from '@str-ops/shared';
import type { z } from 'zod';

import { caseDetailSchema, type CaseDetail } from '../cases/schema';

import {
  casesOverviewSchema,
  themePlacesSchema,
  themeSourcesSchema,
  type CasesOverview,
  type ThemePlaces,
  type ThemeSources,
} from './schema';

type Client = SupabaseClient<Database>;

const UNEXPECTED_SHAPE = 'The answer has an unexpected shape';

function checked<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new Error(UNEXPECTED_SHAPE, { cause: parsed.error });
  }
  return parsed.data;
}

/** The sources of a theme in a window, at a place or (null) at every place; null: no such place. */
export async function fetchThemeSources(
  client: Client,
  theme: string,
  placeId: number | null,
  window: QualityWindow,
): Promise<ThemeSources | null> {
  const { data, error } = await client.rpc('quality_theme_sources', {
    p_theme: theme,
    p_property_id: placeId ?? undefined,
    p_window: window,
  });
  if (error) {
    throw error;
  }
  return data === null ? null : checked(themeSourcesSchema, data);
}

/** A theme across the portfolio: its places with their priority, and the weights of it. */
export async function fetchThemePlaces(client: Client, theme: string): Promise<ThemePlaces> {
  const { data, error } = await client.rpc('quality_theme_places', { p_theme: theme });
  if (error) {
    throw error;
  }
  return checked(themePlacesSchema, data);
}

/** The current case of every theme at every place, for the overview. */
export async function fetchCasesOverview(client: Client): Promise<CasesOverview> {
  const { data, error } = await client.rpc('property_cases_overview');
  if (error) {
    throw error;
  }
  return checked(casesOverviewSchema, data);
}

export interface CaseTaskDraft {
  /** Minted by the form: a press repeated after a lost answer makes the same task. */
  readonly problemId: string;
  readonly title: string;
  readonly description: string;
  readonly priority: 'low' | 'normal' | 'high';
  readonly critical: boolean;
  /** `YYYY-MM-DD`, or empty: no day planned. */
  readonly dueOn: string;
}

/** A task made from a case: on its house, with its theme and category, linked to it. */
export async function createCaseTask(
  client: Client,
  caseId: string,
  draft: CaseTaskDraft,
): Promise<CaseDetail> {
  const { data, error } = await client.rpc('create_property_case_task', {
    p_case_id: caseId,
    p_problem_id: draft.problemId,
    p_title: draft.title,
    p_description: draft.description === '' ? undefined : draft.description,
    p_priority: draft.priority,
    // Critical is stored as high with the flag (20261115090000).
    p_critical: draft.critical ? true : undefined,
    p_due_on: draft.dueOn === '' ? undefined : draft.dueOn,
  });
  if (error) {
    throw error;
  }
  return checked(caseDetailSchema, data);
}
