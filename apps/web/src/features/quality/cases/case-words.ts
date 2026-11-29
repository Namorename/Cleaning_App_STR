import { dayOfInstant, type Language, type Tone } from '@str-ops/shared';

import { formatShortDay } from '@/lib/format-date';

import { formatSignalDay } from '../sources/source-words';

import type { CaseDetail, CaseEvent, CaseLink, CaseRow, CaseState } from './schema';

/** A task someone still holds: a resolved or cancelled one names nobody in work. */
const OPEN_TASK_STATUSES: ReadonlySet<string> = new Set(['open', 'assigned', 'in_progress']);

/**
 * The words of a case, as pure functions of the case and a translator (no React): its name, the
 * line «what next», and each line of its timeline. Days are the company's (Europe/Prague).
 */

type Translate = (key: string, options?: Record<string, unknown>) => string;

const ZONE = 'Europe/Prague';
const MAX_WATCH_DAYS = 60;

/** What asks for an answer stands out; the rest stays quiet. */
export const CASE_STATE_TONE: Readonly<Record<CaseState, Tone>> = {
  new: 'urgent',
  returned: 'overdue',
  in_work: 'inProgress',
  watching: 'assigned',
  resolved: 'done',
  accepted: 'notHappened',
  dismissed: 'cancelled',
};

function dayOf(iso: string): string {
  return dayOfInstant(iso, ZONE);
}

function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + days)).toISOString().slice(0, 10);
}

/** The theme of a case in the reader's language, or its category's name. */
export function caseName(
  row: Pick<CaseRow, 'theme' | 'category_name' | 'category_name_i18n'>,
  t: Translate,
  language: Language,
): string {
  if (row.theme !== null) {
    return t(`panel.quality.themes.${row.theme}`);
  }
  return row.category_name_i18n?.[language] ?? row.category_name ?? '';
}

/** One line under the state: what the case waits for, or how it ended. */
export function caseNextLine(
  row: CaseRow,
  t: Translate,
  language: Language,
  today: string,
): string {
  const short = (day: string) => formatShortDay(day, language);
  switch (row.state) {
    case 'new':
      return t('panel.quality.cases.next.new', {
        count: row.signals,
        first: formatSignalDay(row.first_signal, t, language) ?? short(row.first_signal_on),
      });
    case 'returned':
      return t('panel.quality.cases.next.returned', { returns: row.returns });
    case 'in_work': {
      const date = short(dayOf(row.first_action_at ?? row.opened_at));
      const who = row.work_items.find(
        (task) => task.assignee_name !== null && OPEN_TASK_STATUSES.has(task.status),
      )?.assignee_name;
      return who === undefined || who === null
        ? t('panel.quality.cases.next.inWorkNobody', { date })
        : t('panel.quality.cases.next.in_work', { who, date });
    }
    case 'watching': {
      const needed = row.watch_stays_needed ?? 0;
      const seen = row.watch_stays_seen;
      if (
        row.watch_until !== null &&
        row.watch_until <= today &&
        seen < needed &&
        row.fixed_at !== null
      ) {
        return t('panel.quality.cases.next.watchingDue', {
          seen,
          needed,
          // Sixty days after the fix, or the end of a watch the office extended beyond that.
          latest: short(
            [addDays(dayOf(row.fixed_at), MAX_WATCH_DAYS), row.watch_until].sort().at(-1) ??
              row.watch_until,
          ),
        });
      }
      // A house of many rooms passes more stays than the watch asks: then only the days are left.
      if (seen >= needed) {
        return t('panel.quality.cases.next.watchingStaysDone', {
          until: row.watch_until === null ? '' : short(row.watch_until),
          seen,
          needed,
        });
      }
      return t('panel.quality.cases.next.watching', {
        until: row.watch_until === null ? '' : short(row.watch_until),
        left: Math.max(needed - seen, 0),
        seen,
        needed,
      });
    }
    case 'resolved': {
      const how =
        row.resolved_note === 'manual'
          ? t('panel.quality.cases.next.resolvedManual')
          : row.resolved_note === 'few_stays'
            ? t('panel.quality.cases.next.resolvedFew')
            : row.returns === 0
              ? t('panel.quality.cases.next.resolvedFirst')
              : t('panel.quality.cases.next.resolvedAfter', { count: row.returns });
      const date = row.resolved_at === null ? '' : short(dayOf(row.resolved_at));
      return `${t('panel.quality.cases.next.resolved', { date })} · ${how}`;
    }
    case 'accepted': {
      if (row.review_on !== null && row.review_on <= today) {
        return t('panel.quality.cases.next.acceptedDue', { review: short(row.review_on) });
      }
      return t('panel.quality.cases.next.accepted', {
        reason:
          row.decision_reason === null
            ? ''
            : t(`panel.quality.cases.reasons.${row.decision_reason}`),
        who: row.decided_by_name ?? '',
        date: row.decided_at === null ? '' : short(dayOf(row.decided_at)),
        review: row.review_on === null ? '' : short(row.review_on),
      });
    }
    case 'dismissed':
      return t('panel.quality.cases.next.dismissed', {
        reason:
          row.decision_reason === null
            ? ''
            : t(`panel.quality.cases.reasons.${row.decision_reason}`),
        who: row.decided_by_name ?? '',
        date: row.decided_at === null ? '' : short(dayOf(row.decided_at)),
      });
  }
}

/** Why a case waits too long, in words, or null. */
export function stuckLine(row: Pick<CaseRow, 'stuck'>, t: Translate): string | null {
  const stuck = row.stuck;
  if (stuck === null) {
    return null;
  }
  return t(`panel.quality.cases.stuck.${stuck.reason}`, {
    hours: stuck.hours,
    count: stuck.returns,
  });
}

function str(value: unknown): string | null {
  return typeof value === 'string' ? value : typeof value === 'number' ? String(value) : null;
}

/** What a link is, in a few words: a task by its title, a signal by its kind. */
export function linkWhat(link: CaseLink | undefined, t: Translate): string {
  if (link === undefined) {
    return t('panel.quality.cases.unit.task');
  }
  if (link.problem !== null) {
    return `«${link.problem.title}»`;
  }
  if (link.step !== null) {
    return `${t('panel.quality.cases.link.step')} «${link.step.title}»`;
  }
  return t(`panel.quality.cases.unit.${link.unit}`);
}

/** The link an event speaks of, by the ids in its params. */
export function eventLink(event: CaseEvent, links: readonly CaseLink[]): CaseLink | undefined {
  const problemId = str(event.params.problem_id);
  const stepId = str(event.params.plan_step_id) ?? str(event.params.step_id);
  if (problemId !== null) {
    return links.find((link) => link.problem?.id === problemId);
  }
  if (stepId !== null) {
    return links.find((link) => link.step?.id === stepId);
  }
  return undefined;
}

/** A line of the timeline. */
export function eventLine(
  event: CaseEvent,
  detail: Pick<CaseDetail, 'links'>,
  t: Translate,
  language: Language,
): string {
  const p = event.params;
  const unit = str(p.unit);
  const unitWords = unit === null ? '' : t(`panel.quality.cases.unit.${unit}`);
  const byHand = p.by === 'hand';
  switch (event.kind) {
    case 'opened':
      return t('panel.quality.cases.events.opened', {
        rule: t(`panel.quality.cases.rule.${str(p.rule) ?? 'task'}`),
      });
    case 'signal':
      return t('panel.quality.cases.events.signal', { unit: unitWords });
    case 'returned':
      return t('panel.quality.cases.events.returned', {
        unit: unitWords,
        returns: str(p.returns) ?? '',
      });
    case 'work_linked':
      return t(
        byHand
          ? 'panel.quality.cases.events.work_linked_hand'
          : 'panel.quality.cases.events.work_linked',
        {
          what: linkWhat(eventLink(event, detail.links), t),
        },
      );
    case 'work_unlinked':
      return t(
        byHand
          ? 'panel.quality.cases.events.work_unlinked_hand'
          : 'panel.quality.cases.events.work_unlinked',
        {
          what: linkWhat(eventLink(event, detail.links), t),
        },
      );
    case 'work_assigned':
      return t('panel.quality.cases.events.work_assigned');
    case 'work_cancelled':
      return t('panel.quality.cases.events.work_cancelled');
    case 'fixed': {
      const evidence = str(p.evidence) ?? 'confirmed';
      const photos =
        typeof p.photos === 'number' && p.photos > 0
          ? ` · ${t('panel.quality.cases.events.photos', { count: p.photos })}`
          : '';
      return `${t('panel.quality.cases.events.fixed', { evidence: t(`panel.quality.cases.evidence.${evidence}`) })}${photos}`;
    }
    case 'watch_started': {
      const until = str(p.until);
      const notes = [
        p.doubled === true ? t('panel.quality.cases.events.watch_doubled') : null,
        p.after_return === true ? t('panel.quality.cases.events.watch_after_return') : null,
      ].filter((note): note is string => note !== null);
      const line = t('panel.quality.cases.events.watch_started', {
        days: str(p.days) ?? '',
        stays: str(p.stays) ?? '',
        until: until === null ? '' : formatShortDay(until, language),
      });
      return notes.length === 0 ? line : `${line} · ${notes.join(', ')}`;
    }
    case 'stay_passed':
      return t('panel.quality.cases.events.stay_passed', {
        seen: str(p.seen) ?? '',
        needed: str(p.needed) ?? '',
      });
    case 'watch_extended': {
      const until = str(p.until);
      return p.by === 'hand'
        ? t('panel.quality.cases.events.watch_extended_hand', {
            days: str(p.days) ?? '',
            until: until === null ? '' : formatShortDay(until, language),
          })
        : t('panel.quality.cases.events.watch_extended_stays', {
            seen: str(p.seen) ?? '',
            needed: str(p.needed) ?? '',
          });
    }
    case 'resolved':
      return t(`panel.quality.cases.events.resolved_${str(p.note) ?? 'ok'}`);
    case 'accepted':
      return t('panel.quality.cases.events.accepted', {
        reason: t(`panel.quality.cases.reasons.${str(p.reason) ?? ''}`),
      });
    case 'dismissed':
      return t('panel.quality.cases.events.dismissed', {
        reason: t(`panel.quality.cases.reasons.${str(p.reason) ?? ''}`),
      });
    case 'reopened':
      return t('panel.quality.cases.events.reopened');
    case 'state_set':
      return t('panel.quality.cases.events.state_set', {
        reason: t(`panel.quality.cases.reasons.${str(p.reason) ?? 'automation_wrong'}`),
      });
  }
}

export type CaseStepKey = 'new' | 'in_work' | 'fixed' | 'watching' | 'resolved' | 'returned';
export interface CaseStep {
  readonly key: CaseStepKey;
  readonly status: 'done' | 'now' | 'later';
}

const STEP_ORDER = ['new', 'in_work', 'fixed', 'watching', 'resolved'] as const;
/** Where each state stands on the way; a decided case stands on none of it. */
const STEP_AT: Readonly<Record<CaseState, number | null>> = {
  new: 0,
  returned: 0,
  in_work: 1,
  watching: 3,
  resolved: 4,
  accepted: null,
  dismissed: null,
};

/** The steps a case walks, the current one marked; a return stands after the first step. */
export function caseSteps(row: Pick<CaseRow, 'state' | 'returns'>): CaseStep[] {
  const now = STEP_AT[row.state];
  const steps: CaseStep[] = STEP_ORDER.map((key, index) => ({
    key,
    status: now === null || index > now ? 'later' : index < now ? 'done' : 'now',
  }));
  if (row.returns === 0) {
    return steps;
  }
  const back = row.state === 'returned';
  return [
    { key: 'new', status: back ? 'done' : steps[0].status },
    { key: 'returned', status: back ? 'now' : now === null ? 'later' : 'done' },
    ...steps.slice(1),
  ];
}
