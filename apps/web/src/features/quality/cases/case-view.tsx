'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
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

import { CaseStateChip, CaseStepsLine, CaseTimeline, StuckBadge } from './case-parts';
import { caseName, caseNextLine } from './case-words';
import {
  ACCEPT_REASONS,
  DISMISS_REASONS,
  type CaseDecision,
  type CaseDetail,
  type CaseLink,
  type CaseReason,
} from './schema';
import { useCaseDetail, useDecideCase, useLinkCaseProblem } from './use-cases';

const DEFAULT_EXTEND_DAYS = 7;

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

function LinkLine({
  link,
  onUnlink,
  busy,
}: {
  link: CaseLink;
  onUnlink: () => void;
  busy: boolean;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const day = link.day === null ? null : formatShortDay(link.day, language);
  let what: ReactNode;
  if (link.problem !== null) {
    const done =
      link.problem.done_by_name === null
        ? null
        : t('panel.quality.cases.link.doneBy', { name: link.problem.done_by_name });
    what = (
      <>
        <Link
          href={`/problems/${link.problem.id}`}
          className="font-medium underline-offset-2 hover:underline"
        >
          {link.problem.title}
        </Link>
        <span className="text-muted-foreground">
          {' · '}
          {t(`problems.statuses.${link.problem.status}`)}
          {done === null ? null : ` · ${done}`}
          {link.problem.photos > 0
            ? ` · ${t('panel.quality.cases.events.photos', { count: link.problem.photos })}`
            : null}
        </span>
      </>
    );
  } else if (link.step !== null) {
    what = `${t('panel.quality.cases.link.step')} «${link.step.title}»`;
  } else if (link.signal !== null && link.unit !== 'comment') {
    const aspects = Object.entries(link.signal.aspects ?? {})
      .map(([aspect, score]) => `${aspect} ${score}`)
      .join(', ');
    what = (
      <>
        {t(
          `panel.quality.cases.link.${link.unit === 'score' ? 'score' : link.unit === 'message' ? 'message' : 'review'}`,
          {
            channel: link.signal.channel ?? '',
          },
        )}
        {aspects === '' ? null : (
          <span className="text-muted-foreground">
            {' '}
            · {t('panel.quality.cases.link.aspects', { list: aspects })}
          </span>
        )}
      </>
    );
  } else {
    what = t('panel.quality.cases.link.comment');
  }
  return (
    <li
      className={
        link.excluded
          ? 'flex flex-wrap items-baseline gap-x-2 text-sm text-muted-foreground line-through'
          : 'flex flex-wrap items-baseline gap-x-2 text-sm'
      }
    >
      {day === null ? null : (
        <span className="text-xs text-muted-foreground tabular-nums">{day}</span>
      )}
      <span className="min-w-0 break-words">{what}</span>
      {link.caused_return ? (
        <Badge tone="overdue">{t('panel.quality.cases.link.returnMark')}</Badge>
      ) : null}
      {link.source === 'manual' ? (
        <span className="text-xs text-muted-foreground">
          {link.excluded
            ? t('panel.quality.cases.link.excluded')
            : t('panel.quality.cases.link.manual')}
        </span>
      ) : null}
      {link.problem !== null && !link.excluded ? (
        <Button type="button" variant="ghost" size="xs" disabled={busy} onClick={onUnlink}>
          {t('panel.quality.cases.link.unlink')}
        </Button>
      ) : null}
    </li>
  );
}

function Actions({ detail }: { detail: CaseDetail }) {
  const { t } = useTranslation();
  const decide = useDecideCase(detail.id);
  const link = useLinkCaseProblem(detail.id);
  const [problemId, setProblemId] = useState('');
  const [acceptReason, setAcceptReason] = useState<CaseReason>(ACCEPT_REASONS[0]);
  const [reviewOn, setReviewOn] = useState('');
  const [dismissReason, setDismissReason] = useState<CaseReason>(DISMISS_REASONS[0]);
  const [days, setDays] = useState(String(DEFAULT_EXTEND_DAYS));
  const [note, setNote] = useState(detail.office_note ?? '');
  const busy = decide.isPending || link.isPending;
  const failure = decide.isError
    ? serverErrorText(decide.error)
    : link.isError
      ? serverErrorText(link.error)
      : null;
  const run = (decision: CaseDecision) => decide.mutate(decision);
  const decided = detail.state === 'accepted' || detail.state === 'dismissed';
  const canReopen = decided || detail.state === 'watching' || detail.state === 'resolved';
  const canResolve = ['new', 'returned', 'in_work', 'watching'].includes(detail.state);

  return (
    <Panel title={t('panel.quality.cases.labels.actions')}>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          {t('panel.quality.cases.link.select')}
          <NativeSelect
            value={problemId}
            onChange={(event) => setProblemId(event.target.value)}
            disabled={busy}
          >
            <option value="">
              {detail.linkable.length === 0 ? t('panel.quality.cases.link.none') : '—'}
            </option>
            {detail.linkable.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </NativeSelect>
        </label>
        <Button
          type="button"
          variant="outline"
          disabled={busy || problemId === ''}
          onClick={() =>
            link.mutate({ problemId, link: true }, { onSuccess: () => setProblemId('') })
          }
        >
          {t('panel.quality.cases.link.link')}
        </Button>
      </div>

      {decided ? null : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t('panel.quality.cases.actions.reason')}
            <NativeSelect
              value={acceptReason}
              onChange={(event) => setAcceptReason(event.target.value as CaseReason)}
              disabled={busy}
            >
              {ACCEPT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {t(`panel.quality.cases.reasons.${reason}`)}
                </option>
              ))}
            </NativeSelect>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t('panel.quality.cases.actions.reviewOn')}
            <Input
              type="date"
              value={reviewOn}
              min={todayIso()}
              onChange={(event) => setReviewOn(event.target.value)}
              disabled={busy}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() =>
              run({
                action: 'accept',
                reason: acceptReason,
                reviewOn: reviewOn === '' ? undefined : reviewOn,
              })
            }
          >
            {t('panel.quality.cases.actions.accept')}
          </Button>
        </div>
      )}

      {decided ? null : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t('panel.quality.cases.actions.reason')}
            <NativeSelect
              value={dismissReason}
              onChange={(event) => setDismissReason(event.target.value as CaseReason)}
              disabled={busy}
            >
              {DISMISS_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {t(`panel.quality.cases.reasons.${reason}`)}
                </option>
              ))}
            </NativeSelect>
          </label>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => run({ action: 'dismiss', reason: dismissReason })}
          >
            {t('panel.quality.cases.actions.dismiss')}
          </Button>
        </div>
      )}

      {detail.state === 'watching' ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            {t('panel.quality.cases.actions.days')}
            <Input
              type="number"
              min={1}
              max={60}
              value={days}
              onChange={(event) => setDays(event.target.value)}
              disabled={busy}
              className="w-24"
            />
          </label>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => run({ action: 'extend', days: Number(days) })}
          >
            {t('panel.quality.cases.actions.extend')}
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {canReopen ? (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => run({ action: 'reopen' })}
          >
            {t('panel.quality.cases.actions.reopen')}
          </Button>
        ) : null}
        {canResolve ? (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => run({ action: 'resolve', reason: 'automation_wrong' })}
          >
            {t('panel.quality.cases.actions.resolve')}
          </Button>
        ) : null}
      </div>

      <label className="flex flex-col gap-1 text-sm">
        {t('panel.quality.cases.labels.note')}
        <Textarea
          value={note}
          maxLength={2000}
          onChange={(event) => setNote(event.target.value)}
          disabled={busy}
        />
        <span className="text-xs text-muted-foreground">
          {t('panel.quality.cases.labels.noteHint')}
        </span>
      </label>
      <div>
        <Button
          type="button"
          variant="outline"
          disabled={busy || note === (detail.office_note ?? '')}
          onClick={() => run({ action: 'note', note })}
        >
          {t('panel.quality.cases.labels.noteSave')}
        </Button>
      </div>

      {failure === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {t('panel.quality.cases.actions.failed')}: {failure.text}
          {failure.detail === null ? null : <span className="block text-xs">{failure.detail}</span>}
        </p>
      )}
    </Panel>
  );
}

/**
 * One case (docs/property-cases.md §6, the layout of docs/design/property-health/case.html): its
 * state and what it waits for, the steps it walked, its timeline, what it holds, and the office's
 * actions. The office only (the read refuses anyone else).
 */
export function CaseView({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const read = useCaseDetail(caseId);
  const linkProblem = useLinkCaseProblem(caseId);
  const fallbackBack = { href: '/quality', label: t('panel.nav.quality') };

  if (read.isError) {
    return <ErrorState message={t('panel.quality.cases.loadError')} error={read.error} />;
  }
  if (read.data === undefined) {
    return <LoadingState>{t('common.loading')}</LoadingState>;
  }
  if (read.data === null) {
    return <PageHeader back={fallbackBack} title={t('panel.quality.cases.notFound')} />;
  }
  const detail = read.data;
  const back = {
    href: `/quality/${detail.family_id}`,
    label: detail.place_name ?? t('panel.quality.cases.labels.place'),
  };
  const links = [...detail.links].sort((a, b) => Number(a.excluded) - Number(b.excluded));

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        back={back}
        title={caseName(detail, t, language)}
        description={detail.place_name ?? undefined}
      />
      <div className="flex flex-wrap items-center gap-2">
        <CaseStateChip state={detail.state} />
        {detail.returns > 0 ? (
          <Badge tone="overdue">
            {t('panel.quality.cases.labels.returns', { count: detail.returns })}
          </Badge>
        ) : null}
        {detail.critical ? (
          <Badge tone="critical">{t('panel.quality.cases.labels.critical')}</Badge>
        ) : null}
        <Badge tone="neutral">{t(`panel.quality.cases.area.${detail.area}`)}</Badge>
        <StuckBadge row={detail} />
      </div>
      <p className="text-sm">{caseNextLine(detail, t, language, todayIso())}</p>
      <CaseStepsLine row={detail} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title={t('panel.quality.cases.labels.journal')}>
          <CaseTimeline detail={detail} />
        </Panel>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={t('panel.quality.cases.labels.linked')}>
            <ul className="flex flex-col gap-2">
              {links.map((item) => (
                <LinkLine
                  key={item.id}
                  link={item}
                  busy={linkProblem.isPending}
                  onUnlink={() =>
                    item.problem !== null &&
                    linkProblem.mutate({ problemId: item.problem.id, link: false })
                  }
                />
              ))}
            </ul>
          </Panel>
          <Actions detail={detail} />
        </div>
      </div>
    </div>
  );
}
