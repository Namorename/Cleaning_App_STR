import { dayOfInstant, type Language } from '@str-ops/shared';

import { formatShortDay } from '@/lib/format-date';

import type { Precision, SignalDay, SourceKind, SourceLayer, SourceRow } from './schema';

/**
 * The words of a source, as pure functions of the row and a translator: its day as exactly as it is
 * kept (a review's month, a chat's week), what exactly it is about, its scores. No guest's words exist
 * to say: the rows carry none.
 */

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** A month as a reader names it: «ноябрь 2026». */
function monthName(day: string, language: Language): string {
  const [year, month] = day.split('-').map(Number);
  return new Intl.DateTimeFormat(language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

/** A day as exactly as it is known: the day, «неделя с 23.11», or «ноябрь 2026» — never a made-up day. */
export function formatOn(
  on: string,
  precision: Precision,
  t: Translate,
  language: Language,
): string {
  switch (precision) {
    case 'day':
      return formatShortDay(on, language);
    case 'week':
      return t('panel.quality.sources.week', { day: formatShortDay(on, language) });
    case 'month':
      return monthName(on, language);
  }
}

/** A signal's day of a case or a theme: the same rule, null for none. */
export function formatSignalDay(
  signal: SignalDay | null | undefined,
  t: Translate,
  language: Language,
): string | null {
  return signal === null || signal === undefined
    ? null
    : formatOn(signal.on, signal.precision, t, language);
}

/** The kind of a source in words; a review counted by its score says so. */
export function kindWords(row: Pick<SourceRow, 'kind' | 'by_score'>, t: Translate): string {
  const kind = t(`panel.quality.sources.kind.${row.kind}`);
  return row.by_score ? `${kind} · ${t('panel.quality.sources.byScore')}` : kind;
}

/** The explanation of a kind, for its hint. */
export function kindHintKey(row: Pick<SourceRow, 'kind' | 'by_score'>): string {
  return row.by_score
    ? 'panel.quality.sources.kindHint.score'
    : `panel.quality.sources.kindHint.${row.kind}`;
}

/** A category's name in the reader's language, or as it was written. */
export function categoryName(
  row: Pick<SourceRow, 'category_name' | 'category_name_i18n'>,
  language: Language,
): string | null {
  return row.category_name_i18n?.[language] ?? row.category_name ?? null;
}

/** What exactly the source is about, as the data names it: the reader's subject, the category, the room. */
export function whatExactly(row: SourceRow, t: Translate, language: Language): string[] {
  const subject =
    row.subject === null || row.subject === undefined || row.subject === 'other'
      ? null
      : t('panel.quality.sources.what', {
          what: t(`panel.guests.subject.${row.subject}`, { defaultValue: row.subject }),
        });
  const category = categoryName(row, language);
  return [
    subject,
    category === null ? null : t('panel.quality.sources.category', { name: category }),
    row.room_name === null || row.room_name === undefined
      ? null
      : t('panel.quality.sources.room', { room: row.room_name }),
  ].filter((part): part is string => part !== null);
}

/** A review's scores of the theme's aspects in words: «чистота 4, удобства 6». */
export function aspectsWords(aspects: SourceRow['aspects'], t: Translate): string | null {
  const list = Object.entries(aspects ?? {})
    .map(
      ([aspect, score]) =>
        `${t(`panel.guests.category.${aspect}`, { defaultValue: aspect })} ${score}`,
    )
    .join(', ');
  return list === '' ? null : t('panel.quality.sources.aspects', { list });
}

/** The day of a moment, the company's. */
export function companyDay(iso: string): string {
  return dayOfInstant(iso, 'Europe/Prague');
}

/** How many sources of each kind there are, for the filter. */
export function kindCounts(rows: readonly SourceRow[]): Map<SourceKind, number> {
  const counts = new Map<SourceKind, number>();
  for (const row of rows) {
    counts.set(row.kind, (counts.get(row.kind) ?? 0) + 1);
  }
  return counts;
}

/** The channels the sources come from, with their count, the most first. */
export function channelCounts(rows: readonly SourceRow[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.channel !== null && row.channel !== undefined) {
      counts.set(row.channel, (counts.get(row.channel) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export interface SourceFilter {
  readonly kind: SourceKind | null;
  readonly channel: string | null;
}

/** The rows of one layer of a theme (a number of the theme line), or all of them. */
export function layerSources(
  rows: readonly SourceRow[],
  layer: SourceLayer | null,
): readonly SourceRow[] {
  return layer === null ? rows : rows.filter((row) => row.layer === layer);
}

/** The rows a filter keeps, in their order. */
export function filterSources(rows: readonly SourceRow[], filter: SourceFilter): SourceRow[] {
  return rows.filter(
    (row) =>
      (filter.kind === null || row.kind === filter.kind) &&
      (filter.channel === null || row.channel === filter.channel),
  );
}
