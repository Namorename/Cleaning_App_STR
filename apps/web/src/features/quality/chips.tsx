'use client';

import { TREND_MIN_STAYS, type ThemeState, type Tone, type TrustLevel } from '@str-ops/shared';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { Badge } from '@/components/ui/badge';
import { NO_VALUE } from '@/features/analytics/format';
import { formatShortDay } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';

import { isCompared, type ComparedTrend, type ThemeLine } from './theme-model';

/** What nobody has answered stands out; the rest stays quiet. */
export const STATE_TONE: Readonly<Record<ThemeState, Tone>> = {
  returned: 'overdue',
  new: 'urgent',
  in_work: 'inProgress',
  fixed: 'done',
  single: 'neutral',
  no_repair_data: 'notHappened',
  quiet: 'neutral',
};

const TREND_MARK: Readonly<Record<ComparedTrend, { arrow: string; tone: Tone }>> = {
  rising: { arrow: '↑', tone: 'overdue' },
  falling: { arrow: '↓', tone: 'done' },
  steady: { arrow: '→', tone: 'neutral' },
};

export function StateChip({ state }: { state: ThemeState }) {
  const { t } = useTranslation();
  return <Badge tone={STATE_TONE[state]}>{t(`panel.quality.state.${state}`)}</Badge>;
}

interface TrendMarkProps {
  line: Pick<ThemeLine, 'trend' | 'basis' | 'seam'>;
}

/** A trend as a chip with its arrow, or, grey and without one, why there is none (§6.4). */
export function TrendMark({ line }: TrendMarkProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { trend, basis, seam } = line;
  const label = t(`panel.quality.trend.${trend}`, {
    date: seam === null ? undefined : formatShortDay(seam, language),
  });

  if (isCompared(trend)) {
    const { arrow, tone } = TREND_MARK[trend];
    return (
      <Badge tone={tone}>
        <span aria-hidden="true">{arrow}</span>
        {label}
        <span className="sr-only"> {t(`panel.quality.trend.basis.${basis}`)}</span>
      </Badge>
    );
  }
  if (trend === 'too_little') {
    return (
      <>
        <Badge tone="neutral">{label}</Badge>
        <span className="text-xs text-muted-foreground">
          {t('panel.quality.trend.tooLittleHint', { min: TREND_MIN_STAYS })}
        </span>
      </>
    );
  }
  return <span className="text-xs text-muted-foreground">{label}</span>;
}

/** How much a place's numbers can carry, and why; unknown while its stays are not all there. */
export function TrustChip({ level }: { level: TrustLevel | null }) {
  const { t } = useTranslation();
  return level === null ? (
    <span className="text-muted-foreground">{NO_VALUE}</span>
  ) : (
    <Hint text={t('panel.quality.places.hint.trust')} className="no-underline">
      <Badge tone="neutral">{t(`panel.quality.trust.${level}`)}</Badge>
    </Hint>
  );
}
