import type { PriorityWeights, ThemePlace } from '../sources/schema';

/**
 * The orders of a portfolio theme's places (owner, 2026-11-29): by priority — the server's sum
 * (quality_theme_priority) — by complaints, by scores, by returns. Each falls back on the next thing
 * that tells two places apart, the name last, so the order never jumps between two reads.
 */
export const THEME_SORTS = ['priority', 'signals', 'scores', 'returns'] as const;
export type ThemeSort = (typeof THEME_SORTS)[number];

type Compare = (a: ThemePlace, b: ThemePlace) => number;

const byName: Compare = (a, b) => a.name.localeCompare(b.name) || a.property_id - b.property_id;
const bySignals: Compare = (a, b) => b.signals_90 - a.signals_90 || b.signals_12m - a.signals_12m;
const byPriority: Compare = (a, b) => b.priority.score - a.priority.score;
/** The server's own tie-break of a priority (quality_theme_places, API v1): the year's signals. */
const byYearSignals: Compare = (a, b) => b.signals_12m - a.signals_12m;
/** A place with no rated review stands below the ones that have a share. */
const share = (value: number | null, missing: number) => value ?? missing;
const byScores: Compare = (a, b) =>
  share(b.bad_share, -1) - share(a.bad_share, -1) || share(a.top_share, 2) - share(b.top_share, 2);
const byReturns: Compare = (a, b) => (b.case?.returns ?? 0) - (a.case?.returns ?? 0);

const ORDER: Readonly<Record<ThemeSort, readonly Compare[]>> = {
  priority: [byPriority, byYearSignals, byName],
  signals: [bySignals, byPriority, byName],
  scores: [byScores, byPriority, byName],
  returns: [byReturns, byPriority, byName],
};

/** The places in an order, as a new list. */
export function sortThemePlaces(places: readonly ThemePlace[], sort: ThemeSort): ThemePlace[] {
  const compares = ORDER[sort];
  return [...places].sort((a, b) => {
    for (const compare of compares) {
      const result = compare(a, b);
      if (result !== 0) {
        return result;
      }
    }
    return 0;
  });
}

/** The arguments of the priority's explanation: the weights, named as the hint names them. */
export function priorityHintArgs(weights: PriorityWeights): Record<string, number> {
  return {
    critical: weights.critical,
    high: weights.high,
    signal: weights.signal,
    cap: weights.signals_cap,
    ret: weights.return,
    scores: weights.scores_below,
    min: weights.scores_min_rated,
    stuck: weights.stuck,
  };
}

/** A share as a reader sees it: «12 %», or null without rated reviews. */
export function formatShare(value: number | null, language: string): string | null {
  return value === null
    ? null
    : new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 0 }).format(value);
}
