'use client';

import { dayOfInstant, type Language, type Tone } from '@str-ops/shared';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';
import { TONE_BADGE, TONE_MARK_BG } from '@/lib/design/tone-classes';
import { formatDateTime, formatDay } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';
import { cn } from '@/lib/utils';

import { CASE_STATE_TONE, caseSteps, eventLine, stuckLine } from './case-words';
import type { CaseDetail, CaseEvent, CaseRow, CaseState } from './schema';

/** A case's state as a chip: its tone and its word, never the colour alone. */
export function CaseStateChip({ state }: { state: CaseState }) {
  const { t } = useTranslation();
  return <Badge tone={CASE_STATE_TONE[state]}>{t(`panel.quality.cases.state.${state}`)}</Badge>;
}

/** «Зависший» and why, or nothing. */
export function StuckBadge({ row }: { row: Pick<CaseRow, 'stuck'> }) {
  const { t } = useTranslation();
  const why = stuckLine(row, t);
  if (why === null) {
    return null;
  }
  return (
    <Badge tone="critical" title={why}>
      {t('panel.quality.cases.labels.stuck')}
      <span className="sr-only">: {why}</span>
    </Badge>
  );
}

/** The way a case walks: new, in work, fixed, on watch, resolved; a return as a step of its own. */
export function CaseStepsLine({ row }: { row: Pick<CaseRow, 'state' | 'returns'> }) {
  const { t } = useTranslation();
  const steps = caseSteps(row);
  return (
    <ol
      aria-label={t('panel.quality.cases.labels.journal')}
      className="flex flex-wrap items-center gap-1 text-xs"
    >
      {steps.map((step, index) => (
        <li key={`${step.key}-${index}`} className="flex items-center gap-1">
          {index === 0 ? null : (
            <span aria-hidden="true" className="text-muted-foreground">
              →
            </span>
          )}
          <span
            aria-current={step.status === 'now' ? 'step' : undefined}
            className={cn(
              'rounded-full px-2 py-0.5',
              step.status === 'now' && 'bg-muted font-semibold text-foreground',
              step.status === 'done' && 'text-foreground',
              step.status === 'later' && 'text-muted-foreground',
              step.key === 'returned' && TONE_BADGE.overdue,
            )}
          >
            {t(`panel.quality.cases.steps.${step.key}`)}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The tone of a line of the timeline: what kind of moment it was. */
const EVENT_TONE: Readonly<Partial<Record<CaseEvent['kind'], Tone>>> = {
  opened: 'urgent',
  signal: 'today',
  returned: 'overdue',
  work_linked: 'assigned',
  work_assigned: 'inProgress',
  fixed: 'done',
  resolved: 'done',
  accepted: 'notHappened',
  dismissed: 'cancelled',
};

/**
 * The timeline of a case, oldest first: what was said, what was done and by whom, the watch and how
 * it ended. Words only of codes and numbers — no guest's text; a loaded line says so.
 */
/** Units known to the day only: a review's time is cut, so its line names the day it speaks of. */
const DAY_ONLY_UNITS: ReadonlySet<string> = new Set(['review', 'score']);

function EventTime({ event, language }: { event: CaseEvent; language: Language }) {
  const unit = typeof event.params.unit === 'string' ? event.params.unit : null;
  const day = typeof event.params.day === 'string' ? event.params.day : null;
  if (unit !== null && DAY_ONLY_UNITS.has(unit) && day !== null) {
    return <time dateTime={day}>{formatDay(day, language)}</time>;
  }
  return <time dateTime={event.at}>{formatDateTime(event.at, language)}</time>;
}

export function CaseTimeline({ detail }: { detail: CaseDetail }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <ol className="flex flex-col">
      {detail.events.map((event) => (
        <li key={event.id} className="grid grid-cols-[1rem_minmax(0,1fr)] gap-x-3 pb-3 last:pb-0">
          <span aria-hidden="true" className="relative flex justify-center">
            <span className="absolute top-0 bottom-0 w-px bg-border" />
            <span
              className={cn(
                'relative mt-1.5 size-2.5 rounded-full ring-2 ring-card',
                TONE_MARK_BG[EVENT_TONE[event.kind] ?? 'neutral'],
              )}
            />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm break-words">{eventLine(event, detail, t, language)}</p>
            <p className="text-xs text-muted-foreground">
              <EventTime event={event} language={language} />
              {event.actor_name === null ? null : ` · ${event.actor_name}`}
              {event.backfill ? ` · ${t('panel.quality.cases.events.loaded')}` : null}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The day a case's first signal speaks of, as the list and the page show it. */
export function firstSignalDay(row: Pick<CaseRow, 'first_signal_on'>): string {
  return row.first_signal_on;
}

/** The day of a moment, the company's. */
export function caseDay(iso: string): string {
  return dayOfInstant(iso, 'Europe/Prague');
}
