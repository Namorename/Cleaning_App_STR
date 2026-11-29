'use client';

import { useTranslation } from 'react-i18next';

import { Hint } from '@/components/hint';
import { formatNumber } from '@/features/analytics/format';
import { useLanguage } from '@/lib/use-language';
import { cn } from '@/lib/utils';

import type { QualityShow } from './address';
import { formatRating } from './format';
import type { OverviewTiles } from './view-model';

interface TileProps {
  label: string;
  value: string;
  /** What the figure is: its hint. */
  about: string;
  note?: string | null;
  /** A tile that narrows the table: pressed while its filter is on. */
  pressed?: boolean;
  onPress?: () => void;
}

const TILE =
  'flex min-w-0 flex-col gap-1 rounded-xl bg-card p-4 text-left text-card-foreground ring-1 ring-foreground/10';

function Tile({ label, value, about, note, pressed, onPress }: TileProps) {
  const body = (
    <>
      <span className="pr-6 text-sm text-muted-foreground">{label}</span>
      <span className="text-3xl font-semibold tabular-nums">{value}</span>
      {note === undefined || note === null ? null : (
        <span className="text-xs text-muted-foreground">{note}</span>
      )}
    </>
  );
  return (
    <div className="relative min-w-0">
      {onPress === undefined ? (
        <div className={TILE}>{body}</div>
      ) : (
        <button
          type="button"
          aria-pressed={pressed}
          onClick={onPress}
          className={cn(
            TILE,
            'w-full hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
            pressed && 'ring-2 ring-foreground/40',
          )}
        >
          {body}
        </button>
      )}
      <span className="absolute top-3 right-3">
        <Hint text={about} label={label} />
      </span>
    </div>
  );
}

interface PortfolioTilesProps {
  tiles: OverviewTiles;
  /** A short window reads three months of ratings: said under them. */
  ratingNote: string | null;
  /** The table's «Показать»: a tile of cases sets it, pressed again it shows every place. */
  show: QualityShow;
  onShow: (show: QualityShow) => void;
}

/**
 * The portfolio's figures of the window, whatever the table is narrowed to. With the cases started the
 * last three count the open, returned and stuck cases in the words of «Показать», and each narrows the
 * table to its places; before, the themes' new and returned, as they were.
 */
export function PortfolioTiles({ tiles, ratingNote, show, onShow }: PortfolioTilesProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const average =
    tiles.average === null
      ? t('panel.quality.tiles.noRatings')
      : t('panel.quality.tiles.average', { average: formatRating(tiles.average, language) });
  const toggle = (next: QualityShow) => () => onShow(show === next ? 'all' : next);
  const cases = tiles.cases;

  return (
    <section
      aria-label={t('panel.quality.tiles.label')}
      className={cn('grid grid-cols-2 gap-3', cases === null ? 'lg:grid-cols-4' : 'lg:grid-cols-5')}
    >
      <Tile
        label={t('panel.quality.tiles.stays')}
        value={formatNumber(tiles.stays, language)}
        about={t('panel.quality.tiles.hint.stays')}
      />
      <Tile
        label={t('panel.quality.tiles.rated')}
        value={formatNumber(tiles.rated, language)}
        note={ratingNote === null ? average : `${average} · ${ratingNote}`}
        about={t('panel.quality.tiles.hint.rated')}
      />
      {cases === null ? (
        <>
          <Tile
            label={t('panel.quality.tiles.newThemes')}
            value={formatNumber(tiles.newThemes, language)}
            about={t('panel.quality.tiles.hint.newThemes')}
            pressed={show === 'open'}
            onPress={toggle('open')}
          />
          <Tile
            label={t('panel.quality.tiles.returned')}
            value={formatNumber(tiles.returnedThemes, language)}
            about={t('panel.quality.tiles.hint.returnedThemes')}
            pressed={show === 'returned'}
            onPress={toggle('returned')}
          />
        </>
      ) : (
        <>
          <Tile
            label={t('panel.quality.tiles.openCases')}
            value={formatNumber(cases.open, language)}
            note={t('panel.quality.tiles.onPlaces', { count: cases.openPlaces })}
            about={t('panel.quality.tiles.hint.open')}
            pressed={show === 'open'}
            onPress={toggle('open')}
          />
          <Tile
            label={t('panel.quality.tiles.returnedCases')}
            value={formatNumber(cases.returned, language)}
            note={t('panel.quality.tiles.onPlaces', { count: cases.returnedPlaces })}
            about={t('panel.quality.tiles.hint.returned')}
            pressed={show === 'returned'}
            onPress={toggle('returned')}
          />
          <Tile
            label={t('panel.quality.tiles.stuckCases')}
            value={formatNumber(cases.stuck, language)}
            note={t('panel.quality.tiles.onPlaces', { count: cases.stuckPlaces })}
            about={t('panel.quality.tiles.hint.stuck')}
            pressed={show === 'stuck'}
            onPress={toggle('stuck')}
          />
        </>
      )}
    </section>
  );
}
