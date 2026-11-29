'use client';

import { GROUP_MIN_PLACES } from '@str-ops/shared';
import Link from 'next/link';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { LabelledField } from '@/components/labelled-field';
import { PageHeader } from '@/components/page-header';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { buttonVariants } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { formatNumber } from '@/features/analytics/format';
import { formatDay } from '@/lib/format-date';
import { useAddressState } from '@/lib/use-address-state';
import { useLanguage } from '@/lib/use-language';

import {
  QUALITY_SHOWS,
  qualityAreasHref,
  readQualityAddress,
  writeQualityAddress,
  type QualityAddress,
  type QualityShow,
} from './address';
import { ReadingBand, ShortWindowBand, StaysBand } from './bands';
import { PlacesTable } from './places-table';
import type { QualityOverview } from './schema';
import { ScopeBlock } from './scope-block';
import { useCasesOverview } from './sources/use-sources';
import { staysFromOf } from './theme-model';
import { PortfolioTiles } from './tiles';
import { useQualityOverview } from './use-quality';
import { overviewOf, type OverviewView } from './view-model';
import { WindowBar, WindowCaption } from './window-bar';

interface FiltersProps {
  address: QualityAddress;
  cities: readonly string[];
  /** The city the screen is narrowed to: one the address names and the answer has. */
  city: string | null;
  /** The cases are started: «Показать» reads them, and offers the stuck ones. */
  started: boolean;
  onChange: (next: QualityAddress) => void;
}

function Filters({ address, cities, city, started, onChange }: FiltersProps) {
  const { t } = useTranslation();
  const id = useId();
  const showId = useId();

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      {cities.length === 0 ? null : (
        <LabelledField id={id} label={t('panel.quality.filters.city')}>
          <NativeSelect
            id={id}
            className="h-11 max-w-full"
            value={city ?? ''}
            onChange={(event) => onChange({ ...address, city: event.target.value || null })}
          >
            <option value="">{t('panel.quality.filters.allCities')}</option>
            {cities.map((one) => (
              <option key={one} value={one}>
                {one}
              </option>
            ))}
          </NativeSelect>
        </LabelledField>
      )}
      <div className="flex items-end gap-2">
        <LabelledField id={showId} label={t('panel.quality.filters.show.label')}>
          <NativeSelect
            id={showId}
            className="h-11 max-w-full"
            value={address.show}
            onChange={(event) => onChange({ ...address, show: event.target.value as QualityShow })}
          >
            {/* «Зависшие» exist only with the cases; a link that asks for them keeps its option. */}
            {QUALITY_SHOWS.filter(
              (show) => started || show !== 'stuck' || address.show === 'stuck',
            ).map((show) => (
              <option key={show} value={show}>
                {t(`panel.quality.filters.show.${show}`)}
              </option>
            ))}
          </NativeSelect>
        </LabelledField>
        <Hint
          className="mb-3"
          label={t('panel.quality.filters.show.label')}
          text={t(
            started ? 'panel.quality.filters.show.hint' : 'panel.quality.filters.show.hintThemes',
          )}
        />
      </div>
    </div>
  );
}

/** Why the window has nothing to show: «0 тем» on 3 stays and on 300 are different things (§6.4). */
function EmptyWindow({ view }: { view: OverviewView }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { empty, tiles } = view;

  if (empty === null) {
    return null;
  }
  if (empty === 'no_places') {
    return <EmptyState>{t('panel.quality.empty.noPlaces')}</EmptyState>;
  }
  if (empty === 'no_data') {
    return <EmptyState>{t('panel.quality.empty.noData')}</EmptyState>;
  }
  return (
    <EmptyState>
      {tiles.stays === null
        ? t('panel.quality.empty.noThemesNoStays')
        : t('panel.quality.empty.noThemes', { stays: formatNumber(tiles.stays, language) })}
    </EmptyState>
  );
}

interface OverviewProps {
  data: QualityOverview;
  address: QualityAddress;
  onChange: (next: QualityAddress) => void;
}

function Overview({ data, address, onChange }: OverviewProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  // The overview stands without the cases: until they are read, the themes' states speak.
  const cases = useCasesOverview().data;
  const view = overviewOf(data, address, cases);
  const { city, group } = view;
  const started = view.tiles.cases !== null;
  const ratingNote =
    data.grain === 'week'
      ? t('panel.quality.rating.threeMonths', { from: formatDay(data.rating_from, language) })
      : null;

  return (
    <>
      <WindowCaption from={data.from} today={data.today} />
      <ReadingBand reading={view.reading} />
      <StaysBand coverage={view.coverage} loadedFrom={staysFromOf(data)} />
      <ShortWindowBand grain={data.grain} />
      <Filters
        address={address}
        cities={view.cities}
        city={city}
        started={started}
        onChange={onChange}
      />
      <PortfolioTiles
        tiles={view.tiles}
        ratingNote={ratingNote}
        show={address.show}
        onShow={(show) => onChange({ ...address, show })}
      />
      <EmptyWindow view={view} />
      {view.portfolio.hasThemes ? (
        <ScopeBlock
          title={t('panel.quality.scope.portfolio')}
          scope={view.portfolio}
          window={address.window}
          city={null}
        />
      ) : null}
      {group === null ? null : (
        <ScopeBlock
          title={t('panel.quality.scope.group', { city })}
          scope={group}
          window={address.window}
          city={city}
        />
      )}
      {city !== null && group === null ? (
        <EmptyState>
          {t('panel.quality.scope.groupTooSmall', { city, min: GROUP_MIN_PLACES })}
        </EmptyState>
      ) : null}
      {view.empty === 'no_places' ? null : (
        <PlacesTable
          rows={view.rows}
          window={data.window}
          showsCity={data.city_groups}
          started={started}
          show={address.show}
        />
      )}
    </>
  );
}

/**
 * «Качество объектов» (docs/property-intelligence-plan.md §6.2): the portfolio
 * of one window, read only. The window, the city and «только новое» live in the
 * address, and a change is made in place: «Назад» leaves the screen.
 */
export function QualityView() {
  const { t } = useTranslation();
  const [address, setAddress] = useAddressState(readQualityAddress, writeQualityAddress);
  const read = useQualityOverview(address.window);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t('panel.nav.quality')}
        description={t('panel.quality.subtitle')}
        actions={
          <Link
            href={qualityAreasHref(address.window)}
            className={buttonVariants({ variant: 'outline' })}
          >
            {t('panel.quality.areas.title')}
          </Link>
        }
      />
      <WindowBar value={address.window} onChange={(window) => setAddress({ ...address, window })} />
      {read.isError ? (
        <ErrorState message={t('panel.quality.errors.overview')} error={read.error} />
      ) : read.data === undefined ? (
        <LoadingState>{t('common.loading')}</LoadingState>
      ) : (
        <Overview data={read.data} address={address} onChange={setAddress} />
      )}
    </div>
  );
}
