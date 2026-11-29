import { describe, expect, test } from 'vitest';

import { i18n } from '@/lib/i18n';

/**
 * Every label and hint of «Качество объектов» the owner asked to explain (2026-11-29) says something
 * in each of the three languages: no key left to show itself, no empty text.
 */
const CASE_STATES = ['new', 'in_work', 'watching', 'resolved', 'returned', 'accepted', 'dismissed'];
const THEME_STATES = ['new', 'returned', 'in_work', 'fixed', 'single', 'no_repair_data', 'quiet'];
const SOURCE_KINDS = ['review', 'message', 'task', 'comment', 'step'];

const KEYS = [
  'panel.hint.more',
  ...CASE_STATES.map((state) => `panel.quality.cases.stateHint.${state}`),
  'panel.quality.cases.stuckHint',
  'panel.quality.cases.fewDataHint',
  'panel.quality.cases.filterHint',
  'panel.quality.cases.areaHint',
  'panel.quality.cases.plan.hint',
  'panel.quality.cases.plan.empty',
  ...THEME_STATES.map((state) => `panel.quality.stateHint.${state}`),
  ...['stays', 'rated', 'open', 'returned', 'stuck', 'newThemes', 'returnedThemes'].map(
    (tile) => `panel.quality.tiles.hint.${tile}`,
  ),
  'panel.quality.tiles.openCases',
  'panel.quality.tiles.returnedCases',
  'panel.quality.tiles.stuckCases',
  ...['rating', 'stays', 'themes', 'trust'].map((column) => `panel.quality.places.hint.${column}`),
  ...['label', 'all', 'open', 'returned', 'stuck', 'hint', 'hintThemes'].map(
    (key) => `panel.quality.filters.show.${key}`,
  ),
  'panel.quality.sources.title',
  'panel.quality.sources.hint',
  'panel.quality.sources.filters.hint',
  ...SOURCE_KINDS.map((kind) => `panel.quality.sources.kind.${kind}`),
  ...[...SOURCE_KINDS, 'score'].map((kind) => `panel.quality.sources.kindHint.${kind}`),
  ...['signals90', 'signals12', 'bad', 'top', 'case', 'last', 'priority'].map(
    (column) => `panel.quality.themePage.hints.${column}`,
  ),
  'panel.quality.themePage.sort.hint',
  'panel.quality.layersHint',
  'panel.quality.areaHint',
  'panel.quality.chip.hint',
  'panel.settings.api.groups.quality',
  'panel.settings.api.scopes.quality.read.label',
  'panel.settings.api.scopes.quality.read.hint',
  'panel.settings.api.scopes.quality.decide.label',
  'panel.settings.api.scopes.quality.decide.hint',
  'serverErrors.qualityThemeUnknown',
  'serverErrors.caseNotCurrent',
];

describe('the labels and hints of «Качество объектов» in three languages', () => {
  test.each(['ru', 'en', 'cs'])('%s has every one of them, none empty', (language) => {
    const t = i18n.getFixedT(language);
    const missing = KEYS.filter(
      (key) => !i18n.exists(key, { lng: language, fallbackLng: false }) || t(key).trim() === '',
    );
    expect(missing).toEqual([]);
  });

  test('the priority’s explanation takes every weight in each language', () => {
    const weights = {
      critical: 4,
      high: 2,
      signal: 1,
      cap: 10,
      ret: 2,
      scores: 3,
      min: 3,
      stuck: 3,
    };
    for (const language of ['ru', 'en', 'cs']) {
      const text = i18n.getFixedT(language)('panel.quality.themePage.hints.priority', weights);
      expect(text, language).not.toMatch(/\{\{/);
      expect(text, language).toContain('10');
    }
  });

  test('the words «проблема» and «задача» are not used in Russian', () => {
    const t = i18n.getFixedT('ru');
    const said = KEYS.map((key) => t(key)).join(' ');
    expect(said).not.toMatch(/проблем|задач/i);
  });
});
