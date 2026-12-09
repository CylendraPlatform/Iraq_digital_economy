import { useCallback, useEffect, useRef, useState } from 'react';
import { isTypingTarget, keyToAction, type ArrowDirection, type KeyAction } from './model';

/** Fullscreen on the whole document, so dialogs rendered in portals stay visible. */
export function useFullscreen(): { readonly active: boolean; readonly toggle: () => void; readonly exit: () => void } {
  const [active, setActive] = useState(() => typeof document !== 'undefined' && Boolean(document.fullscreenElement));

  useEffect(() => {
    const onChange = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  }, []);

  const toggle = useCallback(() => {
    if (document.fullscreenElement) {
      exit();
      return;
    }
    const root = document.documentElement;
    if (typeof root.requestFullscreen === 'function') {
      // Rejected when the browser refuses (no user gesture, iframe policy): the deck still works windowed.
      root.requestFullscreen().catch(() => undefined);
    }
  }, [exit]);

  return { active, toggle, exit };
}

/**
 * Window-level shortcuts for the deck. Ignored while typing, with modifier keys, or inside a deck dialog (go-to, overview),
 * so the site's own keys and form fields keep working.
 */
export function useDeckKeys(enabled: boolean, arrows: ArrowDirection, onAction: (action: KeyAction, event: KeyboardEvent) => void): void {
  const handler = useRef(onAction);
  useEffect(() => {
    handler.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (isTypingTarget(event.target)) return;
      if (event.target instanceof Element && event.target.closest('[data-deck-modal]')) return;
      // Buttons handle Space/Enter themselves; let them, so a focused control is not activated twice.
      if ((event.key === ' ' || event.key === 'Enter') && event.target instanceof HTMLElement && event.target.closest('button, a, select')) return;
      const action = keyToAction(event.key, arrows);
      if (!action) return;
      event.preventDefault();
      handler.current(action, event);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, arrows]);
}

const ARROWS_KEY = 'ide-deck-arrows-v1';

/** Speaker preference for which arrow moves forward, remembered on this device. */
export function useArrowPreference(): [ArrowDirection, (value: ArrowDirection) => void] {
  const [value, setValue] = useState<ArrowDirection>(() => {
    try {
      return window.localStorage.getItem(ARROWS_KEY) === 'rtl' ? 'rtl' : 'ltr';
    } catch {
      return 'ltr';
    }
  });
  const update = useCallback((next: ArrowDirection) => {
    setValue(next);
    try {
      window.localStorage.setItem(ARROWS_KEY, next);
    } catch {
      // Preference simply is not remembered.
    }
  }, []);
  return [value, update];
}

/** Elapsed-time clock for the presenter. */
export function useElapsed(): { readonly seconds: number; readonly running: boolean; readonly toggle: () => void; readonly reset: () => void } {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  return {
    seconds,
    running,
    toggle: () => setRunning((r) => !r),
    reset: () => setSeconds(0),
  };
}

/** Locks page scroll while a full-window deck layer is open. */
export function useScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}
