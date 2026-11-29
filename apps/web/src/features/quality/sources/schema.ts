import { QUALITY_WINDOWS } from '@str-ops/shared';
import { z } from 'zod';

/**
 * Where a theme's or a case's signals came from (quality_theme_sources, property_case_detail.sources,
 * quality_theme_places, property_cases_overview; 20261129120000, docs/property-cases.md §10–§11):
 * metadata only — kind, channel, day or month, scores, labels, what exactly, links to our records.
 */

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const names = z.record(z.string(), z.string()).nullable().optional();

export const SOURCE_KINDS = ['review', 'message', 'task', 'comment', 'step'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/** The layers of a theme line (theme-model QUALITY_LAYERS, and the chats beside them). */
export const SOURCE_LAYERS = ['reviews', 'found', 'reported', 'messages'] as const;
export type SourceLayer = (typeof SOURCE_LAYERS)[number];

export const PRECISIONS = ['day', 'week', 'month'] as const;
export type Precision = (typeof PRECISIONS)[number];

export const signalDaySchema = z.object({ on: day, precision: z.enum(PRECISIONS) });
export type SignalDay = z.infer<typeof signalDaySchema>;

export const sourceTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  source: z.string().optional(),
  created_at: z.string(),
  resolved_at: z.string().nullable(),
  closed_how: z.string().nullable().optional(),
  priority: z.string().optional(),
  critical: z.boolean().optional(),
  due_on: day.nullable().optional(),
  archived: z.boolean().optional(),
  category_id: z.string().nullable().optional(),
  category_name: z.string().nullable().optional(),
  category_name_i18n: names,
  room_id: z.number().nullable().optional(),
  room_name: z.string().nullable().optional(),
  reported_by_name: z.string().nullable().optional(),
  assignee_name: z.string().nullable(),
  done_by_name: z.string().nullable(),
  photos: z.number(),
});
export type SourceTask = z.infer<typeof sourceTaskSchema>;

export const sourceSchema = z.object({
  id: z.string(),
  kind: z.enum(SOURCE_KINDS),
  by_score: z.boolean().default(false),
  property_id: z.number(),
  property_name: z.string().nullable().optional(),
  /** A theme's source: the layer its line counts it in (a case's sources have none). */
  layer: z.enum(SOURCE_LAYERS).nullable().optional(),
  city: z.string().nullable().optional(),
  on: day,
  precision: z.enum(PRECISIONS),
  theme: z.string().nullable(),
  severity: z.string().nullable().optional(),
  critical: z.boolean().optional(),
  channel: z.string().nullable().optional(),
  rating: z.number().nullable().optional(),
  aspects: z.record(z.string(), z.number()).nullable().optional(),
  subject: z.string().nullable().optional(),
  finding_kind: z.string().nullable().optional(),
  signal_id: z.string().nullable().optional(),
  room_id: z.number().nullable().optional(),
  room_name: z.string().nullable().optional(),
  category_id: z.string().nullable().optional(),
  category_name: z.string().nullable().optional(),
  category_name_i18n: names,
  task: sourceTaskSchema.nullable().optional(),
  cleaning: z
    .object({
      id: z.string(),
      type: z.string().optional(),
      scheduled_date: day,
      status: z.string(),
      link_kind: z.string().optional(),
    })
    .nullable()
    .optional(),
  step: z
    .object({
      id: z.string(),
      plan_id: z.string(),
      kind: z.string(),
      title: z.string(),
      title_i18n: names,
      assignee_name: z.string().nullable(),
      due_on: day.nullable(),
      launched_at: z.string().nullable(),
      decided_at: z.string().nullable(),
    })
    .nullable()
    .optional(),
  is_signal: z.boolean().optional(),
  is_work: z.boolean().optional(),
  link: z
    .object({
      id: z.number(),
      source: z.enum(['auto', 'manual']),
      excluded: z.boolean(),
      caused_return: z.boolean(),
      linked_at: z.string(),
      linked_by_name: z.string().nullable(),
    })
    .nullable()
    .optional(),
});
export type SourceRow = z.infer<typeof sourceSchema>;

export const themeSourcesSchema = z.object({
  theme: z.string(),
  area: z.enum(['cleanliness', 'tech', 'checkin', 'comfort']),
  aspects: z.array(z.string()),
  window: z.enum(QUALITY_WINDOWS),
  from: day,
  today: day,
  since: day.nullable(),
  place: z.object({ id: z.number(), name: z.string(), city: z.string().nullable() }).nullable(),
  /** The theme's cases at the place (property_case_row), parsed by the cases' own schema. */
  cases: z.array(z.unknown()),
  total: z.number(),
  rows: z.array(sourceSchema),
});
export type ThemeSources = z.infer<typeof themeSourcesSchema>;

const prioritySchema = z.object({
  score: z.number(),
  parts: z.object({
    critical: z.number(),
    signals: z.number(),
    returns: z.number(),
    scores: z.number(),
    stuck: z.number(),
  }),
});
export type Priority = z.infer<typeof prioritySchema>;

export const priorityWeightsSchema = z.object({
  critical: z.number(),
  high: z.number(),
  signal: z.number(),
  signals_cap: z.number(),
  return: z.number(),
  scores_below: z.number(),
  scores_min_rated: z.number(),
  stuck: z.number(),
});
export type PriorityWeights = z.infer<typeof priorityWeightsSchema>;

export const themePlaceSchema = z.object({
  property_id: z.number(),
  name: z.string(),
  city: z.string().nullable(),
  signals_90: z.number(),
  signals_12m: z.number(),
  by_kind: z.object({
    review: z.number(),
    message: z.number(),
    task: z.number(),
    comment: z.number(),
  }),
  last_signal: signalDaySchema.nullable(),
  rated: z.number(),
  bad: z.number(),
  top: z.number(),
  bad_share: z.number().nullable(),
  top_share: z.number().nullable(),
  scores_below: z.boolean().nullable(),
  case: z
    .object({
      id: z.string(),
      state: z.string(),
      returns: z.number(),
      critical: z.boolean(),
      stuck: z.boolean(),
    })
    .nullable(),
  critical: z.boolean(),
  high: z.boolean(),
  priority: prioritySchema,
});
export type ThemePlace = z.infer<typeof themePlaceSchema>;

export const themePlacesSchema = z.object({
  theme: z.string(),
  area: z.enum(['cleanliness', 'tech', 'checkin', 'comfort']),
  aspects: z.array(z.string()),
  today: day,
  from: day,
  since: day.nullable(),
  weights: priorityWeightsSchema,
  portfolio: z.object({ rated: z.number(), bad: z.number(), top: z.number() }),
  places: z.array(themePlaceSchema),
});
export type ThemePlaces = z.infer<typeof themePlacesSchema>;

export const casesOverviewSchema = z.object({
  since: day.nullable(),
  cases: z.array(
    z.object({
      id: z.string(),
      property_id: z.number(),
      theme: z.string().nullable(),
      category_id: z.string().nullable(),
      state: z.string(),
      returns: z.number(),
      critical: z.boolean(),
      stuck: z.boolean(),
    }),
  ),
});
export type CasesOverview = z.infer<typeof casesOverviewSchema>;
export type OverviewCase = CasesOverview['cases'][number];
