'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import { PageHeader } from '@/components/page-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { useAddressState } from '@/lib/use-address-state';

import {
  qualityPlaceHref,
  qualityThemeHref,
  readQualityWindow,
  readSourceLayer,
  writeQualityWindow,
} from '../address';
import { CaseItem } from '../cases/place-cases';
import { caseRowSchema, type CaseRow } from '../cases/schema';
import type { ThemeSources } from '../sources/schema';
import { SourcesList } from '../sources/sources-list';
import { useThemeSources } from '../sources/use-sources';
import { WindowBar } from '../window-bar';

/** The theme's cases at the place, the current first; a row the build cannot read is left out. */
function casesOf(data: ThemeSources): CaseRow[] {
  return data.cases.flatMap((row) => {
    const parsed = caseRowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

function ThemeCases({ data }: { data: ThemeSources }) {
  const { t } = useTranslation();
  const title = t('panel.quality.placeTheme.cases');
  const cases = casesOf(data);
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <h2 className="text-base font-semibold">{title}</h2>
      {data.since === null ? (
        <EmptyState>{t('panel.quality.placeTheme.casesOff')}</EmptyState>
      ) : cases.length === 0 ? (
        <EmptyState>{t('panel.quality.placeTheme.noCase')}</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-2">
          {cases.map((row) => (
            <CaseItem key={row.id} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * A theme at a place (owner, 2026-11-29): what a chip, a theme or a number opens — the theme's cases
 * there with what they wait for, and its sources in the window, opened on the kind a number counted.
 */
export function PlaceThemeView({ placeId, theme }: { placeId: number; theme: string }) {
  const { t } = useTranslation();
  const params = useSearchParams();
  const [window, setWindow] = useAddressState(readQualityWindow, writeQualityWindow);
  const read = useThemeSources(theme, placeId, window);
  const name = t(`panel.quality.themes.${theme}`, { defaultValue: theme });
  const bar = <WindowBar value={window} onChange={(next) => setWindow(next)} />;
  const backToOverview = { href: '/quality', label: t('panel.nav.quality') };

  if (read.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader back={backToOverview} title={name} />
        {bar}
        <ErrorState message={t('panel.quality.placeTheme.loadError')} error={read.error} />
      </div>
    );
  }
  if (read.data === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader back={backToOverview} title={name} />
        {bar}
        <LoadingState>{t('common.loading')}</LoadingState>
      </div>
    );
  }
  const data = read.data;
  const place = data?.place ?? null;
  if (data === null || place === null) {
    return <PageHeader back={backToOverview} title={t('panel.quality.placeTheme.notFound')} />;
  }
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        back={{ href: qualityPlaceHref(place.id, window), label: place.name }}
        title={t('panel.quality.placeTheme.title', { theme: name, place: place.name })}
        description={t('panel.quality.placeTheme.description')}
      />
      {bar}
      <p className="text-sm">
        <Link href={qualityThemeHref(theme)} className="underline-offset-4 hover:underline">
          {t('panel.quality.placeTheme.portfolio')}
        </Link>
      </p>
      <ThemeCases data={data} />
      {/* Keyed by the window and the layer asked: a new read starts with the filter it was opened on. */}
      <SourcesList
        key={`${window}-${readSourceLayer(params) ?? ''}`}
        rows={data.rows}
        total={data.total}
        initialLayer={readSourceLayer(params)}
      />
    </div>
  );
}
