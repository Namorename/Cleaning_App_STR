'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { EmptyState } from '@/components/states';
import { formatShortDay } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';

import { companyDay } from '../sources/source-words';

import type { CasePlan } from './schema';

/**
 * A case's plan (owner, 2026-11-29): the plans of its house holding a step of its theme, each step with
 * its kind, assignee, day and whether it is launched; a launched repair names its task. What a plan is
 * stands in the hint: a chain of steps for a theme of a place, a launched repair makes a task.
 */
export function CasePlans({ plans }: { plans: readonly CasePlan[] }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const title = t('panel.quality.cases.plan.title');
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <div className="flex items-center gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <Hint text={t('panel.quality.cases.plan.hint')} label={title} />
      </div>
      {plans.length === 0 ? (
        <EmptyState>{t('panel.quality.cases.plan.empty')}</EmptyState>
      ) : (
        plans.map((plan) => (
          <div key={plan.id} className="flex flex-col gap-2">
            <p className="text-sm">
              <Link
                href={`/quality/plans/${plan.id}`}
                className="font-medium underline-offset-2 hover:underline"
              >
                {plan.title}
              </Link>
              <span className="text-muted-foreground">
                {' · '}
                {t(`panel.quality.cases.plan.status.${plan.status}`)}
              </span>
            </p>
            <ol className="flex flex-col gap-1 text-sm">
              {plan.steps.map((step, index) => (
                <li key={step.id} className="break-words">
                  <span className="text-muted-foreground tabular-nums">{index + 1}. </span>
                  {t(`panel.plans.kinds.${step.kind}`)}: {step.title_i18n?.[language] ?? step.title}
                  <span className="text-muted-foreground">
                    {' · '}
                    {step.assignee_name ?? t('panel.quality.cases.plan.nobody')}
                    {step.due_on === null
                      ? null
                      : ` · ${t('panel.quality.cases.plan.due', { day: formatShortDay(step.due_on, language) })}`}
                    {' · '}
                    {step.launched_at === null
                      ? t('panel.quality.cases.plan.notLaunched')
                      : t('panel.quality.cases.plan.launched', {
                          day: formatShortDay(companyDay(step.launched_at), language),
                        })}
                  </span>
                  {step.task === null ? null : (
                    <>
                      {' · '}
                      <Link
                        href={`/problems/${step.task.id}`}
                        className="underline-offset-2 hover:underline"
                      >
                        {t('panel.quality.sources.task')}
                      </Link>
                      <span className="text-muted-foreground">
                        {' '}
                        (
                        {t(`problems.statuses.${step.task.status}`, {
                          defaultValue: step.task.status,
                        })}
                        )
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ))
      )}
    </section>
  );
}
