import { describe, expect, test } from 'vitest';

import {
  DEFAULT_QUALITY_ADDRESS,
  qualityAreasHref,
  qualityHref,
  qualityPlaceHref,
  qualityPlaceThemeHref,
  qualityThemeHref,
  readSourceLayer,
  readThemeScope,
  readQualityAddress,
  readQualityWindow,
  writeQualityAddress,
  writeQualityWindow,
} from '../address';

describe('the address of the overview', () => {
  test('is empty for the screen’s defaults', () => {
    expect(writeQualityAddress(DEFAULT_QUALITY_ADDRESS)).toBe('');
    expect(readQualityAddress(new URLSearchParams(''))).toEqual(DEFAULT_QUALITY_ADDRESS);
  });

  test('comes back as it was written', () => {
    const address = { window: '3m', city: 'České Budějovice', show: 'stuck' } as const;

    const search = writeQualityAddress(address);

    expect(search).toContain('show=stuck');
    expect(readQualityAddress(new URLSearchParams(search))).toEqual(address);
  });

  test('a window that makes no sense gives way to twelve months, the rest stays', () => {
    expect(readQualityAddress(new URLSearchParams('w=99y&city=Brno'))).toEqual({
      window: '12m',
      city: 'Brno',
      show: 'all',
    });
  });

  test('a link saved with «Только новое» opens the places with open cases', () => {
    expect(readQualityAddress(new URLSearchParams('new=1')).show).toBe('open');
    expect(readQualityAddress(new URLSearchParams('show=returned&new=1')).show).toBe('returned');
    expect(readQualityAddress(new URLSearchParams('show=nonsense')).show).toBe('all');
  });
});

describe('the links of a theme', () => {
  test('a theme at a place keeps the window and the layer a number counted', () => {
    expect(qualityPlaceThemeHref(7, 'tv', '12m')).toBe('/quality/7/themes/tv');
    expect(qualityPlaceThemeHref(7, 'tv', '3m', 'reviews')).toBe(
      '/quality/7/themes/tv?w=3m&layer=reviews',
    );
  });

  test('a theme of the portfolio opens on a layer, in the window and city of its block', () => {
    expect(qualityThemeHref('furniture')).toBe('/quality/themes/furniture');
    expect(qualityThemeHref('furniture', 'reported')).toBe(
      '/quality/themes/furniture?layer=reported',
    );
    expect(qualityThemeHref('tv', 'reviews', { window: '1m', city: 'Praha' })).toBe(
      '/quality/themes/tv?w=1m&city=Praha&layer=reviews',
    );
    expect(qualityThemeHref('tv', null, { window: '12m', city: null })).toBe('/quality/themes/tv');
  });

  test('reads back the layer and the scope, and ignores a layer it does not know', () => {
    const params = new URLSearchParams('w=1m&city=Brno&layer=found');
    expect(readSourceLayer(params)).toBe('found');
    expect(readThemeScope(params)).toEqual({ window: '1m', city: 'Brno' });
    expect(readSourceLayer(new URLSearchParams('layer=review'))).toBeNull();
  });
});

describe('the address of a card', () => {
  test('keeps its window only', () => {
    expect(writeQualityWindow('6m')).toBe('w=6m');
    expect(writeQualityWindow('12m')).toBe('');
    expect(readQualityWindow(new URLSearchParams('w=14d'))).toBe('14d');
  });

  test('the links carry the window both ways', () => {
    expect(qualityPlaceHref(7, '3m')).toBe('/quality/7?w=3m');
    expect(qualityPlaceHref(7, '12m')).toBe('/quality/7');
    expect(qualityHref('3m')).toBe('/quality?w=3m');
    expect(qualityHref('12m')).toBe('/quality');
    expect(qualityAreasHref('3m')).toBe('/quality/areas?w=3m');
    expect(qualityAreasHref('12m')).toBe('/quality/areas');
  });
});
