'use client';

import type { ProblemLevel } from '@str-ops/shared';
import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PageHeader } from '@/components/page-header';
import { ErrorState, LoadingState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { formatShortDay, todayIso } from '@/lib/format-date';
import { serverErrorText } from '@/lib/server-error';
import { useLanguage } from '@/lib/use-language';

import { SourcesList } from '../sources/sources-list';
import type { SourceRow } from '../sources/schema';

import { CaseFacts } from './case-facts';
import {
  AreaChip,
  CaseStateChip,
  CaseStepsLine,
  CaseTimeline,
  FewDataBadge,
  StuckBadge,
  caseDay,
} from './case-parts';
import { CasePlans } from './case-plan';
import { CaseTaskDialog } from './case-task-dialog';
import { caseName, caseNextLine } from './case-words';
import {
  ACCEPT_REASONS,
  DISMISS_REASONS,
  type CaseDecision,
  type CaseDetail,
  type CaseReason,
} from './schema';
import { useCaseDetail, useDecideCase, useLinkCaseProblem } from './use-cases';

const DEFAULT_EXTEND_DAYS = 7;
const MAX_EXTEND_DAYS = 60;

/** The day after a day: the server takes a review day only after today. */
function nextDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
}

/** What the page does: one busy state and one error for every action on it. */
interface PageWrites {
  readonly busy: boolean;
  readonly failure: ReturnType<typeof serverErrorText> | null;
  readonly decide: (decision: CaseDecision, onSuccess?: () => void) => void;
  readonly link: (problemId: string, link: boolean, onSuccess?: () => void) => void;
}

function usePageWrites(caseId: string): PageWrites {
  const decide = useDecideCase(caseId);
  const linkProblem = useLinkCaseProblem(caseId);
  const failure = decide.isError
    ? serverErrorText(decide.error)
    : linkProblem.isError
      ? serverErrorText(linkProblem.error)
      : null;
  return {
    busy: decide.isPending || linkProblem.isPending,
    failure,
    // Each action clears the other's error: the alert speaks of the last action only.
    decide: (decision, onSuccess) => {
      linkProblem.reset();
      decide.mutate(decision, { onSuccess });
    },
    link: (problemId, link, onSuccess) => {
      decide.reset();
      linkProblem.mutate({ problemId, link }, { onSuccess });
    },
  };
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function LinkTask({ detail, writes }: { detail: CaseDetail; writes: PageWrites }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [problemId, setProblemId] = useState('');
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        {t('panel.quality.cases.link.select')}
        <NativeSelect
          value={problemId}
          onChange={(event) => setProblemId(event.target.value)}
          disabled={writes.busy}
        >
          <option value="">
            {detail.linkable.length === 0 ? t('panel.quality.cases.link.none') : '—'}
          </option>
          {detail.linkable.map((item) => (
            <option key={item.id} value={item.id}>
              {[
                item.title,
                formatShortDay(caseDay(item.created_at), language),
                t(`problems.statuses.${item.status}`),
              ].join(' · ')}
            </option>
          ))}
        </NativeSelect>
      </label>
      <Button
        type="button"
        variant="outline"
        disabled={writes.busy || problemId === ''}
        onClick={() => writes.link(problemId, true, () => setProblemId(''))}
      >
        {t('panel.quality.cases.link.link')}
      </Button>
    </div>
  );
}

function ReasonPick({
  label,
  reasons,
  value,
  onChange,
  busy,
}: {
  label: string;
  reasons: readonly CaseReason[];
  value: CaseReason;
  onChange: (reason: CaseReason) => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  return (
    <label className="flex flex-col gap-1 text-sm">
      {t('panel.quality.cases.actions.reason')}
      <NativeSelect
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as CaseReason)}
        disabled={busy}
      >
        {reasons.map((reason) => (
          <option key={reason} value={reason}>
            {t(`panel.quality.cases.reasons.${reason}`)}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}

function Decisions({ writes }: { writes: PageWrites }) {
  const { t } = useTranslation();
  const [acceptReason, setAcceptReason] = useState<CaseReason>(ACCEPT_REASONS[0]);
  const [reviewOn, setReviewOn] = useState('');
  const [dismissReason, setDismissReason] = useState<CaseReason>(DISMISS_REASONS[0]);
  const accept = t('panel.quality.cases.actions.accept');
  const dismiss = t('panel.quality.cases.actions.dismiss');
  const reason = t('panel.quality.cases.actions.reason');
  return (
    <>
      <div className="flex flex-wrap items-end gap-2">
        <ReasonPick
          label={`${accept}: ${reason}`}
          reasons={ACCEPT_REASONS}
          value={acceptReason}
          onChange={setAcceptReason}
          busy={writes.busy}
        />
        <label className="flex flex-col gap-1 text-sm">
          {t('panel.quality.cases.actions.reviewOn')}
          <Input
            type="date"
            value={reviewOn}
            min={nextDay(todayIso())}
            onChange={(event) => setReviewOn(event.target.value)}
            disabled={writes.busy}
          />
        </label>
        <Button
          type="button"
          variant="outline"
          disabled={writes.busy}
          onClick={() =>
            writes.decide({
              action: 'accept',
              reason: acceptReason,
              reviewOn: reviewOn === '' ? undefined : reviewOn,
            })
          }
        >
          {accept}
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <ReasonPick
          label={`${dismiss}: ${reason}`}
          reasons={DISMISS_REASONS}
          value={dismissReason}
          onChange={setDismissReason}
          busy={writes.busy}
        />
        <Button
          type="button"
          variant="outline"
          disabled={writes.busy}
          onClick={() => writes.decide({ action: 'dismiss', reason: dismissReason })}
        >
          {dismiss}
        </Button>
      </div>
    </>
  );
}

function Extend({ writes }: { writes: PageWrites }) {
  const { t } = useTranslation();
  const [days, setDays] = useState(String(DEFAULT_EXTEND_DAYS));
  const count = Number(days);
  const isValid = Number.isInteger(count) && count >= 1 && count <= MAX_EXTEND_DAYS;
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1 text-sm">
        {t('panel.quality.cases.actions.days')}
        <Input
          type="number"
          min={1}
          max={MAX_EXTEND_DAYS}
          step={1}
          value={days}
          onChange={(event) => setDays(event.target.value)}
          disabled={writes.busy}
          className="w-24"
        />
      </label>
      <Button
        type="button"
        variant="outline"
        disabled={writes.busy || !isValid}
        onClick={() => writes.decide({ action: 'extend', days: count })}
      >
        {t('panel.quality.cases.actions.extend')}
      </Button>
    </div>
  );
}

type Asked = 'reopen' | 'resolve';

/** Bringing back and resolving by hand change the count of returns: each asks once more. */
function StateMoves({ detail, writes }: { detail: CaseDetail; writes: PageWrites }) {
  const { t } = useTranslation();
  const [asked, setAsked] = useState<Asked | null>(null);
  const decided = detail.state === 'accepted' || detail.state === 'dismissed';
  const canReopen = decided || detail.state === 'watching' || detail.state === 'resolved';
  const canResolve = ['new', 'returned', 'in_work', 'watching'].includes(detail.state);
  const countsAsReturn = detail.state === 'watching' || detail.state === 'resolved';
  if (asked !== null) {
    const question =
      asked === 'reopen'
        ? [
            t('panel.quality.cases.actions.reopenAsk'),
            countsAsReturn ? t('panel.quality.cases.actions.reopenReturn') : null,
          ]
            .filter(Boolean)
            .join(' ')
        : t('panel.quality.cases.actions.resolveAsk');
    return (
      <div
        role="group"
        aria-label={question}
        className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3"
      >
        <p className="text-sm">{question}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={writes.busy}
            onClick={() => {
              setAsked(null);
              writes.decide(
                asked === 'reopen'
                  ? { action: 'reopen' }
                  : { action: 'resolve', reason: 'automation_wrong' },
              );
            }}
          >
            {t('panel.quality.cases.actions.confirm')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setAsked(null)}>
            {t('panel.quality.cases.actions.cancel')}
          </Button>
        </div>
      </div>
    );
  }
  if (!canReopen && !canResolve) {
    return null;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {canReopen ? (
        <Button
          type="button"
          variant="outline"
          disabled={writes.busy}
          onClick={() => setAsked('reopen')}
        >
          {t('panel.quality.cases.actions.reopen')}
        </Button>
      ) : null}
      {canResolve ? (
        <Button
          type="button"
          variant="ghost"
          disabled={writes.busy}
          onClick={() => setAsked('resolve')}
        >
          {t('panel.quality.cases.actions.resolve')}
        </Button>
      ) : null}
    </div>
  );
}

function OfficeNote({ detail, writes }: { detail: CaseDetail; writes: PageWrites }) {
  const { t } = useTranslation();
  const hintId = useId();
  const saved = detail.office_note ?? '';
  const [note, setNote] = useState(saved);
  return (
    <div className="flex flex-col gap-1">
      <label className="flex flex-col gap-1 text-sm">
        {t('panel.quality.cases.labels.note')}
        <Textarea
          value={note}
          maxLength={2000}
          aria-describedby={hintId}
          onChange={(event) => setNote(event.target.value)}
          disabled={writes.busy}
        />
      </label>
      <span id={hintId} className="text-xs text-muted-foreground">
        {t('panel.quality.cases.labels.noteHint')}
      </span>
      <div>
        <Button
          type="button"
          variant="outline"
          // The server keeps the note trimmed: spaces alone are no change.
          disabled={writes.busy || note.trim() === saved}
          onClick={() => writes.decide({ action: 'note', note })}
        >
          {t('panel.quality.cases.labels.noteSave')}
        </Button>
      </div>
    </div>
  );
}

function Actions({ detail, writes }: { detail: CaseDetail; writes: PageWrites }) {
  const { t } = useTranslation();
  const decided = detail.state === 'accepted' || detail.state === 'dismissed';
  const failure = writes.failure;
  return (
    <Panel title={t('panel.quality.cases.labels.actions')}>
      <LinkTask detail={detail} writes={writes} />
      {decided ? null : <Decisions writes={writes} />}
      {detail.state === 'watching' ? <Extend writes={writes} /> : null}
      <StateMoves detail={detail} writes={writes} />
      <OfficeNote detail={detail} writes={writes} />
      {failure === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {t('panel.quality.cases.actions.failed')}: {failure.text}
          {failure.detail === null ? null : <span className="block text-xs">{failure.detail}</span>}
        </p>
      )}
    </Panel>
  );
}

/** «Отвязать» on a task the case holds: the night never links it back. */
function UnlinkButton({ row, writes }: { row: SourceRow; writes: PageWrites }) {
  const { t } = useTranslation();
  const task = row.task;
  if (row.kind !== 'task' || task === null || task === undefined || row.link?.excluded !== false) {
    return null;
  }
  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        disabled={writes.busy}
        aria-label={`${t('panel.quality.cases.link.unlink')}: ${task.title}`}
        onClick={() => writes.link(task.id, false)}
      >
        {t('panel.quality.cases.link.unlink')}
      </Button>
    </div>
  );
}

/** The urgency a task made from the case starts with: the case's own. */
function levelOf(detail: Pick<CaseDetail, 'severity' | 'critical'>): ProblemLevel {
  return detail.critical ? 'critical' : detail.severity;
}

/**
 * One case (docs/property-cases.md §6 and §12, the layout of docs/design/property-health/case.html):
 * its state and what it waits for, the steps it walked, what is known of it with nothing to open, its
 * sources, its plan, its timeline and the office's actions — a task made from it among them. The office
 * only (the read refuses anyone else).
 */
export function CaseView({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const read = useCaseDetail(caseId);
  const writes = usePageWrites(caseId);
  const [isTaskOpen, setTaskOpen] = useState(false);
  const fallbackBack = { href: '/quality', label: t('panel.nav.quality') };

  // A failed read again in the background keeps the page (and an unsaved note) on screen.
  if (read.data === undefined) {
    return read.isError ? (
      <ErrorState message={t('panel.quality.cases.loadError')} error={read.error} />
    ) : (
      <LoadingState>{t('common.loading')}</LoadingState>
    );
  }
  if (read.data === null) {
    return <PageHeader back={fallbackBack} title={t('panel.quality.cases.notFound')} />;
  }
  const detail = read.data;
  const back = {
    href: `/quality/${detail.family_id}`,
    label: detail.place_name ?? t('panel.quality.cases.labels.place'),
  };
  const name = caseName(detail, t, language);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        back={back}
        title={name}
        description={detail.place_name ?? undefined}
        actions={
          detail.is_current ? (
            <Button type="button" onClick={() => setTaskOpen(true)}>
              {t('panel.quality.cases.task.create')}
            </Button>
          ) : undefined
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <CaseStateChip state={detail.state} hinted />
        {detail.returns > 0 ? (
          <Badge tone="overdue">
            {t('panel.quality.cases.labels.returns', { count: detail.returns })}
          </Badge>
        ) : null}
        {detail.critical ? (
          <Badge tone="critical">{t('panel.quality.cases.labels.critical')}</Badge>
        ) : null}
        <AreaChip area={detail.area} />
        <StuckBadge row={detail} />
        <FewDataBadge row={detail} />
      </div>
      <p className="text-sm">{caseNextLine(detail, t, language, todayIso())}</p>
      <CaseStepsLine row={detail} />
      <section
        aria-label={t('panel.quality.cases.facts.label')}
        className="rounded-xl bg-card p-4 ring-1 ring-foreground/10"
      >
        <CaseFacts row={detail} />
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <SourcesList
            rows={detail.sources}
            action={(row) => <UnlinkButton row={row} writes={writes} />}
          />
          <Panel title={t('panel.quality.cases.labels.journal')}>
            <CaseTimeline detail={detail} />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <CasePlans plans={detail.plans} />
          {/* Keyed by the case: another case's page starts with clean forms. */}
          <Actions key={detail.id} detail={detail} writes={writes} />
        </div>
      </div>
      {isTaskOpen ? (
        <CaseTaskDialog
          caseId={detail.id}
          initialTitle={name}
          initialLevel={levelOf(detail)}
          byCategory={detail.category_id !== null}
          onClose={() => setTaskOpen(false)}
        />
      ) : null}
    </div>
  );
}
