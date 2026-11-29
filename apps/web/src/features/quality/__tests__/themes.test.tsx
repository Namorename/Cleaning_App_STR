import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { i18n } from '@/lib/i18n';

import {
  themePlacesSchema,
  themeSourcesSchema,
  type ThemePlace,
  type ThemePlaces,
  type ThemeSources,
} from '../sources/schema';
import { readTasksAddress } from '@/features/tasks/address';

import { formatOn } from '../sources/source-words';
import { cleaningHref } from '../sources/sources-list';
import { priorityHintArgs, sortThemePlaces } from '../themes/theme-order';

const state: {
  places: { data?: ThemePlaces; isError: boolean; error: unknown };
  sources: { data?: ThemeSources | null; isError: boolean; error: unknown };
  asked: { theme: string; placeId: number | null; window: string }[];
} = {
  places: { isError: false, error: null },
  sources: { isError: false, error: null },
  asked: [],
};

vi.mock('../sources/use-sources', () => ({
  useThemePlaces: () => state.places,
  useThemeSources: (theme: string, placeId: number | null, window: string) => {
    state.asked.push({ theme, placeId, window });
    return state.sources;
  },
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock('@/features/guest-signals/text-from-pms', () => ({
  TextFromPms: () => null,
}));

import { PlaceThemeView } from '../themes/place-theme-view';
import { PortfolioThemeView } from '../themes/portfolio-theme-view';

const t = i18n.getFixedT('ru');

const WEIGHTS = {
  critical: 4,
  high: 2,
  signal: 1,
  signals_cap: 10,
  return: 2,
  scores_below: 3,
  scores_min_rated: 3,
  stuck: 3,
};

function placeOf(over: Partial<ThemePlace> = {}): ThemePlace {
  return {
    property_id: 1,
    name: 'Flat 1',
    city: 'Praha',
    signals_90: 1,
    signals_12m: 1,
    by_kind: { review: 1, message: 0, task: 0, comment: 0 },
    last_signal: { on: '2026-11-01', precision: 'month' },
    rated: 10,
    bad: 1,
    top: 6,
    bad_share: 0.1,
    top_share: 0.6,
    scores_below: false,
    case: null,
    critical: false,
    high: false,
    priority: {
      score: 1,
      parts: { critical: 0, signals: 1, returns: 0, scores: 0, stuck: 0 },
    },
    ...over,
  };
}

const PLACES = [
  placeOf({ property_id: 1, name: 'Calm flat' }),
  placeOf({
    property_id: 2,
    name: 'Loud flat',
    signals_90: 6,
    signals_12m: 9,
    bad_share: 0.05,
    priority: { score: 6, parts: { critical: 0, signals: 6, returns: 0, scores: 0, stuck: 0 } },
  }),
  placeOf({
    property_id: 3,
    name: 'Back again',
    signals_90: 2,
    signals_12m: 4,
    bad_share: 0.4,
    case: {
      id: 'c0000000-0000-4000-8000-000000000003',
      state: 'returned',
      returns: 3,
      critical: false,
      stuck: true,
    },
    priority: { score: 14, parts: { critical: 0, signals: 2, returns: 6, scores: 3, stuck: 3 } },
  }),
];

beforeEach(() => {
  window.history.replaceState(null, '', '/quality/themes/furniture');
  state.asked = [];
  state.places = {
    data: themePlacesSchema.parse({
      theme: 'furniture',
      area: 'comfort',
      aspects: ['comfort'],
      today: '2026-11-29',
      from: '2025-12-01',
      since: '2026-11-28',
      weights: WEIGHTS,
      portfolio: { rated: 300, bad: 20, top: 200 },
      places: PLACES,
    }),
    isError: false,
    error: null,
  };
  state.sources = {
    data: themeSourcesSchema.parse({
      theme: 'furniture',
      area: 'comfort',
      aspects: ['comfort'],
      window: '12m',
      from: '2025-12-01',
      today: '2026-11-29',
      since: '2026-11-28',
      place: null,
      cases: [],
      total: 2,
      rows: [
        {
          id: 'f:1',
          kind: 'task',
          layer: 'reported',
          property_id: 3,
          property_name: 'Back again',
          city: 'Brno',
          on: '2026-11-20',
          precision: 'day',
          theme: 'furniture',
          room_name: 'Bedroom',
          category_name: 'Broken chair',
          task: {
            id: 'p0000000-0000-4000-8000-000000000001',
            title: 'Chair leg',
            status: 'open',
            created_at: '2026-11-20T10:00:00Z',
            resolved_at: null,
            assignee_name: null,
            done_by_name: null,
            photos: 0,
          },
        },
        {
          id: 'f:2',
          kind: 'review',
          layer: 'reviews',
          property_id: 2,
          property_name: 'Loud flat',
          city: 'Praha',
          on: '2026-10-01',
          precision: 'month',
          theme: 'furniture',
          channel: 'airbnb',
          subject: 'furniture',
          aspects: { comfort: 4 },
        },
      ],
    }),
    isError: false,
    error: null,
  };
});

describe('the order of a theme’s places', () => {
  test('by priority, by complaints, by scores, by returns — each one a new list', () => {
    const names = (sort: Parameters<typeof sortThemePlaces>[1]) =>
      sortThemePlaces(PLACES, sort).map((place) => place.name);
    expect(names('priority')).toEqual(['Back again', 'Loud flat', 'Calm flat']);
    expect(names('signals')).toEqual(['Loud flat', 'Back again', 'Calm flat']);
    expect(names('scores')).toEqual(['Back again', 'Calm flat', 'Loud flat']);
    expect(names('returns')).toEqual(['Back again', 'Loud flat', 'Calm flat']);
    expect(PLACES.map((place) => place.name)).toEqual(['Calm flat', 'Loud flat', 'Back again']);
  });

  test('a place with no rated review stands below the ones with a share', () => {
    const unrated = placeOf({ property_id: 9, name: 'Unrated', bad_share: null, top_share: null });
    expect(sortThemePlaces([unrated, ...PLACES], 'scores').at(-1)?.name).toBe('Unrated');
  });

  test('the priority’s explanation names the server’s weights', () => {
    const text = t('panel.quality.themePage.hints.priority', priorityHintArgs(WEIGHTS));
    expect(text).toContain('— 4');
    expect(text).toContain('не больше 10');
    expect(text).toContain('(по 2)');
    expect(text).toContain('не меньше 3');
  });
});

describe('the page of a portfolio theme', () => {
  test('lists the places by priority, each with its numbers, case and a link to its sources', () => {
    render(<PortfolioThemeView theme="furniture" />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Мебель по всем объектам' }),
    ).toBeInTheDocument();
    const table = screen.getByRole('region', { name: 'Объекты с этой темой' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
      'Back again',
      'Loud flat',
      'Calm flat',
    ]);
    expect(within(rows[0]).getByRole('link', { name: 'Back again' })).toHaveAttribute(
      'href',
      '/quality/3/themes/furniture',
    );
    expect(within(rows[0]).getByText('Вернулся')).toBeInTheDocument();
    expect(within(rows[0]).getByText('40 % из 10')).toBeInTheDocument();
    expect(
      within(rows[0]).getByText('критичность 0 · сигналы 2 · возвраты 6 · оценки 3 · зависший 3'),
    ).toBeInTheDocument();
    expect(
      within(table).getByText(/По портфелю: «плохо» 20, высшая оценка 200 — из 300/),
    ).toBeInTheDocument();
  });

  test('the toggles re-order it: most complaints, lowest scores, returns', () => {
    render(<PortfolioThemeView theme="furniture" />);
    const table = screen.getByRole('region', { name: 'Объекты с этой темой' });
    const first = () =>
      within(within(table).getAllByRole('row')[1]).getAllByRole('cell')[0].textContent;
    fireEvent.click(within(table).getByRole('button', { name: 'Больше жалоб' }));
    expect(first()).toBe('Loud flat');
    fireEvent.click(within(table).getByRole('button', { name: 'Ниже оценки' }));
    expect(first()).toBe('Back again');
    expect(within(table).getByRole('button', { name: 'Ниже оценки' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('the priority column explains its formula with the weights', () => {
    render(<PortfolioThemeView theme="furniture" />);
    // The column's header, not the order of the same name: the header is a hint.
    const header = screen
      .getAllByRole('button', { name: 'Приоритет' })
      .find((button) => button.classList.contains('cursor-help'));
    fireEvent.focus(header as HTMLElement);
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Приоритет — сумма: критичность/);
  });

  test('below, the sources at every place, each naming its place, a review by its month', () => {
    render(<PortfolioThemeView theme="furniture" />);
    expect(state.asked).toContainEqual({ theme: 'furniture', placeId: null, window: '12m' });
    const sources = screen.getByRole('region', {
      name: 'Источники по всем объектам за 12 месяцев',
    });
    expect(within(sources).getByRole('link', { name: 'Back again' })).toHaveAttribute(
      'href',
      '/quality/3',
    );
    expect(within(sources).getByText(/что: мебель/)).toBeInTheDocument();
    expect(
      within(sources).getByText(/категория: Broken chair · комната: Bedroom/),
    ).toBeInTheDocument();
    expect(within(sources).getByText(/октябрь 2026/)).toBeInTheDocument();
  });

  test('opened on a layer, the sources show the rows that number counted, and all are a press away', () => {
    window.history.replaceState(null, '', '/quality/themes/furniture?layer=reviews');
    render(<PortfolioThemeView theme="furniture" />);
    const sources = screen.getByRole('region', {
      name: 'Источники по всем объектам за 12 месяцев',
    });
    expect(within(sources).getAllByRole('listitem')).toHaveLength(1);
    expect(within(sources).getByText('Только жалобы из отзывов: 1')).toBeInTheDocument();
    fireEvent.click(within(sources).getByRole('button', { name: 'Все источники (2)' }));
    expect(within(sources).getAllByRole('listitem')).toHaveLength(2);
  });

  test('a city block’s number opens that city’s sources in its window, not a year of all', () => {
    window.history.replaceState(
      null,
      '',
      '/quality/themes/furniture?w=1m&city=Praha&layer=reviews',
    );
    render(<PortfolioThemeView theme="furniture" />);
    expect(state.asked).toContainEqual({ theme: 'furniture', placeId: null, window: '1m' });
    const sources = screen.getByRole('region', { name: 'Источники: Praha, за 1 месяц' });
    expect(within(sources).getAllByRole('listitem')).toHaveLength(1);
    expect(within(sources).getByText('Только жалобы из отзывов: 1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Все источники темы за 12 месяцев' })).toHaveAttribute(
      'href',
      '/quality/themes/furniture',
    );
  });
});

describe('a theme at a place', () => {
  test('reads its sources there in the window of the address, with its cases', () => {
    window.history.replaceState(null, '', '/quality/3/themes/furniture?w=3m&layer=reported');
    state.sources = {
      data: themeSourcesSchema.parse({
        ...state.sources.data,
        window: '3m',
        place: { id: 3, name: 'Back again', city: 'Praha' },
      }),
      isError: false,
      error: null,
    };
    render(<PlaceThemeView placeId={3} theme="furniture" />);
    expect(state.asked).toContainEqual({ theme: 'furniture', placeId: 3, window: '3m' });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Мебель — Back again' }),
    ).toBeInTheDocument();
    expect(screen.getByText('По этой теме на объекте случая нет')).toBeInTheDocument();
    const sources = screen.getByRole('region', { name: 'Источники' });
    expect(within(sources).getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Эта тема по всем объектам' })).toHaveAttribute(
      'href',
      '/quality/themes/furniture',
    );
  });

  test('a place of another company, or none, is not found', () => {
    state.sources = { data: null, isError: false, error: null };
    render(<PlaceThemeView placeId={99} theme="furniture" />);
    expect(screen.getByRole('heading', { name: 'Объект не найден' })).toBeInTheDocument();
  });
});

describe('a source’s day', () => {
  test('is the day, the week, or the month — never a day made up for a review', () => {
    expect(formatOn('2026-11-23', 'day', t, 'ru')).toBe('23.11');
    expect(formatOn('2026-11-23', 'week', t, 'ru')).toBe('неделя с 23.11');
    expect(formatOn('2026-11-01', 'month', t, 'ru')).toMatch(/^ноябрь 2026/);
    expect(formatOn('2026-11-01', 'month', i18n.getFixedT('en'), 'en')).toBe('November 2026');
  });
});

describe('the cleaning a source names', () => {
  const tabOfHref = (href: string) =>
    readTasksAddress(new URLSearchParams(href.split('?')[1] ?? ''));

  test('opens on the tab «Уборки» put it in: today’s and past open ones on today', () => {
    expect(tabOfHref(cleaningHref('2026-11-29', 'Flat', 'assigned', '2026-11-29')).tab).toBe(
      'today',
    );
    expect(tabOfHref(cleaningHref('2026-11-20', 'Flat', 'in_progress', '2026-11-29')).tab).toBe(
      'today',
    );
    expect(tabOfHref(cleaningHref('2026-12-02', 'Flat', 'assigned', '2026-11-29')).tab).toBe(
      'upcoming',
    );
    expect(tabOfHref(cleaningHref('2026-11-20', 'Flat', 'done', '2026-11-29')).tab).toBe('closed');
  });

  test('a cancelled one opens with the cancelled shown, at its place and day', () => {
    const address = tabOfHref(cleaningHref('2026-11-20', 'Flat 1', 'cancelled', '2026-11-29'));
    expect(address.tab).toBe('closed');
    expect(address.filters).toMatchObject({
      showCancelled: true,
      query: 'Flat 1',
      dateFrom: '2026-11-20',
      dateTo: '2026-11-20',
    });
  });
});
