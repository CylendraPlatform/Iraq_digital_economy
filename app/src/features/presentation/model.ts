import { SLIDE_COUNT, stepCount } from './deck';

/** Where the deck is: slide number (1-based) and how many reveal steps of that slide are shown. */
export interface DeckPosition {
  readonly slide: number;
  readonly step: number;
}

export type DeckCommand =
  | { readonly type: 'next' }
  | { readonly type: 'prev' }
  | { readonly type: 'first' }
  | { readonly type: 'last' }
  | { readonly type: 'goto'; readonly slide: number }
  | { readonly type: 'restartSlide' }
  | { readonly type: 'revealAll' };

export const START: DeckPosition = { slide: 1, step: 0 };

export function clampSlide(slide: number): number {
  if (!Number.isFinite(slide)) return 1;
  return Math.min(SLIDE_COUNT, Math.max(1, Math.round(slide)));
}

/**
 * Applies a command. With `progressive` on (presenter mode), "next" first reveals the remaining steps of the
 * current slide and only then moves on; "prev" hides steps before going back, and lands on the previous slide
 * fully revealed. Browse mode always shows whole slides (step = number of steps).
 */
export function applyCommand(pos: DeckPosition, cmd: DeckCommand, progressive: boolean): DeckPosition {
  const full = (slide: number): DeckPosition => ({ slide, step: stepCount(slide) });
  const enter = (slide: number): DeckPosition => (progressive ? { slide, step: 0 } : full(slide));

  switch (cmd.type) {
    case 'next':
      if (progressive && pos.step < stepCount(pos.slide)) return { slide: pos.slide, step: pos.step + 1 };
      return pos.slide < SLIDE_COUNT ? enter(pos.slide + 1) : pos;
    case 'prev':
      if (progressive && pos.step > 0) return { slide: pos.slide, step: pos.step - 1 };
      return pos.slide > 1 ? full(pos.slide - 1) : pos;
    case 'first':
      return enter(1);
    case 'last':
      return enter(SLIDE_COUNT);
    case 'goto':
      return enter(clampSlide(cmd.slide));
    case 'restartSlide':
      return enter(pos.slide);
    case 'revealAll':
      return full(pos.slide);
  }
}

/** What the next "forward" press will show: the next step of this slide, or the next slide. */
export function upcoming(pos: DeckPosition): DeckPosition | null {
  if (pos.step < stepCount(pos.slide)) return { slide: pos.slide, step: pos.step + 1 };
  return pos.slide < SLIDE_COUNT ? { slide: pos.slide + 1, step: 0 } : null;
}

export function isPosition(value: unknown): value is DeckPosition {
  if (typeof value !== 'object' || value === null) return false;
  const { slide, step } = value as Record<string, unknown>;
  return (
    typeof slide === 'number' && Number.isInteger(slide) && slide >= 1 && slide <= SLIDE_COUNT &&
    typeof step === 'number' && Number.isInteger(step) && step >= 0 && step <= stepCount(slide)
  );
}

/** Arrow direction preference: "ltr" = ArrowRight goes forward (default), "rtl" = ArrowLeft goes forward. */
export type ArrowDirection = 'ltr' | 'rtl';

export type KeyAction =
  | DeckCommand
  | { readonly type: 'fullscreen' }
  | { readonly type: 'gotoPrompt' }
  | { readonly type: 'blackout' }
  | { readonly type: 'overview' };

/** Maps a keydown to a deck action. Returns null for keys the deck does not use. */
export function keyToAction(key: string, arrows: ArrowDirection): KeyAction | null {
  const forwardArrow = arrows === 'ltr' ? 'ArrowRight' : 'ArrowLeft';
  const backArrow = arrows === 'ltr' ? 'ArrowLeft' : 'ArrowRight';
  switch (key) {
    case ' ':
    case 'Enter':
    case 'PageDown':
    case forwardArrow:
      return { type: 'next' };
    case 'Backspace':
    case 'PageUp':
    case backArrow:
      return { type: 'prev' };
    case 'Home':
      return { type: 'first' };
    case 'End':
      return { type: 'last' };
    case 'f':
    case 'F':
      return { type: 'fullscreen' };
    case 'g':
    case 'G':
      return { type: 'gotoPrompt' };
    case 'b':
    case 'B':
    case '.':
      return { type: 'blackout' };
    case 'r':
    case 'R':
      return { type: 'restartSlide' };
    case 'o':
    case 'O':
      return { type: 'overview' };
    default:
      return null;
  }
}

/** True when a key event comes from a place where the user is typing, so shortcuts must not fire. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag !== 'INPUT') return false;
  const type = (target as HTMLInputElement).type;
  return !['button', 'checkbox', 'radio', 'range', 'submit', 'reset'].includes(type);
}

export function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
