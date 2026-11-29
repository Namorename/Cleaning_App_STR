'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import { cn } from '@/lib/utils';

/** The gap between a trigger and its window, and between the window and the screen's edge. */
const GAP = 6;
const EDGE = 8;
const MAX_WIDTH = 320;
/** How long a hint waits after the pointer leaves its trigger: time to reach the window itself. */
export const HOVER_GRACE_MS = 150;

interface Spot {
  readonly top: number;
  readonly left: number;
}

/**
 * Where the window stands: under its trigger, or over it when the screen has no room below; never past
 * the screen's edges. Fixed to the screen, so a column or a table cannot clip it and the page does not
 * grow by it.
 */
export function hintSpot(
  trigger: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'width'>,
  popup: { readonly width: number; readonly height: number },
  screen: { readonly width: number; readonly height: number },
): Spot {
  const below = trigger.bottom + GAP;
  const fitsBelow = below + popup.height <= screen.height - EDGE;
  const top = fitsBelow ? below : Math.max(EDGE, trigger.top - GAP - popup.height);
  const centred = trigger.left + trigger.width / 2 - popup.width / 2;
  const left = Math.min(Math.max(EDGE, centred), Math.max(EDGE, screen.width - popup.width - EDGE));
  return { top, left };
}

/** Pen and mouse hover; a finger has no hover and taps instead. */
function isTouch(event: PointerEvent): boolean {
  return event.pointerType === 'touch';
}

export interface HintTriggerProps {
  readonly 'aria-describedby'?: string;
  readonly onPointerEnter: (event: PointerEvent) => void;
  readonly onPointerLeave: (event: PointerEvent) => void;
  readonly onFocus: (event: FocusEvent) => void;
  readonly onBlur: (event: FocusEvent) => void;
  readonly onTouchStart: () => void;
  readonly onKeyDown: (event: { key: string }) => void;
  readonly ref: (node: HTMLElement | null) => void;
}

export interface UseHint {
  /** Spread on the element the hint explains. */
  readonly triggerProps: HintTriggerProps;
  /** The window, while it is open; render it anywhere — it goes to the page's top. */
  readonly popup: ReactNode;
  readonly open: boolean;
}

/**
 * A hint's behaviour for any trigger: the pointer over it or the keyboard's focus on it shows the
 * window; the pointer may cross to the window and rest there, and leaving both hides it a moment later;
 * losing focus hides it; a tap shows it and a tap anywhere else — or the same trigger again — hides it;
 * Escape anywhere hides it. A scroll or a resize moves the window with its trigger, and a trigger
 * scrolled out of sight takes it away. A link passes `tapToggles: false` and keeps its own tap: on a
 * phone it opens what it leads to.
 */
export function useHint(text: ReactNode, options: { tapToggles?: boolean } = {}): UseHint {
  const id = useId();
  const { tapToggles = true } = options;
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const keep = useCallback(() => {
    if (leaveTimer.current !== null) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  }, []);

  const close = useCallback(() => {
    keep();
    setOpen(false);
    setSpot(null);
  }, [keep]);

  // The pointer may cross from the trigger to the window (WCAG 1.4.13): leaving closes a moment later,
  // and entering the window keeps it.
  const closeSoon = useCallback(() => {
    keep();
    leaveTimer.current = setTimeout(close, HOVER_GRACE_MS);
  }, [keep, close]);

  useEffect(() => keep, [keep]);

  /** Under its trigger as it stands now; a trigger scrolled out of sight takes its window along. */
  const place = useCallback(() => {
    if (triggerRef.current === null || popupRef.current === null) {
      return;
    }
    const trigger = triggerRef.current.getBoundingClientRect();
    if (trigger.bottom < 0 || trigger.top > window.innerHeight) {
      close();
      return;
    }
    const popup = popupRef.current.getBoundingClientRect();
    setSpot(
      hintSpot(
        trigger,
        { width: popup.width, height: popup.height },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    );
  }, [close]);

  // Measured once it is on the page, then placed: a first frame off screen.
  useLayoutEffect(() => {
    if (open) {
      place();
    }
  }, [open, place]);

  // A tap outside or Escape anywhere closes it; a scroll or a resize moves it with its trigger (a
  // keyboard's focus scrolls the trigger into view, and the window follows instead of vanishing).
  useEffect(() => {
    if (!open) {
      return;
    }
    const outside = (event: Event) => {
      const target = event.target as Node | null;
      if (
        target !== null &&
        (triggerRef.current?.contains(target) || popupRef.current?.contains(target))
      ) {
        return;
      }
      close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('touchstart', outside, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('touchstart', outside, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [open, close, place]);

  // One function for the element's life: a link does not re-observe its node on every hover.
  const ref = useCallback((node: HTMLElement | null) => {
    triggerRef.current = node;
  }, []);

  const triggerProps: HintTriggerProps = {
    'aria-describedby': open ? id : undefined,
    onPointerEnter: (event) => {
      if (!isTouch(event)) {
        keep();
        setOpen(true);
      }
    },
    onPointerLeave: (event) => {
      if (!isTouch(event)) {
        closeSoon();
      }
    },
    onFocus: () => setOpen(true),
    onBlur: () => close(),
    onTouchStart: () => {
      if (tapToggles) {
        setOpen((was) => !was);
      }
    },
    onKeyDown: (event) => {
      if (event.key === 'Escape') {
        close();
      }
    },
    ref,
  };

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popupRef}
            id={id}
            role="tooltip"
            onPointerEnter={(event) => {
              if (!isTouch(event)) {
                keep();
              }
            }}
            onPointerLeave={(event) => {
              if (!isTouch(event)) {
                closeSoon();
              }
            }}
            style={{
              position: 'fixed',
              top: spot?.top ?? -9999,
              left: spot?.left ?? -9999,
              maxWidth: `min(${MAX_WIDTH}px, calc(100vw - ${EDGE * 2}px))`,
            }}
            className="z-50 rounded-md bg-foreground px-3 py-2 text-xs leading-relaxed whitespace-pre-line text-background shadow-md"
          >
            {text}
          </div>,
          document.body,
        )
      : null;

  return { triggerProps, popup, open };
}

interface HintProps {
  /** What the hint explains. */
  text: ReactNode;
  /** The words it explains; without them the trigger is a «?». */
  children?: ReactNode;
  /** The «?»'s name for a screen reader: what it explains. */
  label?: string;
  className?: string;
}

/**
 * A label that explains itself (owner, 2026-11-29): its words, underlined with dots, or a «?» beside
 * them. The pointer or the keyboard's focus shows the explanation, a tap toggles it; the window floats
 * over the page.
 */
export function Hint({ text, children, label, className }: HintProps) {
  const { t } = useTranslation();
  const { triggerProps, popup } = useHint(text);
  const isMark = children === undefined;
  return (
    <>
      <button
        type="button"
        {...triggerProps}
        aria-label={isMark ? (label ?? t('panel.hint.more')) : undefined}
        className={cn(
          'inline-flex cursor-help items-center rounded-sm text-left focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
          isMark
            ? 'size-6 shrink-0 justify-center rounded-full text-xs font-semibold text-muted-foreground ring-1 ring-foreground/20 hover:text-foreground'
            : 'underline decoration-dotted decoration-from-font underline-offset-4',
          className,
        )}
      >
        {isMark ? <span aria-hidden="true">?</span> : children}
      </button>
      {popup}
    </>
  );
}
