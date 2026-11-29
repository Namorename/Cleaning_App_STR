import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { i18n } from '@/lib/i18n';

import { caseNextLine, caseSteps, eventLine, stuckLine } from '../cases/case-words';
import {
  caseDetailSchema,
  caseRowSchema,
  type CaseDecision,
  type CaseDetail,
  type CaseRow,
  type PlaceCases,
} from '../cases/schema';

const state: {
  place: { data?: PlaceCases; isError: boolean; error: unknown };
  detail: { data?: CaseDetail | null; isError: boolean; error: unknown };
  decided: CaseDecision[];
  linked: { problemId: string; link: boolean }[];
  decideError: unknown;
} = {
  place: { isError: false, error: null },
  detail: { isError: false, error: null },
  decided: [],
  linked: [],
  decideError: null,
};

vi.mock('../cases/use-cases', () => ({
  usePlaceCases: () => state.place,
  useCaseDetail: () => state.detail,
  useDecideCase: () => ({
    mutate: (decision: CaseDecision) => state.decided.push(decision),
    reset: () => undefined,
    isPending: false,
    isError: state.decideError !== null,
    error: state.decideError,
  }),
  useLinkCaseProblem: () => ({
    mutate: (variables: { problemId: string; link: boolean }) => state.linked.push(variables),
    reset: () => undefined,
    isPending: false,
    isError: false,
    error: null,
  }),
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
  notFound: () => {
    throw new Error('not found');
  },
}));

import { CaseView } from '../cases/case-view';
import { PlaceCases as PlaceCasesBlock, ThemeCaseLead } from '../cases/place-cases';

const t = i18n.getFixedT('ru');
const TODAY = '2026-11-28';

function rowOf(over: Partial<CaseRow> = {}): CaseRow {
  return caseRowSchema.parse({
    id: 'c0000000-0000-4000-8000-000000000001',
    family_id: 7,
    theme: 'hot_water',
    category_id: null,
    category_name: null,
    category_name_i18n: null,
    area: 'tech',
    state: 'new',
    is_current: true,
    severity: 'normal',
    critical: false,
    opened_at: '2026-11-20T10:00:00Z',
    opened_by_rule: 'task',
    first_signal_on: '2026-11-20',
    first_action_at: null,
    fixed_at: null,
    fix_evidence: null,
    watch_until: null,
    watch_days: null,
    watch_stays_needed: null,
    watch_stays_seen: 0,
    watch_extended: false,
    resolved_at: null,
    resolved_note: null,
    returns: 0,
    last_returned_at: null,
    decision_reason: null,
    decided_at: null,
    decided_by_name: null,
    review_on: null,
    office_note: null,
    signals: 2,
    work: 1,
    open_work: 1,
    stuck: null,
    backfill: false,
    ...over,
  });
}

function detailOf(over: Partial<CaseDetail> = {}): CaseDetail {
  return caseDetailSchema.parse({
    ...rowOf({
      state: 'watching',
      fixed_at: '2026-11-19T10:05:00Z',
      watch_until: '2026-12-03',
      watch_days: 14,
      watch_stays_needed: 3,
      watch_stays_seen: 2,
      returns: 1,
      fix_evidence: 'confirmed',
    }),
    place_name: 'Old Town flat',
    base_watch: { days: 7, stays: 2 },
    events: [
      {
        id: 1,
        kind: 'opened',
        at: '2026-11-14T20:04:00Z',
        actor_name: null,
        backfill: true,
        params: { rule: 'chat' },
      },
      {
        id: 2,
        kind: 'fixed',
        at: '2026-11-15T08:40:00Z',
        actor_name: null,
        backfill: true,
        params: {
          evidence: 'confirmed',
          photos: 3,
          problem_id: 'p0000000-0000-4000-8000-000000000001',
        },
      },
      {
        id: 3,
        kind: 'returned',
        at: '2026-11-18T07:20:00Z',
        actor_name: null,
        backfill: false,
        params: { unit: 'task', returns: 1 },
      },
      {
        id: 4,
        kind: 'watch_started',
        at: '2026-11-19T10:05:00Z',
        actor_name: null,
        backfill: false,
        params: { days: 14, stays: 3, until: '2026-12-03', doubled: false, after_return: true },
      },
      {
        id: 5,
        kind: 'accepted',
        at: '2026-11-20T10:05:00Z',
        actor_name: 'Менеджер 01',
        backfill: false,
        params: { reason: 'outside_control' },
      },
    ],
    links: [
      {
        id: 10,
        unit: 'task',
        is_signal: true,
        is_work: true,
        caused_return: false,
        day: '2026-11-14',
        source: 'auto',
        excluded: false,
        linked_at: '2026-11-14T20:19:00Z',
        linked_by_name: null,
        problem: {
          id: 'p0000000-0000-4000-8000-000000000001',
          title: 'Нет горячей воды',
          status: 'resolved',
          source: 'staff',
          created_at: '2026-11-14T20:19:00Z',
          resolved_at: '2026-11-15T08:40:00Z',
          closed_how: 'worker',
          priority: 'high',
          critical: true,
          due_on: null,
          archived: false,
          reported_by_name: 'Горничная 01',
          done_by_name: 'Техник 02',
          assignee_name: 'Техник 02',
          photos: 3,
        },
        signal: null,
        step: null,
      },
    ],
    linkable: [
      {
        id: 'p0000000-0000-4000-8000-000000000009',
        title: 'Капает кран',
        status: 'open',
        created_at: '2026-11-25T10:00:00Z',
      },
    ],
    ...over,
  });
}

beforeEach(() => {
  state.place = { isError: false, error: null };
  state.detail = { isError: false, error: null };
  state.decided = [];
  state.linked = [];
});

describe('the words of a case', () => {
  test('a watched case says when it resolves and how many stays are left', () => {
    const row = rowOf({
      state: 'watching',
      watch_until: '2026-12-03',
      watch_stays_needed: 3,
      watch_stays_seen: 1,
      fixed_at: '2026-11-19T10:00:00Z',
    });
    expect(caseNextLine(row, t, 'ru', TODAY)).toBe(
      'Решится 03.12, если не будет новых сигналов и пройдут ещё заезды: 2 (прошло 1 из 3)',
    );
  });

  test('a watch past its days and short of stays says it waits up to 60 days after the fix', () => {
    const row = rowOf({
      state: 'watching',
      watch_until: '2026-11-25',
      watch_stays_needed: 3,
      watch_stays_seen: 1,
      fixed_at: '2026-11-10T10:00:00Z',
      watch_extended: true,
    });
    expect(caseNextLine(row, t, 'ru', TODAY)).toBe(
      'Срок проверки прошёл, а заездов мало: 1 из 3. Ждём до 09.01',
    );
  });

  test('a house of many rooms with more stays than asked says only its days are left', () => {
    const row = rowOf({
      state: 'watching',
      watch_until: '2026-12-03',
      watch_stays_needed: 3,
      watch_stays_seen: 17,
      fixed_at: '2026-11-19T10:00:00Z',
    });
    expect(caseNextLine(row, t, 'ru', TODAY)).toBe(
      'Решится 03.12, если не будет новых сигналов · заездов уже достаточно (17, нужно 3)',
    );
  });

  test('a resolved case says whether it held the first time', () => {
    expect(
      caseNextLine(
        rowOf({ state: 'resolved', resolved_at: '2026-11-26T10:00:00Z', resolved_note: 'ok' }),
        t,
        'ru',
        TODAY,
      ),
    ).toBe('Решён 26.11 · с первого раза');
    expect(
      caseNextLine(
        rowOf({
          state: 'resolved',
          resolved_at: '2026-11-26T10:00:00Z',
          resolved_note: 'ok',
          returns: 2,
        }),
        t,
        'ru',
        TODAY,
      ),
    ).toBe('Решён 26.11 · после возвратов: 2');
  });

  test('the timeline names the fix and its proof, the return, the doubled watch', () => {
    const detail = detailOf();
    expect(eventLine(detail.events[1], detail, t, 'ru')).toBe(
      'Исправлено · с фото работы · фото: 3',
    );
    expect(eventLine(detail.events[2], detail, t, 'ru')).toBe(
      'Вернулся: «Задание» после исправления · возврат 1',
    );
    expect(eventLine(detail.events[3], detail, t, 'ru')).toBe(
      'Проверка: 14 дн. и заездов: 3, до 03.12 · после возврата',
    );
  });

  test('a returned case stands after the first step, the rest to come', () => {
    expect(
      caseSteps({ state: 'returned', returns: 1 }).map((step) => `${step.key}:${step.status}`),
    ).toEqual([
      'new:done',
      'returned:now',
      'in_work:later',
      'fixed:later',
      'watching:later',
      'resolved:later',
    ]);
    expect(caseSteps({ state: 'watching', returns: 0 }).map((step) => step.status)).toEqual([
      'done',
      'done',
      'done',
      'now',
      'later',
    ]);
  });

  test('an accepted case on its review day asks for an eye again', () => {
    expect(stuckLine({ stuck: { reason: 'review_due', level: 'normal' } }, t)).toBe(
      'пора пересмотреть решение',
    );
  });

  test('no word of the interface says «проблема» or «задача»', () => {
    const words = JSON.stringify(i18n.getResourceBundle('ru', 'translation').panel.quality.cases);
    expect(words).not.toMatch(/проблем|задач/i);
  });
});

describe('the cases of a place', () => {
  const rows = [
    rowOf({
      id: 'c0000000-0000-4000-8000-000000000001',
      state: 'new',
      stuck: { reason: 'no_action', level: 'high', hours: 4 },
    }),
    rowOf({
      id: 'c0000000-0000-4000-8000-000000000002',
      theme: 'wifi',
      state: 'watching',
      watch_until: '2026-12-03',
      watch_stays_needed: 3,
      fixed_at: '2026-11-19T10:00:00Z',
      signals: 1,
    }),
    rowOf({
      id: 'c0000000-0000-4000-8000-000000000003',
      theme: 'smell',
      area: 'cleanliness',
      state: 'resolved',
      resolved_at: '2026-11-26T10:00:00Z',
      resolved_note: 'ok',
      is_current: true,
    }),
  ];

  test('open ones by default, each with its state, area, first signal, signals and returns', () => {
    state.place = { data: { since: '2026-11-28', cases: rows }, isError: false, error: null };
    render(<PlaceCasesBlock placeId={7} />);
    const block = screen.getByRole('region', { name: 'Случаи' });
    expect(within(block).getAllByRole('listitem')).toHaveLength(2);
    expect(within(block).getByText('Горячая вода')).toBeInTheDocument();
    expect(
      within(block).getByText(/Техника · Первый сигнал 20\.11 · Сигналов: 2 · Возвратов: 0/),
    ).toBeInTheDocument();
    expect(within(block).getByText('Зависший')).toBeInTheDocument();
  });

  test('the stuck ones by a filter, all of them by another', () => {
    state.place = { data: { since: '2026-11-28', cases: rows }, isError: false, error: null };
    render(<PlaceCasesBlock placeId={7} />);
    fireEvent.click(screen.getByRole('button', { name: 'Зависшие' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Все' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  test('a company that has not started says so', () => {
    state.place = { data: { since: null, cases: [] }, isError: false, error: null };
    render(<PlaceCasesBlock placeId={7} />);
    expect(screen.getByText('Случаи ещё не запущены')).toBeInTheDocument();
  });
});

describe('a theme of the place card', () => {
  test('shows the state of its case, a link to the case', () => {
    render(
      <ThemeCaseLead
        theme="hot_water"
        state="in_work"
        cases={[rowOf({ state: 'watching', watch_until: '2026-12-03' })]}
        since="2026-11-28"
      />,
    );
    expect(screen.getByRole('link', { name: 'На проверке · Открыть случай' })).toHaveAttribute(
      'href',
      '/quality/cases/c0000000-0000-4000-8000-000000000001',
    );
  });

  test('old work with no case is history; one signal says so; while read, the old label stands', () => {
    const { rerender } = render(
      <ThemeCaseLead theme="tv" state="fixed" cases={[]} since="2026-11-28" />,
    );
    expect(screen.getByText('История до запуска')).toBeInTheDocument();
    rerender(<ThemeCaseLead theme="tv" state="single" cases={[]} since="2026-11-28" />);
    expect(screen.getByText('Единичный сигнал')).toBeInTheDocument();
    rerender(<ThemeCaseLead theme="tv" state="in_work" cases={undefined} since={undefined} />);
    expect(screen.getByText('В работе')).toBeInTheDocument();
  });

  test('a company that has not started the cases keeps every label as it was', () => {
    const { rerender } = render(
      <ThemeCaseLead theme="tv" state="in_work" cases={[]} since={null} />,
    );
    expect(screen.getByText('В работе')).toBeInTheDocument();
    expect(screen.queryByText('История до запуска')).not.toBeInTheDocument();
    rerender(<ThemeCaseLead theme="tv" state="fixed" cases={[]} since={null} />);
    expect(screen.queryByText('История до запуска')).not.toBeInTheDocument();
  });
});

describe('the page of a case', () => {
  // The page reads today from the clock: the fixtures' days stay ahead of it whatever the date.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-28T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    state.decideError = null;
  });

  test('its state, what it waits for, its timeline and what it holds', () => {
    state.detail = { data: detailOf(), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Горячая вода' })).toBeInTheDocument();
    expect(screen.getByText('Возвратов: 1')).toBeInTheDocument();
    expect(screen.getByText(/Решится 03\.12/)).toBeInTheDocument();
    const journal = screen.getByRole('region', { name: 'Лента случая' });
    expect(within(journal).getByText('Открыт: срочное сообщение гостя')).toBeInTheDocument();
    expect(
      within(journal).getByText('Принят без исправления · вне нашего влияния'),
    ).toBeInTheDocument();
    expect(
      within(journal)
        .getAllByRole('time')
        .map((time) => time.getAttribute('datetime')),
    ).toContain('2026-11-14T20:04:00Z');
  });

  test('a review is known to the day only: its line names the day it speaks of, not a midnight', () => {
    const review = {
      id: 9,
      kind: 'signal' as const,
      at: '2026-09-30T22:00:00Z',
      actor_name: null,
      backfill: true,
      params: {
        unit: 'review',
        day: '2026-10-19',
        signal_id: 's0000000-0000-4000-8000-000000000001',
      },
    };
    state.detail = { data: detailOf({ events: [review] }), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    const journal = screen.getByRole('region', { name: 'Лента случая' });
    const [time] = within(journal).getAllByRole('time');
    expect(time).toHaveAttribute('datetime', '2026-10-19');
    expect(time.textContent).not.toMatch(/00:00/);
  });

  test('the place of the case links its task', () => {
    state.detail = { data: detailOf(), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    const linked = screen.getByRole('region', { name: 'Что связано' });
    expect(within(linked).getByRole('link', { name: 'Нет горячей воды' })).toHaveAttribute(
      'href',
      '/problems/p0000000-0000-4000-8000-000000000001',
    );
  });

  test('the office links and unlinks a task, accepts with a reason, dismisses, extends the watch', () => {
    state.detail = { data: detailOf(), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    fireEvent.change(screen.getByRole('combobox', { name: '«Задание» этого объекта' }), {
      target: { value: 'p0000000-0000-4000-8000-000000000009' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Связать' }));
    fireEvent.click(screen.getByRole('button', { name: 'Отвязать: Нет горячей воды' }));
    expect(state.linked).toEqual([
      { problemId: 'p0000000-0000-4000-8000-000000000009', link: true },
      { problemId: 'p0000000-0000-4000-8000-000000000001', link: false },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Принять без исправления' }));
    fireEvent.click(screen.getByRole('button', { name: 'Отклонить' }));
    fireEvent.click(screen.getByRole('button', { name: 'Продлить проверку' }));
    fireEvent.click(screen.getByRole('button', { name: 'Вернуть в работу' }));
    expect(
      screen.getByText('Вернуть случай в работу? Это засчитается как возврат.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить' }));
    expect(state.decided).toEqual([
      { action: 'accept', reason: 'outside_control', reviewOn: undefined },
      { action: 'dismiss', reason: 'false_signal' },
      { action: 'extend', days: 7 },
      { action: 'reopen' },
    ]);
  });

  test('a decided case offers no acceptance nor dismissal, only bringing it back', () => {
    state.detail = {
      data: detailOf({
        state: 'dismissed',
        is_current: false,
        decision_reason: 'false_signal',
        decided_at: '2026-11-27T10:00:00Z',
        decided_by_name: 'Менеджер 01',
      }),
      isError: false,
      error: null,
    };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    expect(screen.queryByRole('button', { name: 'Отклонить' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Вернуть в работу' })).toBeInTheDocument();
    expect(screen.getByText('Отклонён · ложный сигнал · Менеджер 01, 27.11')).toBeInTheDocument();
  });

  test('resolving by hand asks first, and a cancel sends nothing', () => {
    state.detail = { data: detailOf(), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    fireEvent.click(screen.getByRole('button', { name: 'Отметить решённым' }));
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(state.decided).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Отметить решённым' }));
    expect(screen.getByText('Отметить случай решённым без проверки?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить' }));
    expect(state.decided).toEqual([{ action: 'resolve', reason: 'automation_wrong' }]);
  });

  test('a task to link names its day and status; the review day starts tomorrow', () => {
    state.detail = { data: detailOf(), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    expect(
      screen.getByRole('option', { name: 'Капает кран · 25.11 · Открыто' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Пересмотреть')).toHaveAttribute('min', '2026-11-29');
  });

  test('a review shows its channel and aspects in words, not codes', () => {
    const scoreLink = {
      id: 11,
      unit: 'review' as const,
      is_signal: true,
      is_work: false,
      caused_return: true,
      day: '2026-11-16',
      source: 'auto' as const,
      excluded: false,
      linked_at: '2026-11-20T10:00:00Z',
      linked_by_name: null,
      problem: null,
      signal: { kind: 'review', channel: 'booking', aspects: { cleanliness: 2 } },
      step: null,
    };
    state.detail = {
      data: detailOf({ links: [...detailOf().links, scoreLink] }),
      isError: false,
      error: null,
    };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    const linked = screen.getByRole('region', { name: 'Что связано' });
    expect(within(linked).getByText(/Booking\.com/)).toBeInTheDocument();
    expect(within(linked).getByText(/чистота 2/)).toBeInTheDocument();
    expect(within(linked).queryByText(/cleanliness/)).not.toBeInTheDocument();
  });

  test('a refusal of the server is said in words, with no raw text', () => {
    state.decideError = {
      message: 'Case 1 is already decided',
      hint: 'serverErrors.caseDecided',
      details: null,
      code: 'P0001',
    };
    state.detail = { data: detailOf(), isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    expect(screen.getByRole('alert')).toHaveTextContent('По случаю уже принято решение');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Case 1 is already decided');
  });

  test('a case not of the company is not found', () => {
    state.detail = { data: null, isError: false, error: null };
    render(<CaseView caseId="c0000000-0000-4000-8000-000000000001" />);
    expect(screen.getByRole('heading', { name: 'Случай не найден' })).toBeInTheDocument();
  });
});
