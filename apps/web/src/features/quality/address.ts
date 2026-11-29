import { DEFAULT_QUALITY_WINDOW, isQualityWindow, type QualityWindow } from '@str-ops/shared';

import { SOURCE_LAYERS, type SourceLayer } from './sources/schema';

/**
 * «Показать» (owner, 2026-11-29, in place of «Только новое»): every place, or those with an open case,
 * a returned one, a stuck one.
 */
export const QUALITY_SHOWS = ['all', 'open', 'returned', 'stuck'] as const;
export type QualityShow = (typeof QUALITY_SHOWS)[number];

function isQualityShow(value: string | null): value is QualityShow {
  return (QUALITY_SHOWS as readonly (string | null)[]).includes(value);
}

/** What the overview keeps in its address: a link, a bookmark and «Назад» find it as it was. */
export interface QualityAddress {
  window: QualityWindow;
  /** Null: every city. */
  city: string | null;
  show: QualityShow;
}

export const DEFAULT_QUALITY_ADDRESS: QualityAddress = {
  window: DEFAULT_QUALITY_WINDOW,
  city: null,
  show: 'all',
};

/** Short names: a manager may read and forward the link. `new=1` is the old «Только новое». */
const PARAM = { window: 'w', city: 'city', show: 'show', oldNew: 'new' } as const;

/** The window of an address; one that makes no sense gives way to the main window. */
export function readQualityWindow(params: URLSearchParams): QualityWindow {
  const window = params.get(PARAM.window);
  return isQualityWindow(window) ? window : DEFAULT_QUALITY_WINDOW;
}

/** The query of a screen that keeps only its window, without its `?`. */
export function writeQualityWindow(window: QualityWindow): string {
  return writeQualityAddress({ ...DEFAULT_QUALITY_ADDRESS, window });
}

export function readQualityAddress(params: URLSearchParams): QualityAddress {
  const city = params.get(PARAM.city);
  const show = params.get(PARAM.show);
  return {
    window: readQualityWindow(params),
    city: city === null || city === '' ? null : city,
    // A link saved with «Только новое» opens the places with open cases: the nearest of the four.
    show: isQualityShow(show) ? show : params.get(PARAM.oldNew) === '1' ? 'open' : 'all',
  };
}

/** The query for the state, without its `?`: only what differs from the defaults. */
export function writeQualityAddress({ window, city, show }: QualityAddress): string {
  const entries: [string, string][] = [
    [PARAM.window, window === DEFAULT_QUALITY_WINDOW ? '' : window],
    [PARAM.city, city ?? ''],
    [PARAM.show, show === 'all' ? '' : show],
  ];
  // URLSearchParams' own encoding: useAddressState matches its echo by it.
  return new URLSearchParams(entries.filter(([, value]) => value !== '')).toString();
}

function withQuery(path: string, query: string): string {
  return query === '' ? path : `${path}?${query}`;
}

/** The overview in a window: where a card's way back leads. */
export function qualityHref(window: QualityWindow): string {
  return withQuery('/quality', writeQualityWindow(window));
}

/** The areas in a window: the overview's link keeps the one it stands in. */
export function qualityAreasHref(window: QualityWindow): string {
  return withQuery('/quality/areas', writeQualityWindow(window));
}

/** A place's card in the window it was opened from. */
export function qualityPlaceHref(placeId: number, window: QualityWindow): string {
  return withQuery(`/quality/${placeId}`, writeQualityWindow(window));
}

/** The layer a theme's sources open on (`layer`): «3 жалобы» opens the very reviews it counted. */
export const SOURCE_LAYER_PARAM = 'layer';

export function readSourceLayer(params: URLSearchParams): SourceLayer | null {
  const value = params.get(SOURCE_LAYER_PARAM);
  return (SOURCE_LAYERS as readonly (string | null)[]).includes(value)
    ? (value as SourceLayer)
    : null;
}

function withLayer(query: string, layer: SourceLayer | null): string {
  if (layer === null) {
    return query;
  }
  const params = new URLSearchParams(query);
  params.set(SOURCE_LAYER_PARAM, layer);
  return params.toString();
}

/** A theme at a place: its sources and its cases, in a window, opened on a layer. */
export function qualityPlaceThemeHref(
  placeId: number,
  theme: string,
  window: QualityWindow,
  layer: SourceLayer | null = null,
): string {
  return withQuery(
    `/quality/${placeId}/themes/${theme}`,
    withLayer(writeQualityWindow(window), layer),
  );
}

/**
 * What a theme's portfolio page reads its sources over: the window of the block a number stood in
 * and, for a city's block, the city — so «3 жалобы» of Praha in a month open those three.
 */
export interface ThemeScope {
  window: QualityWindow;
  city: string | null;
}

export function readThemeScope(params: URLSearchParams): ThemeScope {
  const { window, city } = readQualityAddress(params);
  return { window, city };
}

/** A theme across the portfolio: its places with their priority, and its sources in a scope. */
export function qualityThemeHref(
  theme: string,
  layer: SourceLayer | null = null,
  scope: ThemeScope | null = null,
): string {
  const query = scope === null ? '' : writeQualityAddress({ ...scope, show: 'all' });
  return withQuery(`/quality/themes/${theme}`, withLayer(query, layer));
}
