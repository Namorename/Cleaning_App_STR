'use client';

import { RATE_MIN_STAYS } from '@str-ops/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { formatNumber } from '@/features/analytics/format';
import { formatShortDay } from '@/lib/format-date';
import { useLanguage } from '@/lib/use-language';

import { StateChip, TrendMark } from './chips';
import { formatRate } from './format';
import type { SourceLayer } from './sources/schema';
import {
  isCompared,
  QUALITY_LAYERS,
  type PlaceThemeLine,
  type QualityLayer,
  type ThemeLine,
} from './theme-model';

/** Where a theme's name and numbers lead: its sources, opened on a number's layer or on all of them. */
export type SourcesHref = (layer: SourceLayer | null) => string;

/**
 * «3 жалобы · 2 находки · 1 заведено»: each layer on its own, never one sum (§2.3).
 * Chats stand apart and say so («в чатах: 2»), never mixed into the reviews. With `href`, each number
 * opens its sources (owner, 2026-11-29).
 */
function LayersText({
  layers,
  messages,
  href,
}: Pick<ThemeLine, 'layers' | 'messages'> & { href?: SourcesHref }) {
  const { t } = useTranslation();
  const said: { key: QualityLayer | 'messages'; text: string }[] = [
    ...QUALITY_LAYERS.filter((layer) => layers[layer] > 0).map((layer) => ({
      key: layer,
      text: t(`panel.quality.layers.${layer}`, { count: layers[layer] }),
    })),
    ...(messages > 0
      ? [
          {
            key: 'messages' as const,
            text: t('panel.quality.layers.messages', { count: messages }),
          },
        ]
      : []),
  ];
  if (said.length === 0) {
    return <p>{t('panel.quality.layers.none')}</p>;
  }
  return (
    <p>
      {said.map((part, index) => (
        <span key={part.key}>
          {index === 0 ? null : ' · '}
          {href === undefined ? (
            part.text
          ) : (
            <Link href={href(part.key)} className="underline-offset-2 hover:underline">
              {part.text}
            </Link>
          )}
        </span>
      ))}
    </p>
  );
}

/** A rate always beside the numbers it is made of; or why the count stands alone. */
function RateText({ rates, rateGap }: Pick<ThemeLine, 'rates' | 'rateGap'>) {
  const { t } = useTranslation();
  const language = useLanguage();

  if (rateGap !== null) {
    return (
      <p className="text-xs text-muted-foreground">
        {t(`panel.quality.rate.gap.${rateGap}`, { min: RATE_MIN_STAYS })}
      </p>
    );
  }
  return rates.map(({ layer, episodes, stays, rate }) => (
    <p key={layer} className="text-muted-foreground">
      {t(`panel.quality.rate.layer.${layer}`)}{' '}
      <span className="text-foreground">
        {t('panel.quality.rate.value', {
          rate: formatRate(rate, language),
          n: formatNumber(episodes, language),
          stays: formatNumber(stays, language),
        })}
      </span>
    </p>
  ));
}

/** The trend of a line and, beside it, what a reader must not take it for. */
export function ThemeTrendMarks({ line }: { line: ThemeLine }) {
  const { t } = useTranslation();
  // Only a group and the portfolio compare a seasonal theme (§3.3): a place says
  // it cannot, and there the trend's own words are the caption.
  const isSeasonalAside = line.seasonal && isCompared(line.trend);

  return (
    <>
      <TrendMark line={line} />
      {isSeasonalAside ? (
        <span className="text-xs text-muted-foreground">
          {t('panel.quality.trend.seasonalScope')}
        </span>
      ) : null}
    </>
  );
}

/** How far a trend read from reviews reaches: the counts beside it reach further. */
export function SettledCaption({ settledTo }: Pick<ThemeLine, 'settledTo'>) {
  const { t } = useTranslation();
  const language = useLanguage();

  return settledTo === null ? null : (
    <p className="text-xs text-muted-foreground">
      {t('panel.quality.trend.settledCaption', { date: formatShortDay(settledTo, language) })}
    </p>
  );
}

interface ThemeFrameProps {
  line: ThemeLine;
  /** Before the theme's name: a place's state. */
  lead?: ReactNode;
  /** Under its numbers: a place's work. */
  children?: ReactNode;
  /** Where its name and numbers lead: its sources. */
  href?: SourcesHref;
}

function ThemeFrame({ line, lead, children, href }: ThemeFrameProps) {
  const { t } = useTranslation();
  const name = t(`panel.quality.themes.${line.theme}`);

  return (
    <li className="flex min-w-0 flex-col gap-1 rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {lead}
        <h3 className="font-medium break-words">
          {href === undefined ? (
            name
          ) : (
            <Link href={href(null)} className="underline-offset-4 hover:underline">
              {name}
            </Link>
          )}
        </h3>
        <ThemeTrendMarks line={line} />
        {href === undefined ? null : <Hint text={t('panel.quality.layersHint')} label={name} />}
      </div>
      <SettledCaption settledTo={line.settledTo} />
      <LayersText layers={line.layers} messages={line.messages} href={href} />
      <RateText rates={line.rates} rateGap={line.rateGap} />
      {children}
    </li>
  );
}

/**
 * A theme of a group or of the portfolio: nobody's to answer, so without a state; it opens its page —
 * the places it is said of, with their priority, and its sources.
 */
export function ScopeThemeItem({ line, href }: { line: ThemeLine; href?: SourcesHref }) {
  return <ThemeFrame line={line} href={href} />;
}

/**
 * A theme of a place, with what was done about it (§2.3: the fourth layer, an answer). Its lead is
 * its state; the place card puts its case's state there (docs/property-cases.md §6).
 */
export function PlaceThemeItem({
  line,
  action,
  lead,
  href,
}: {
  line: PlaceThemeLine;
  action?: ReactNode;
  lead?: ReactNode;
  href?: SourcesHref;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { openWork, closedOn } = line;

  return (
    <ThemeFrame line={line} lead={lead ?? <StateChip state={line.state} />} href={href}>
      {openWork > 0 ? (
        <p className="text-xs text-muted-foreground">
          {t('panel.quality.work.open', { n: openWork })}
        </p>
      ) : null}
      {closedOn === null ? null : (
        <p className="text-xs text-muted-foreground">
          {t('panel.quality.work.closed', { day: formatShortDay(closedOn, language) })}
        </p>
      )}
      {action}
    </ThemeFrame>
  );
}
