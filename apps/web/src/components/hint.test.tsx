import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { Hint, hintSpot, HOVER_GRACE_MS } from './hint';

// jsdom has no PointerEvent: one that carries its pointerType, as a browser's does.
beforeAll(() => {
  if (typeof window.PointerEvent !== 'function') {
    class PointerEventLike extends MouseEvent {
      readonly pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? 'mouse';
      }
    }
    Object.defineProperty(window, 'PointerEvent', { configurable: true, value: PointerEventLike });
  }
});

beforeEach(() => {
  vi.useFakeTimers();
  // A frame at once: the window follows its trigger on the next frame.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    callback(0);
    return 1;
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderHint() {
  render(
    <div>
      <Hint text="Что значит «На проверке»">На проверке</Hint>
      <p>Где-то ещё</p>
    </div>,
  );
  return screen.getByRole('button', { name: 'На проверке' });
}

/** The time the pointer has to reach the window, gone by. */
function afterGrace() {
  act(() => {
    vi.advanceTimersByTime(HOVER_GRACE_MS);
  });
}

describe('a hint', () => {
  test('the pointer over its label shows the window, leaving hides it a moment later', () => {
    const label = renderHint();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.pointerEnter(label);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Что значит «На проверке»');
    expect(label).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id);

    fireEvent.pointerLeave(label);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    afterGrace();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('the pointer may cross from the label to the window and rest there (WCAG 1.4.13)', () => {
    const label = renderHint();
    fireEvent.pointerEnter(label);
    fireEvent.pointerLeave(label);
    fireEvent.pointerEnter(screen.getByRole('tooltip'));
    afterGrace();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.pointerLeave(screen.getByRole('tooltip'));
    afterGrace();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('the keyboard’s focus shows it, leaving the label hides it, Escape too', () => {
    const label = renderHint();

    fireEvent.focus(label);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.blur(label);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.focus(label);
    fireEvent.keyDown(label, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('Escape anywhere hides a window the pointer opened', () => {
    const label = renderHint();
    fireEvent.pointerEnter(label);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('a tap shows it, a tap elsewhere hides it, a tap on the label again hides it too', () => {
    const label = renderHint();

    fireEvent.touchStart(label);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.touchStart(screen.getByText('Где-то ещё'));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.touchStart(label);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.touchStart(label);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('a finger’s pointer events do not count as hovering', () => {
    const label = renderHint();
    fireEvent.touchStart(label);
    // The touch's own pointerleave after the tap must not close what the tap opened.
    fireEvent.pointerLeave(label, { pointerType: 'touch' });
    afterGrace();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  test('a press outside puts it away', () => {
    const label = renderHint();
    fireEvent.pointerEnter(label);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('a scroll or a resize moves it with its label; a label scrolled out of sight takes it away', () => {
    const label = renderHint();
    // The keyboard's focus scrolls a label into view: the window stays and follows it.
    fireEvent.focus(label);
    fireEvent.scroll(window);
    fireEvent(window, new Event('resize'));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    // jsdom has no DOMRect: the fields the placement reads.
    vi.spyOn(label, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: -120,
      top: -120,
      bottom: -100,
      left: 0,
      right: 80,
      width: 80,
      height: 20,
      toJSON: () => ({}),
    });
    fireEvent.scroll(window);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  test('the window floats over the page, outside the label’s column', () => {
    const label = renderHint();
    fireEvent.pointerEnter(label);
    const tip = screen.getByRole('tooltip');
    expect(tip.parentElement).toBe(document.body);
    expect(tip.style.position).toBe('fixed');
  });

  test('without words the trigger is a «?» named for a screen reader, big enough to tap', () => {
    render(<Hint text="Как считается приоритет" label="Приоритет" />);
    const mark = screen.getByRole('button', { name: 'Приоритет' });
    expect(mark).toHaveTextContent('?');
    expect(mark).toHaveClass('size-6');
    fireEvent.focus(mark);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Как считается приоритет');
  });
});

describe('where the window stands', () => {
  const screenSize = { width: 400, height: 800 };

  test('under its trigger, centred, when there is room', () => {
    expect(
      hintSpot(
        { top: 100, bottom: 120, left: 150, width: 100 },
        { width: 200, height: 80 },
        screenSize,
      ),
    ).toEqual({ top: 126, left: 100 });
  });

  test('over its trigger when the screen has no room below', () => {
    expect(
      hintSpot(
        { top: 740, bottom: 760, left: 150, width: 100 },
        { width: 200, height: 80 },
        screenSize,
      ),
    ).toEqual({ top: 654, left: 100 });
  });

  test('never past the screen’s edges', () => {
    expect(
      hintSpot(
        { top: 100, bottom: 120, left: 0, width: 20 },
        { width: 300, height: 80 },
        screenSize,
      ).left,
    ).toBe(8);
    expect(
      hintSpot(
        { top: 100, bottom: 120, left: 380, width: 20 },
        { width: 300, height: 80 },
        screenSize,
      ).left,
    ).toBe(92);
  });
});
