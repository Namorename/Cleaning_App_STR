'use client';

import type { Language } from '@str-ops/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { formatShortDay } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';
import { cn } from '@/lib/utils';

import { companyDay, formatSignalDay } from '../sources/source-words';

import { caseName } from './case-words';
import type { CaseRow } from './schema';

type Translate = (key: string, options?: Record<string, unknown>) => string;

const KINDS = ['review', 'score', 'message', 'task', 'comment'] as const;
/** The newest tasks a case answers with (property_case_row.work_items). */
const WORK_SHOWN = 5;

/** What exactly: the theme, the readers' subjects, the catalogue's categories. */
export function caseWhat(row: CaseRow, t: Translate, language: Language): string {
  const subjects = (row.detail?.subjects ?? []).map((subject) =>
    t(`panel.guests.subject.${subject}`, { defaultValue: subject }),
  );
  const categories = (row.detail?.categories ?? []).map(
    (category) => category.name_i18n?.[language] ?? category.name,
  );
  return [caseName(row, t, language), ...subjects, ...categories]
    .filter((part, index, all) => part !== '' && all.indexOf(part) === index)
    .join(' · ');
}

/** Signals by kind: «отзывы 1 · сообщения 9». */
export function signalKinds(row: CaseRow, t: Translate): string {
  const byKind = row.by_kind;
  if (byKind === undefined) {
    return String(row.signals);
  }
  const parts = KINDS.filter((kind) => byKind[kind] > 0).map((kind) =>
    t(`panel.quality.cases.facts.kinds.${kind}`, { count: byKind[kind] }),
  );
  return parts.length === 0 ? String(row.signals) : `${row.signals}: ${parts.join(' · ')}`;
}

function WorkLines({ row }: { row: CaseRow }) {
  const { t } = useTranslation();
  const language = useLanguage();
  if (row.work_items.length === 0) {
    return <span className="text-muted-foreground">{t('panel.quality.cases.facts.noWork')}</span>;
  }
  const more = row.work - Math.min(row.work_items.length, WORK_SHOWN);
  return (
    <ul className="flex flex-col gap-0.5">
      {row.work_items.map((task) => {
        const closed = task.status === 'resolved';
        const people = [
          task.assignee_name === null
            ? null
            : t('panel.quality.sources.taskBy', { name: task.assignee_name }),
          task.done_by_name === null
            ? null
            : t('panel.quality.sources.taskDone', { name: task.done_by_name }),
        ].filter((part): part is string => part !== null);
        return (
          <li key={task.id} className="break-words">
            <Link href={`/problems/${task.id}`} className="underline-offset-2 hover:underline">
              {task.title}
            </Link>
            <span className="text-muted-foreground">
              {' · '}
              {formatShortDay(companyDay(task.created_at), language)}
              {' · '}
              {t(`problems.statuses.${task.status}`, { defaultValue: task.status })}
              {closed && task.resolved_at !== null
                ? ` ${formatShortDay(companyDay(task.resolved_at), language)}`
                : null}
              {people.length === 0 ? null : ` · ${people.join(' · ')}`}
              {closed
                ? ` · ${
                    task.photos > 0
                      ? t('panel.quality.sources.photos', { count: task.photos })
                      : t('panel.quality.sources.noPhotos')
                  }`
                : null}
            </span>
          </li>
        );
      })}
      {more > 0 ? (
        <li className="text-muted-foreground">
          {t('panel.quality.cases.facts.more', { count: more })}
        </li>
      ) : null}
    </ul>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

interface CaseFactsProps {
  row: CaseRow;
  /** On the place's own card the place goes without saying. */
  showPlace?: boolean;
  className?: string;
}

/**
 * What is known of a case, with nothing to open (owner, 2026-11-29): what exactly, where, when (the
 * first and last signal, as exactly as each is kept), how many signals and from what, and what was done
 * — who, when, closed or not, with photos or without. No advice: the facts alone.
 */
export function CaseFacts({ row, showPlace = true, className }: CaseFactsProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const first =
    formatSignalDay(row.first_signal, t, language) ?? formatShortDay(row.first_signal_on, language);
  const last = formatSignalDay(row.last_signal, t, language) ?? first;
  const rooms = (row.detail?.rooms ?? []).map((room) => room.name);
  return (
    <dl
      aria-label={t('panel.quality.cases.facts.label')}
      className={cn('flex flex-col gap-1 text-sm', className)}
    >
      <Fact label={t('panel.quality.cases.facts.what')}>{caseWhat(row, t, language)}</Fact>
      {showPlace || rooms.length > 0 ? (
        <Fact label={t('panel.quality.cases.facts.where')}>
          {showPlace ? (
            <Link href={`/quality/${row.family_id}`} className="underline-offset-2 hover:underline">
              {row.place_name ?? t('panel.quality.cases.labels.place')}
            </Link>
          ) : null}
          {rooms.length === 0 ? null : (
            <span className="text-muted-foreground">
              {showPlace ? ' · ' : ''}
              {rooms.join(', ')}
            </span>
          )}
        </Fact>
      ) : null}
      <Fact label={t('panel.quality.cases.facts.when')}>
        {t('panel.quality.cases.facts.firstLast', { first, last })}
      </Fact>
      <Fact label={t('panel.quality.cases.facts.signals')}>{signalKinds(row, t)}</Fact>
      <Fact label={t('panel.quality.cases.facts.work')}>
        <WorkLines row={row} />
      </Fact>
    </dl>
  );
}
