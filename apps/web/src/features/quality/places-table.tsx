'use client';

import type { QualityWindow } from '@str-ops/shared';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';

import { EmptyState } from '@/components/states';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatNumber, NO_VALUE } from '@/features/analytics/format';
import { useLanguage } from '@/lib/use-language';

import { Hint } from '@/components/hint';

import { qualityPlaceHref, type QualityShow } from './address';
import { TrustChip } from './chips';
import { ThemeSourceChip } from './theme-links';
import { formatRating } from './format';
import type { PlaceRowView } from './view-model';

interface PlacesTableProps {
  rows: readonly PlaceRowView[];
  window: QualityWindow;
  /** A city is a column only where the company groups by it. */
  showsCity: boolean;
  /** The cases are started: a chip takes its case's state. */
  started?: boolean;
  /** «Показать»: what an empty table says. */
  show?: QualityShow;
}

interface PlaceRowProps {
  row: PlaceRowView;
  window: QualityWindow;
  showsCity: boolean;
}

function PlaceRow({ row, window, showsCity }: PlaceRowProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { place, stays, themes, trust } = row;

  return (
    <TableRow>
      <TableCell className="max-w-64 whitespace-normal break-words">
        <Link
          href={qualityPlaceHref(place.id, window)}
          className="font-medium underline-offset-4 hover:underline"
        >
          {place.name}
        </Link>
      </TableCell>
      {showsCity ? <TableCell>{place.city ?? NO_VALUE}</TableCell> : null}
      <TableCell>
        {place.rating_avg === null || place.rating_n === 0
          ? NO_VALUE
          : t('panel.quality.rating.value', {
              average: formatRating(place.rating_avg, language),
              n: place.rating_n,
            })}
      </TableCell>
      <TableCell className="tabular-nums">{formatNumber(stays, language)}</TableCell>
      <TableCell className="min-w-56 whitespace-normal">
        {themes.length === 0 ? (
          <span className="text-muted-foreground">{t('panel.quality.places.noThemes')}</span>
        ) : (
          <ul className="flex flex-wrap gap-1">
            {themes.map((line) => (
              <li key={line.theme}>
                <ThemeSourceChip
                  line={line}
                  placeId={place.id}
                  window={window}
                  current={row.cases.find((one) => one.theme === line.theme)}
                />
              </li>
            ))}
          </ul>
        )}
      </TableCell>
      <TableCell>
        <TrustChip level={trust} />
      </TableCell>
    </TableRow>
  );
}

/**
 * The places in their order. On a phone the table scrolls inside its own frame.
 * A city always has a place, so only «только новое» can leave the table empty.
 */
export function PlacesTable({
  rows,
  window,
  showsCity,
  started = false,
  show = 'all',
}: PlacesTableProps) {
  const { t } = useTranslation();
  const head = (key: 'rating' | 'stays' | 'themes' | 'trust') => (
    <Hint text={t(`panel.quality.places.hint.${key}`)}>{t(`panel.quality.places.${key}`)}</Hint>
  );
  const empty =
    show === 'all'
      ? t('panel.quality.places.noNew')
      : started || show === 'stuck'
        ? t(`panel.quality.places.none.${show}`)
        : t('panel.quality.places.noNew');

  return (
    <section
      aria-label={t('panel.quality.places.title')}
      className="flex min-w-0 flex-col gap-2 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
    >
      <h2 className="text-base font-semibold">{t('panel.quality.places.title')}</h2>
      {rows.length === 0 ? (
        <EmptyState>{empty}</EmptyState>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('panel.quality.places.name')}</TableHead>
                {showsCity ? <TableHead>{t('panel.quality.places.city')}</TableHead> : null}
                <TableHead>{head('rating')}</TableHead>
                <TableHead>{head('stays')}</TableHead>
                <TableHead>{head('themes')}</TableHead>
                <TableHead>{head('trust')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <PlaceRow key={row.place.id} row={row} window={window} showsCity={showsCity} />
              ))}
            </TableBody>
          </Table>
          <p className="text-xs text-muted-foreground">{t('panel.quality.places.ratingNote')}</p>
        </>
      )}
    </section>
  );
}
