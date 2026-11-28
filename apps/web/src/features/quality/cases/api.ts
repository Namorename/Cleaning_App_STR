import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@str-ops/shared';
import type { z } from 'zod';

import {
  caseDetailSchema,
  placeCasesSchema,
  type CaseDecision,
  type CaseDetail,
  type PlaceCases,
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

/** The cases of a place (a house): the current ones and those closed within a year. */
export async function fetchPlaceCases(client: Client, placeId: number): Promise<PlaceCases> {
  const { data, error } = await client.rpc('property_cases_of_place', { p_property_id: placeId });
  if (error) {
    throw error;
  }
  return checked(placeCasesSchema, data);
}

/** One case with its journal and links; null when the company has no such case. */
export async function fetchCaseDetail(client: Client, caseId: string): Promise<CaseDetail | null> {
  const { data, error } = await client.rpc('property_case_detail', { p_case_id: caseId });
  if (error) {
    throw error;
  }
  return data === null ? null : checked(caseDetailSchema, data);
}

/** The office decides on a case; the server answers with the case as it is now. */
export async function decideCase(
  client: Client,
  caseId: string,
  decision: CaseDecision,
): Promise<CaseDetail> {
  const { data, error } = await client.rpc('decide_property_case', {
    p_case_id: caseId,
    p_action: decision.action,
    p_reason: decision.reason,
    p_review_on: decision.reviewOn,
    p_days: decision.days,
    p_note: decision.note,
  });
  if (error) {
    throw error;
  }
  return checked(caseDetailSchema, data);
}

/** The office links a task of the place to a case, or takes it away. */
export async function linkCaseProblem(
  client: Client,
  caseId: string,
  problemId: string,
  link: boolean,
): Promise<CaseDetail> {
  const { data, error } = await client.rpc('link_property_case_problem', {
    p_case_id: caseId,
    p_problem_id: problemId,
    p_link: link,
  });
  if (error) {
    throw error;
  }
  return checked(caseDetailSchema, data);
}
