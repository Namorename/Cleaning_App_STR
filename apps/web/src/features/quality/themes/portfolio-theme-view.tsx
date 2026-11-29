'use client';

import { DEFAULT_QUALITY_WINDOW } from '@str-ops/shared';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { PageHeader } from '@/components/page-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { NO_VALUE } from '@/features/analytics/format';
import { useLanguage } from '@/lib/use-language';
import { cn } from '@/lib/utils';

import {
  qualityPlaceThemeHref,
  qualityThemeHref,
  readSourceLayer,
  readThemeScope,
  type ThemeScope,
} from '../address';
import { CASE_STATE_TONE } from '../cases/case-words';
import { caseHref } from '../cases/place-cases';
import type { CaseState } from '../cases/schema';
import type { SourceLayer, ThemePlace, ThemePlaces } from '../sources/schema';
import { formatSignalDay } from '../sources/source-words';
import { SourcesList } from '../sources/sources-list';
import { useThemePlaces, useThemeSources } from '../sources/use-sources';

import {
  formatShare,
  priorityHintArgs,
  sortThemePlaces,
  THEME_SORTS,
  type ThemeSort,
} from './theme-order';

type Column = 'signals90' | 'signals12' | 'bad' | 'top' | 'case' | 'last' | 'priority';

function ShareCell({ share, n }: { share: number | null; n: number }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const value = formatShare(share, language);
  return value === null ? (
    <span className="text-muted-foreground">{t('panel.quality.themePage.noScores')}</span>
  ) : (
    <span className="tabular-nums">{t('panel.quality.themePage.share', { share: value, n })}</span>
  );
}

function PlaceRow({ place, theme }: { place: ThemePlace; theme: string }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { parts } = place.priority;
  const current = place.case;
  return (
    <TableRow>
      <TableCell className="max-w-64 whitespace-normal break-words">
        <Link
          href={qualityPlaceThemeHref(place.property_id, theme, DEFAULT_QUALITY_WINDOW)}
          className="font-medium underline-offset-4 hover:underline"
        >
          {place.name}
        </Link>
      </TableCell>
      <TableCell>{place.city ?? NO_VALUE}</TableCell>
      <TableCell className="tabular-nums">{place.signals_90}</TableCell>
      <TableCell className="whitespace-normal">
        <span className="tabular-nums">{place.signals_12m}</span>
        <span className="block text-xs text-muted-foreground">
          {t('panel.quality.themePage.kinds', place.by_kind)}
        </span>
      </TableCell>
      <TableCell>
        <ShareCell share={place.bad_share} n={place.rated} />
      </TableCell>
      <TableCell>
        <ShareCell share={place.top_share} n={place.rated} />
      </TableCell>
      <TableCell className="whitespace-normal">
        {current === null ? (
          <span className="text-muted-foreground">{t('panel.quality.themePage.noCase')}</span>
        ) : (
          <span className="flex flex-wrap items-center gap-1">
            <Link href={caseHref(current.id)} className="rounded-full">
              <Badge tone={CASE_STATE_TONE[current.state as CaseState]}>
                {t(`panel.quality.cases.state.${current.state}`)}
              </Badge>
            </Link>
            {current.returns > 0 ? (
              <Badge tone="overdue">
                {t('panel.quality.cases.labels.returns', { count: current.returns })}
              </Badge>
            ) : null}
            {current.stuck ? (
              <Badge tone="critical">{t('panel.quality.cases.labels.stuck')}</Badge>
            ) : null}
          </span>
        )}
      </TableCell>
      <TableCell>{formatSignalDay(place.last_signal, t, language) ?? NO_VALUE}</TableCell>
      <TableCell className="whitespace-normal">
        <span className="font-semibold tabular-nums">{place.priority.score}</span>
        <span className="block text-xs text-muted-foreground">
          {t('panel.quality.themePage.parts', parts)}
        </span>
      </TableCell>
    </TableRow>
  );
}

function PlacesBlock({ data }: { data: ThemePlaces }) {
  const { t } = useTranslation();
  const [sort, setSort] = useState<ThemeSort>('priority');
  const aspects = data.aspects
    .map((aspect) => t(`panel.guests.category.${aspect}`, { defaultValue: aspect }))
    .join(', ');
  const places = sortThemePlaces(data.places, sort);
  const title = t('panel.quality.themePage.places');
  const head = (column: Column) => (
    <Hint
      text={
        column === 'priority'
          ? t('panel.quality.themePage.hints.priority', priorityHintArgs(data.weights))
          : t(`panel.quality.themePage.hints.${column}`, { aspects })
      }
    >
      {t(`panel.quality.themePage.columns.${column}`)}
    </Hint>
  );
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="flex flex-wrap items-center gap-1">
          <div
            role="group"
            aria-label={t('panel.quality.themePage.sort.label')}
            className="flex flex-wrap gap-1"
          >
            {THEME_SORTS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={sort === option}
                onClick={() => setSort(option)}
                className={cn(
                  'min-h-8 rounded-lg px-3 text-sm ring-1 ring-foreground/15',
                  sort === option ? 'bg-muted font-semibold' : 'hover:bg-muted/60',
                )}
              >
                {t(`panel.quality.themePage.sort.${option}`)}
              </button>
            ))}
          </div>
          <Hint
            text={t('panel.quality.themePage.sort.hint')}
            label={t('panel.quality.themePage.sort.label')}
          />
        </div>
      </div>
      {data.portfolio.rated > 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('panel.quality.themePage.portfolio', {
            bad: data.portfolio.bad,
            top: data.portfolio.top,
            rated: data.portfolio.rated,
            aspects,
          })}
        </p>
      ) : null}
      {places.length === 0 ? (
        <EmptyState>{t('panel.quality.themePage.noPlaces')}</EmptyState>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('panel.quality.themePage.columns.place')}</TableHead>
              <TableHead>{t('panel.quality.themePage.columns.city')}</TableHead>
              <TableHead>{head('signals90')}</TableHead>
              <TableHead>{head('signals12')}</TableHead>
              <TableHead>{head('bad')}</TableHead>
              <TableHead>{head('top')}</TableHead>
              <TableHead>{head('case')}</TableHead>
              <TableHead>{head('last')}</TableHead>
              <TableHead>{head('priority')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {places.map((place) => (
              <PlaceRow key={place.property_id} place={place} theme={data.theme} />
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

interface PortfolioSourcesProps {
  theme: string;
  layer: SourceLayer | null;
  scope: ThemeScope;
}

/**
 * The theme's sources in the scope a number stood in: its window and, for a city's block, its city
 * (owner's review, 2026-11-29: «3 жалобы» of a city in a month open those three, not a year of all).
 */
function PortfolioSources({ theme, layer, scope }: PortfolioSourcesProps) {
  const { t } = useTranslation();
  const read = useThemeSources(theme, null, scope.window);
  if (read.data === undefined || read.data === null) {
    return read.isError ? (
      <ErrorState message={t('panel.quality.sources.loadError')} error={read.error} />
    ) : (
      <LoadingState>{t('common.loading')}</LoadingState>
    );
  }
  const window = t(`panel.quality.window.options.${scope.window}`);
  const inCity =
    scope.city === null ? null : read.data.rows.filter((row) => row.city === scope.city);
  const isWhole = scope.city === null && scope.window === DEFAULT_QUALITY_WINDOW;
  return (
    <>
      {isWhole ? null : (
        <p className="text-sm">
          <Link href={qualityThemeHref(theme)} className="underline-offset-4 hover:underline">
            {t('panel.quality.themePage.widen')}
          </Link>
        </p>
      )}
      <SourcesList
        key={`${scope.window}-${scope.city ?? ''}-${layer ?? ''}`}
        title={
          scope.city === null
            ? t('panel.quality.themePage.allSources', { window })
            : t('panel.quality.themePage.citySources', { city: scope.city, window })
        }
        rows={inCity ?? read.data.rows}
        total={inCity === null ? read.data.total : undefined}
        showPlace
        initialLayer={layer}
      />
    </>
  );
}

/**
 * A theme across the portfolio (owner, 2026-11-29): the places it is said of — signals of 90 days and
 * 12 months, the share of «плохо» and of top scores in its aspects, its case, its last signal and the
 * priority, in an order the manager picks — and below, its sources at every place. A row leads to the
 * theme at that place; a case's chip to the case.
 */
export function PortfolioThemeView({ theme }: { theme: string }) {
  const { t } = useTranslation();
  const params = useSearchParams();
  const read = useThemePlaces(theme);
  const back = { href: '/quality', label: t('panel.nav.quality') };
  const name = t(`panel.quality.themes.${theme}`, { defaultValue: theme });

  if (read.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader back={back} title={name} />
        <ErrorState message={t('panel.quality.themePage.loadError')} error={read.error} />
      </div>
    );
  }
  if (read.data === undefined) {
    return <LoadingState>{t('common.loading')}</LoadingState>;
  }
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        back={back}
        title={t('panel.quality.themePage.title', { theme: name })}
        description={t('panel.quality.themePage.description')}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Hint text={t('panel.quality.areaHint')} className="no-underline">
          <Badge tone="neutral">{t(`panel.quality.cases.area.${read.data.area}`)}</Badge>
        </Hint>
      </div>
      <PlacesBlock data={read.data} />
      <PortfolioSources
        theme={theme}
        layer={readSourceLayer(params)}
        scope={readThemeScope(params)}
      />
    </div>
  );
}
