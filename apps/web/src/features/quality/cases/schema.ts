import { z } from 'zod';

import { signalDaySchema, sourceSchema, sourceTaskSchema } from '../sources/schema';

/**
 * The cases of «Качество объектов» as the panel reads them (property_cases_of_place,
 * property_case_detail; supabase/migrations/20261128130000_property_cases.sql, docs/property-cases.md).
 * A case is a house and a theme (or a catalogue category bound to no theme) with its state.
 */

export const CASE_STATES = [
  'new',
  'in_work',
  'watching',
  'resolved',
  'returned',
  'accepted',
  'dismissed',
] as const;
export type CaseState = (typeof CASE_STATES)[number];

export const CASE_AREAS = ['cleanliness', 'tech', 'checkin', 'comfort'] as const;
export type CaseArea = (typeof CASE_AREAS)[number];

export const ACCEPT_REASONS = [
  'outside_control',
  'planned_later',
  'property_feature',
  'settled_with_guest',
] as const;
export const DISMISS_REASONS = [
  'false_signal',
  'not_this_property',
  'duplicate',
  'not_quality',
] as const;
export type CaseReason =
  (typeof ACCEPT_REASONS)[number] | (typeof DISMISS_REASONS)[number] | 'automation_wrong';

export const STUCK_REASONS = [
  'overdue',
  'no_action',
  'no_movement',
  'long_watch',
  'returns',
  'review_due',
] as const;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const reason = z.enum([...ACCEPT_REASONS, ...DISMISS_REASONS, 'automation_wrong']);

const stuckSchema = z
  .object({
    reason: z.enum(STUCK_REASONS),
    level: z.string(),
    since: z.string().optional(),
    hours: z.number().optional(),
    returns: z.number().optional(),
  })
  .nullable();
export type CaseStuck = z.infer<typeof stuckSchema>;

export const caseRowSchema = z.object({
  id: z.string(),
  family_id: z.number(),
  theme: z.string().nullable(),
  category_id: z.string().nullable(),
  category_name: z.string().nullable(),
  category_name_i18n: z.record(z.string(), z.string()).nullable(),
  area: z.enum(CASE_AREAS),
  state: z.enum(CASE_STATES),
  is_current: z.boolean(),
  severity: z.enum(['low', 'normal', 'high']),
  critical: z.boolean(),
  opened_at: z.string(),
  opened_by_rule: z.string(),
  first_signal_on: day,
  first_action_at: z.string().nullable(),
  fixed_at: z.string().nullable(),
  fix_evidence: z.enum(['confirmed', 'no_photo', 'office_only']).nullable(),
  watch_until: day.nullable(),
  watch_days: z.number().nullable(),
  watch_stays_needed: z.number().nullable(),
  watch_stays_seen: z.number(),
  watch_extended: z.boolean(),
  resolved_at: z.string().nullable(),
  resolved_note: z.enum(['ok', 'few_stays', 'manual']).nullable(),
  returns: z.number(),
  last_returned_at: z.string().nullable(),
  decision_reason: reason.nullable(),
  decided_at: z.string().nullable(),
  decided_by_name: z.string().nullable(),
  review_on: day.nullable(),
  office_note: z.string().nullable(),
  signals: z.number(),
  work: z.number(),
  open_work: z.number(),
  stuck: stuckSchema,
  backfill: z.boolean(),
  // What the owner asked to see without opening a case (20261129120000).
  place_name: z.string().nullable().optional(),
  first_signal: signalDaySchema.nullable().optional(),
  last_signal: signalDaySchema.nullable().optional(),
  by_kind: z
    .object({
      review: z.number(),
      score: z.number(),
      message: z.number(),
      task: z.number(),
      comment: z.number(),
    })
    .optional(),
  work_items: z.array(sourceTaskSchema).default([]),
  plan_steps: z.number().optional(),
  detail: z
    .object({
      subjects: z.array(z.string()),
      categories: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          name_i18n: z.record(z.string(), z.string()).nullable(),
        }),
      ),
      rooms: z.array(z.object({ id: z.number(), name: z.string() })),
    })
    .optional(),
});
export type CaseRow = z.infer<typeof caseRowSchema>;

export const placeCasesSchema = z.object({
  since: day.nullable(),
  cases: z.array(caseRowSchema),
});
export type PlaceCases = z.infer<typeof placeCasesSchema>;

export const CASE_EVENT_KINDS = [
  'opened',
  'signal',
  'returned',
  'work_linked',
  'work_unlinked',
  'work_assigned',
  'work_cancelled',
  'fixed',
  'watch_started',
  'stay_passed',
  'watch_extended',
  'resolved',
  'accepted',
  'dismissed',
  'reopened',
  'state_set',
] as const;
export type CaseEventKind = (typeof CASE_EVENT_KINDS)[number];

export const caseEventSchema = z.object({
  id: z.number(),
  kind: z.enum(CASE_EVENT_KINDS),
  at: z.string(),
  actor_name: z.string().nullable(),
  backfill: z.boolean(),
  params: z.record(z.string(), z.unknown()),
});
export type CaseEvent = z.infer<typeof caseEventSchema>;

export const CASE_UNITS = ['task', 'review', 'message', 'comment', 'score', 'step'] as const;
export type CaseUnit = (typeof CASE_UNITS)[number];

const linkedProblemSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  source: z.string(),
  created_at: z.string(),
  resolved_at: z.string().nullable(),
  closed_how: z.string().nullable(),
  priority: z.string(),
  critical: z.boolean(),
  due_on: day.nullable(),
  archived: z.boolean(),
  reported_by_name: z.string().nullable(),
  done_by_name: z.string().nullable(),
  assignee_name: z.string().nullable(),
  photos: z.number(),
});

export const caseLinkSchema = z.object({
  id: z.number(),
  unit: z.enum(CASE_UNITS),
  is_signal: z.boolean(),
  is_work: z.boolean(),
  caused_return: z.boolean(),
  day: day.nullable(),
  source: z.enum(['auto', 'manual']),
  excluded: z.boolean(),
  linked_at: z.string(),
  linked_by_name: z.string().nullable(),
  problem: linkedProblemSchema.nullable(),
  signal: z
    .object({
      kind: z.string(),
      channel: z.string().nullable(),
      rating: z.number().nullable().optional(),
      severity: z.string().optional(),
      aspects: z.record(z.string(), z.number()).nullable().optional(),
    })
    .nullable(),
  step: z
    .object({
      id: z.string(),
      kind: z.string(),
      title: z.string(),
      plan_id: z.string(),
      launched_at: z.string().nullable(),
    })
    .nullable(),
});
export type CaseLink = z.infer<typeof caseLinkSchema>;

/** A plan of the house with its steps of the case's theme (property_case_detail.plans). */
const casePlanSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.enum(['draft', 'launched', 'cancelled']),
  created_at: z.string(),
  launched_at: z.string().nullable(),
  steps: z.array(
    z.object({
      id: z.string(),
      kind: z.string(),
      title: z.string(),
      title_i18n: z.record(z.string(), z.string()).nullable(),
      assignee_name: z.string().nullable(),
      due_on: day.nullable(),
      launched_at: z.string().nullable(),
      decided_at: z.string().nullable(),
      task: z.object({ id: z.string(), status: z.string() }).nullable(),
    }),
  ),
});

export const caseDetailSchema = caseRowSchema.extend({
  place_name: z.string().nullable(),
  base_watch: z.object({ days: z.number(), stays: z.number() }),
  events: z.array(caseEventSchema),
  links: z.array(caseLinkSchema),
  linkable: z.array(
    z.object({ id: z.string(), title: z.string(), status: z.string(), created_at: z.string() }),
  ),
  sources: z.array(sourceSchema).default([]),
  plans: z.array(casePlanSchema).default([]),
  /** Answered by create_property_case_task: the task it made. */
  created_task_id: z.string().optional(),
});
export type CaseDetail = z.infer<typeof caseDetailSchema>;
export type CasePlan = z.infer<typeof casePlanSchema>;

/** What the office does to a case (decide_property_case). */
export type CaseAction = 'accept' | 'dismiss' | 'reopen' | 'extend' | 'resolve' | 'note';

export interface CaseDecision {
  readonly action: CaseAction;
  readonly reason?: CaseReason;
  readonly reviewOn?: string;
  readonly days?: number;
  readonly note?: string;
}

/** A case still asks for something: not resolved, not decided. */
export function isOpenCase(row: Pick<CaseRow, 'state'>): boolean {
  return row.state !== 'resolved' && row.state !== 'dismissed' && row.state !== 'accepted';
}
