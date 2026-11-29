'use client';

import type { ThemeState } from '@str-ops/shared';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { todayIso } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';
import { cn } from '@/lib/utils';

import { StateChip } from '../chips';
import { HintedLink } from '../theme-links';

import { CaseFacts } from './case-facts';
import { AreaChip, CaseStateChip, FewDataBadge, StuckBadge } from './case-parts';
import { caseName, caseNextLine } from './case-words';
import { isOpenCase, type CaseRow } from './schema';
import { usePlaceCases } from './use-cases';

export const CASE_FILTERS = ['open', 'stuck', 'all'] as const;
export type CaseFilter = (typeof CASE_FILTERS)[number];

export function caseHref(caseId: string): string {
  return `/quality/cases/${caseId}`;
}

/** The list's rows under a filter: open ones, the ones waiting too long, or all, as read. */
export function filterCases(rows: readonly CaseRow[], filter: CaseFilter): CaseRow[] {
  switch (filter) {
    case 'open':
      return rows.filter(isOpenCase);
    case 'stuck':
      return rows.filter((row) => row.stuck !== null);
    case 'all':
      return [...rows];
  }
}

/** The case a theme of the place speaks through: its current one, else its latest. */
export function caseOfTheme(rows: readonly CaseRow[], theme: string): CaseRow | undefined {
  const ofTheme = rows.filter((row) => row.theme === theme);
  return ofTheme.find((row) => row.is_current) ?? ofTheme[0];
}

/** The old labels the cases took over (docs/property-cases.md §6): without a case they are history. */
const TAKEN_OVER: ReadonlySet<ThemeState> = new Set(['in_work', 'fixed', 'returned']);

interface ThemeCaseLeadProps {
  theme: string;
  state: ThemeState;
  /** The place's cases; undefined while they are read (the old label stands meanwhile). */
  cases: readonly CaseRow[] | undefined;
  /** The company's start day of the cases; null — not started, and every theme keeps its label. */
  since: string | null | undefined;
}

/**
 * Before a theme's name on the place card: its case's state (to the case's page), or — where the old
 * label spoke of work the cases now follow — «История до запуска»; a theme with one signal says so.
 * A company that has not started the cases sees the labels as they were.
 */
export function ThemeCaseLead({ theme, state, cases, since }: ThemeCaseLeadProps) {
  const { t } = useTranslation();
  if (cases === undefined || since === undefined || since === null) {
    return <StateChip state={state} />;
  }
  const found = caseOfTheme(cases, theme);
  if (found !== undefined) {
    return (
      <HintedLink
        href={caseHref(found.id)}
        hint={t(`panel.quality.cases.stateHint.${found.state}`)}
        aria-label={`${t(`panel.quality.cases.state.${found.state}`)} · ${t('panel.quality.cases.labels.open')}`}
        className="rounded-full focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <CaseStateChip state={found.state} />
      </HintedLink>
    );
  }
  if (TAKEN_OVER.has(state)) {
    return <Badge tone="neutral">{t('panel.quality.cases.state.history')}</Badge>;
  }
  if (state === 'single') {
    return <Badge tone="neutral">{t('panel.quality.cases.state.single')}</Badge>;
  }
  return <StateChip state={state} />;
}

/**
 * A case of the list with nothing to open (owner, 2026-11-29): its state, name and what it waits for,
 * then what exactly, when, how many signals and from what, and the work — who, when, closed or not,
 * with photos or not.
 */
export function CaseItem({ row, showPlace = false }: { row: CaseRow; showPlace?: boolean }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const today = todayIso();
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-lg border p-3 text-sm',
        row.stuck !== null && 'border-tone-critical-border',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <CaseStateChip state={row.state} hinted />
        <h3 className="font-medium break-words">
          <Link href={caseHref(row.id)} className="underline-offset-2 hover:underline">
            {caseName(row, t, language)}
          </Link>
        </h3>
        <StuckBadge row={row} />
        <FewDataBadge row={row} />
        {row.critical ? (
          <Badge tone="critical">{t('panel.quality.cases.labels.critical')}</Badge>
        ) : null}
        {row.returns > 0 ? (
          <Badge tone="overdue">
            {t('panel.quality.cases.labels.returns', { count: row.returns })}
          </Badge>
        ) : null}
        <AreaChip area={row.area} />
      </div>
      <p>{caseNextLine(row, t, language, today)}</p>
      <CaseFacts row={row} showPlace={showPlace} className="text-xs" />
    </li>
  );
}

/**
 * The cases of a place (docs/property-cases.md): each a theme with its state, area, first signal,
 * signals, returns and whether it waits too long — open ones by default, the stuck ones by a filter.
 */
export function PlaceCases({ placeId }: { placeId: number }) {
  const { t } = useTranslation();
  const read = usePlaceCases(placeId);
  const [filter, setFilter] = useState<CaseFilter>('open');
  const title = t('panel.quality.cases.title');

  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <div
          role="group"
          aria-label={t('panel.quality.cases.filter.label')}
          className="flex flex-wrap gap-1"
        >
          {CASE_FILTERS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={filter === option}
              onClick={() => setFilter(option)}
              className={cn(
                'min-h-8 rounded-lg px-3 text-sm ring-1 ring-foreground/15',
                filter === option ? 'bg-muted font-semibold' : 'hover:bg-muted/60',
              )}
            >
              {t(`panel.quality.cases.filter.${option}`)}
            </button>
          ))}
          <Hint
            text={t('panel.quality.cases.filterHint')}
            label={t('panel.quality.cases.filter.label')}
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{t('panel.quality.cases.hint')}</p>
      {read.data === undefined ? (
        read.isError ? (
          <ErrorState message={t('panel.quality.cases.loadError')} error={read.error} />
        ) : (
          <LoadingState>{t('common.loading')}</LoadingState>
        )
      ) : read.data.since === null && read.data.cases.length === 0 ? (
        <EmptyState>{t('panel.quality.cases.empty.off')}</EmptyState>
      ) : (
        (() => {
          const rows = filterCases(read.data.cases, filter);
          return rows.length === 0 ? (
            <EmptyState>{t(`panel.quality.cases.empty.${filter}`)}</EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {rows.map((row) => (
                <CaseItem key={row.id} row={row} />
              ))}
            </ul>
          );
        })()
      )}
    </section>
  );
}
