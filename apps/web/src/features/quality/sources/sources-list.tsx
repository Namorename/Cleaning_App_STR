'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { EmptyState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { NativeSelect } from '@/components/ui/native-select';
import { TextFromPms } from '@/features/guest-signals/text-from-pms';
import { writeTasksAddress } from '@/features/tasks/address';
import { EMPTY_FILTERS, tabOf, type Task } from '@/features/tasks/schema';
import { formatShortDay, todayIso } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';
import { cn } from '@/lib/utils';

import type { SourceKind, SourceLayer, SourceRow } from './schema';
import {
  aspectsWords,
  channelCounts,
  companyDay,
  filterSources,
  formatOn,
  kindCounts,
  kindHintKey,
  kindWords,
  layerSources,
  whatExactly,
  type SourceFilter,
} from './source-words';

const KIND_ORDER: readonly SourceKind[] = ['review', 'message', 'task', 'comment', 'step'];

/**
 * «Уборки» on the day of a cleaning at its place, on the tab the list puts it in (tabOf): the panel
 * opens a cleaning from that list. A cancelled one is shown only with the cancelled ones on.
 */
export function cleaningHref(
  day: string,
  placeName: string | null | undefined,
  status: string,
  today: string = todayIso(),
): string {
  const query = writeTasksAddress({
    tab: tabOf({ status: status as Task['status'], scheduled_date: day }, today),
    filters: {
      ...EMPTY_FILTERS,
      query: placeName ?? '',
      dateFrom: day,
      dateTo: day,
      showCancelled: status === 'cancelled',
    },
  });
  return query === '' ? '/tasks' : `/tasks?${query}`;
}

function TaskLine({ task }: { task: NonNullable<SourceRow['task']> }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const done = task.status === 'resolved';
  return (
    <p className="text-sm break-words">
      <span className="text-muted-foreground">{t('panel.quality.sources.task')}: </span>
      <Link
        href={`/problems/${task.id}`}
        className="font-medium underline-offset-2 hover:underline"
      >
        {task.title}
      </Link>
      <span className="text-muted-foreground">
        {' · '}
        {formatShortDay(companyDay(task.created_at), language)}
        {' · '}
        {t(`problems.statuses.${task.status}`, { defaultValue: task.status })}
        {task.assignee_name === null
          ? null
          : ` · ${t('panel.quality.sources.taskBy', { name: task.assignee_name })}`}
        {task.done_by_name === null
          ? null
          : ` · ${t('panel.quality.sources.taskDone', { name: task.done_by_name })}`}
        {done
          ? ` · ${
              task.photos > 0
                ? t('panel.quality.sources.photos', { count: task.photos })
                : t('panel.quality.sources.noPhotos')
            }`
          : null}
      </span>
    </p>
  );
}

function CleaningLine({ row }: { row: SourceRow }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const cleaning = row.cleaning;
  if (cleaning === null || cleaning === undefined) {
    return null;
  }
  const day = formatShortDay(cleaning.scheduled_date, language);
  return (
    <p className="text-sm">
      <Link
        href={cleaningHref(cleaning.scheduled_date, row.property_name, cleaning.status)}
        className="underline-offset-2 hover:underline"
      >
        {row.kind === 'comment'
          ? t('panel.quality.sources.cleaning', { day })
          : t('panel.quality.sources.cleaningBefore', { day })}
      </Link>
      <span className="text-muted-foreground">
        {' · '}
        {t(`panel.tasks.statuses.${cleaning.status}`, { defaultValue: cleaning.status })}
      </span>
    </p>
  );
}

function StepLine({ step }: { step: NonNullable<SourceRow['step']> }) {
  const { t } = useTranslation();
  const language = useLanguage();
  return (
    <p className="text-sm break-words">
      <span className="text-muted-foreground">
        {t('panel.quality.sources.step')} · {t(`panel.plans.kinds.${step.kind}`)}:{' '}
      </span>
      <Link
        href={`/quality/plans/${step.plan_id}`}
        className="font-medium underline-offset-2 hover:underline"
      >
        {step.title_i18n?.[language] ?? step.title}
      </Link>
      <span className="text-muted-foreground">
        {' · '}
        {step.assignee_name ?? t('panel.quality.cases.plan.nobody')}
        {step.due_on === null
          ? null
          : ` · ${t('panel.quality.sources.stepDue', { day: formatShortDay(step.due_on, language) })}`}
        {' · '}
        {step.launched_at === null
          ? t('panel.quality.cases.plan.notLaunched')
          : t('panel.quality.cases.plan.launched', {
              day: formatShortDay(companyDay(step.launched_at), language),
            })}
      </span>
    </p>
  );
}

interface SourceItemProps {
  row: SourceRow;
  showPlace: boolean;
  action?: (row: SourceRow) => ReactNode;
}

function SourceItem({ row, showPlace, action }: SourceItemProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const details = [
    ...whatExactly(row, t, language),
    aspectsWords(row.aspects, t),
    row.rating === null || row.rating === undefined
      ? null
      : t('panel.quality.sources.rating', { rating: row.rating }),
  ].filter((part): part is string => part !== null);
  const excluded = row.link?.excluded === true;
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-1 rounded-lg border p-3 text-sm',
        excluded && 'bg-muted/40 text-muted-foreground',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Hint text={t(kindHintKey(row))} className="font-medium">
          {kindWords(row, t)}
        </Hint>
        {row.channel === null || row.channel === undefined ? null : (
          <span>{t(`panel.guests.channel.${row.channel}`, { defaultValue: row.channel })}</span>
        )}
        <time dateTime={row.on} className="text-muted-foreground tabular-nums">
          {formatOn(row.on, row.precision, t, language)}
        </time>
        {showPlace && row.property_name ? (
          <Link href={`/quality/${row.property_id}`} className="underline-offset-2 hover:underline">
            {row.property_name}
          </Link>
        ) : null}
        {row.severity === 'high' ? (
          <Badge tone="urgent">{t('panel.quality.sources.urgent')}</Badge>
        ) : null}
        {row.critical === true ? (
          <Badge tone="critical">{t('panel.quality.sources.critical')}</Badge>
        ) : null}
        {row.link?.caused_return === true ? (
          <Badge tone="overdue">{t('panel.quality.sources.causedReturn')}</Badge>
        ) : null}
        {row.link?.source === 'manual' ? (
          <span className="text-xs text-muted-foreground">
            {excluded ? t('panel.quality.sources.excluded') : t('panel.quality.sources.byHand')}
          </span>
        ) : null}
      </div>
      {details.length === 0 ? null : (
        <p className="text-muted-foreground break-words">{details.join(' · ')}</p>
      )}
      {row.task === null || row.task === undefined ? null : <TaskLine task={row.task} />}
      <CleaningLine row={row} />
      {row.step === null || row.step === undefined ? null : <StepLine step={row.step} />}
      {row.kind === 'review' && row.signal_id ? <TextFromPms signalId={row.signal_id} /> : null}
      {action === undefined ? null : action(row)}
    </li>
  );
}

interface FiltersProps {
  rows: readonly SourceRow[];
  filter: SourceFilter;
  onChange: (next: SourceFilter) => void;
}

function Filters({ rows, filter, onChange }: FiltersProps) {
  const { t } = useTranslation();
  const counts = kindCounts(rows);
  const channels = channelCounts(rows);
  const kinds = KIND_ORDER.filter((kind) => counts.has(kind));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label={t('panel.quality.sources.filters.kind')}
        className="flex flex-wrap gap-1"
      >
        {[null, ...kinds].map((kind) => {
          const pressed = filter.kind === kind;
          const label =
            kind === null
              ? `${t('panel.quality.sources.kind.all')} (${rows.length})`
              : `${t(`panel.quality.sources.kind.${kind}`)} (${counts.get(kind) ?? 0})`;
          return (
            <button
              key={kind ?? 'all'}
              type="button"
              aria-pressed={pressed}
              onClick={() => onChange({ ...filter, kind })}
              className={cn(
                'min-h-8 rounded-lg px-3 text-sm ring-1 ring-foreground/15',
                pressed ? 'bg-muted font-semibold' : 'hover:bg-muted/60',
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      {channels.length === 0 ? null : (
        <NativeSelect
          aria-label={t('panel.quality.sources.filters.channel')}
          className="h-8"
          value={filter.channel ?? ''}
          onChange={(event) => onChange({ ...filter, channel: event.target.value || null })}
        >
          <option value="">{t('panel.quality.sources.filters.allChannels')}</option>
          {channels.map(([channel, count]) => (
            <option key={channel} value={channel}>
              {t(`panel.guests.channel.${channel}`, { defaultValue: channel })} ({count})
            </option>
          ))}
        </NativeSelect>
      )}
      <Hint
        text={t('panel.quality.sources.filters.hint')}
        label={t('panel.quality.sources.title')}
      />
    </div>
  );
}

interface SourcesListProps {
  rows: readonly SourceRow[];
  /** All there are, when the rows are the newest of more. */
  total?: number;
  /** Across places: each row names its place. */
  showPlace?: boolean;
  /** The kind a link asked for. */
  initialKind?: SourceKind | null;
  /** The layer a number of a theme line asked for («3 жалобы», «2 находки»): its rows alone. */
  initialLayer?: SourceLayer | null;
  /** What the page does with a row (a case unlinks a task). */
  action?: (row: SourceRow) => ReactNode;
  title?: string;
}

/**
 * «Источники» (owner, 2026-11-29): the same list for a case, a theme at a place and a theme across the
 * portfolio. Newest first; by kind and channel; each row with its day as exactly as it is kept, what
 * exactly it is about, its scores, and links to our task, cleaning or plan step; a review's own words
 * are read from Hostaway on the button and kept nowhere.
 */
export function SourcesList({
  rows,
  total,
  showPlace = false,
  initialKind = null,
  initialLayer = null,
  action,
  title,
}: SourcesListProps) {
  const { t } = useTranslation();
  const heading = title ?? t('panel.quality.sources.title');
  const [filter, setFilter] = useState<SourceFilter>({ kind: initialKind, channel: null });
  const [layer, setLayer] = useState<SourceLayer | null>(initialLayer);
  const inLayer = layerSources(rows, layer);
  const shown = filterSources(inLayer, filter);
  return (
    <section
      id="sources"
      aria-label={heading}
      className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">{heading}</h2>
        <Hint text={t('panel.quality.sources.hint')} label={heading} />
        <span className="text-sm text-muted-foreground">
          {t('panel.quality.sources.count', { count: total ?? rows.length })}
        </span>
      </div>
      {rows.length === 0 ? (
        <EmptyState>{t('panel.quality.sources.empty')}</EmptyState>
      ) : (
        <>
          {layer === null ? null : (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span>
                {t(`panel.quality.sources.layerOnly.${layer}`, { count: inLayer.length })}
              </span>
              <button
                type="button"
                onClick={() => setLayer(null)}
                className="min-h-8 rounded-lg px-3 ring-1 ring-foreground/15 hover:bg-muted/60"
              >
                {t('panel.quality.sources.layerAll', { count: rows.length })}
              </button>
            </p>
          )}
          <Filters rows={inLayer} filter={filter} onChange={setFilter} />
          {total !== undefined && total > rows.length ? (
            <p className="text-xs text-muted-foreground">
              {t('panel.quality.sources.shown', { shown: rows.length, total })}
            </p>
          ) : null}
          {shown.length === 0 ? (
            <EmptyState>{t('panel.quality.sources.emptyFilter')}</EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {shown.map((row) => (
                <SourceItem key={row.id} row={row} showPlace={showPlace} action={action} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
