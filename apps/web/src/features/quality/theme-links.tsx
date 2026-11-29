'use client';

import type { QualityWindow, ThemeState } from '@str-ops/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useHint } from '@/components/hint';
import { Badge } from '@/components/ui/badge';

import { qualityPlaceThemeHref } from './address';
import { CASE_STATE_TONE } from './cases/case-words';
import type { CaseState } from './cases/schema';
import { STATE_TONE } from './chips';
import type { OverviewCase } from './sources/schema';
import { isCompared, type PlaceThemeLine } from './theme-model';

/** The theme states a chip names in words: colour is not the only sign of them. */
const STATES_IN_WORDS: ReadonlySet<ThemeState> = new Set(['new', 'returned', 'in_work']);

const TREND_ARROW = { rising: '↑', falling: '↓', steady: '→' } as const;

interface HintedLinkProps {
  href: string;
  /** What the hint says, on hover and focus; a tap follows the link. */
  hint: ReactNode;
  className?: string;
  'aria-label'?: string;
  children: ReactNode;
}

/** A link that explains itself on hover and on the keyboard's focus; on a phone a tap opens it. */
export function HintedLink({ href, hint, className, children, ...rest }: HintedLinkProps) {
  const { triggerProps, popup } = useHint(hint, { tapToggles: false });
  return (
    <>
      <Link href={href} className={className} {...triggerProps} aria-label={rest['aria-label']}>
        {children}
      </Link>
      {popup}
    </>
  );
}

interface ThemeSourceChipProps {
  line: PlaceThemeLine;
  placeId: number;
  window: QualityWindow;
  /** The theme's current case at the place, when the cases are started. */
  current?: OverviewCase;
}

/**
 * A theme of a place's row in the table: its name in the colour of its case's state (or its own state,
 * before the cases), the state in words where it asks for an answer, the arrow of a trend — and a link
 * to its sources at the place, which its hint names.
 */
export function ThemeSourceChip({ line, placeId, window, current }: ThemeSourceChipProps) {
  const { t } = useTranslation();
  const theme = t(`panel.quality.themes.${line.theme}`);
  const caseState = current?.state as CaseState | undefined;
  const stateText =
    caseState === undefined
      ? t(`panel.quality.state.${line.state}`)
      : t(`panel.quality.cases.state.${caseState}`);
  const tone = caseState === undefined ? STATE_TONE[line.state] : CASE_STATE_TONE[caseState];
  const inWords =
    caseState === undefined ? STATES_IN_WORDS.has(line.state) : caseState !== 'resolved';
  const explanation =
    caseState === undefined
      ? t(`panel.quality.stateHint.${line.state}`)
      : t(`panel.quality.cases.stateHint.${caseState}`);
  // What the colour, the «!» and the arrow say, in words for a screen reader.
  const said = [
    stateText,
    current?.stuck ? t('panel.quality.cases.labels.stuck') : null,
    isCompared(line.trend)
      ? `${t(`panel.quality.trend.${line.trend}`)} ${t(`panel.quality.trend.basis.${line.basis}`)}`
      : null,
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');
  return (
    <HintedLink
      href={qualityPlaceThemeHref(placeId, line.theme, window)}
      hint={`${t('panel.quality.chip.hint', { theme, state: stateText })}\n\n${explanation}`}
      aria-label={t('panel.quality.chip.open', { theme, state: said })}
      className="rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Badge tone={tone}>
        {theme}
        {inWords ? <span aria-hidden="true"> · {stateText}</span> : null}
        {current?.stuck ? <span aria-hidden="true"> · !</span> : null}
        {isCompared(line.trend) ? <span aria-hidden="true">{TREND_ARROW[line.trend]}</span> : null}
      </Badge>
    </HintedLink>
  );
}
