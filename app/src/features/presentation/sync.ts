import { isPosition, type DeckCommand, type DeckPosition } from './model';

/**
 * Local sync between the presenter console and the audience window (same origin, same browser).
 * Only slide position and blackout travel between windows: speaker notes never leave the console.
 */
const CHANNEL = 'ide-deck-sync-v1';
const STORAGE_KEY = 'ide-deck-state-v1';

export interface SharedState {
  readonly pos: DeckPosition;
  readonly blackout: boolean;
}

export type RemoteCommand = DeckCommand | { readonly type: 'blackout' };

export type SyncMessage =
  | { readonly type: 'state'; readonly state: SharedState }
  | { readonly type: 'hello' }
  | { readonly type: 'command'; readonly command: RemoteCommand };

const SIMPLE_COMMANDS = new Set(['next', 'prev', 'first', 'last', 'restartSlide', 'revealAll', 'blackout']);

function isSharedState(value: unknown): value is SharedState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return isPosition(v.pos) && typeof v.blackout === 'boolean';
}

function parseCommand(value: unknown): RemoteCommand | null {
  if (typeof value !== 'object' || value === null) return null;
  const cmd = value as Record<string, unknown>;
  if (cmd.type === 'goto') return typeof cmd.slide === 'number' ? { type: 'goto', slide: cmd.slide } : null;
  if (typeof cmd.type === 'string' && SIMPLE_COMMANDS.has(cmd.type)) return { type: cmd.type } as RemoteCommand;
  return null;
}

/** Validates anything received from another window before it touches state. */
export function parseMessage(data: unknown): SyncMessage | null {
  if (typeof data !== 'object' || data === null) return null;
  const msg = data as Record<string, unknown>;
  if (msg.type === 'hello') return { type: 'hello' };
  if (msg.type === 'state' && isSharedState(msg.state)) return { type: 'state', state: msg.state };
  if (msg.type === 'command') {
    const command = parseCommand(msg.command);
    return command ? { type: 'command', command } : null;
  }
  return null;
}

export interface DeckChannel {
  readonly post: (message: SyncMessage) => void;
  readonly close: () => void;
}

/** Opens the channel. Falls back to a no-op where BroadcastChannel is missing (single-window modes still work). */
export function openDeckChannel(onMessage: (message: SyncMessage) => void): DeckChannel {
  if (typeof BroadcastChannel === 'undefined') return { post: () => undefined, close: () => undefined };
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (event: MessageEvent) => {
    const message = parseMessage(event.data);
    if (message) onMessage(message);
  };
  return { post: (message) => channel.postMessage(message), close: () => channel.close() };
}

/** Last presenter state, so a reopened audience window starts on the right slide. */
export function saveSharedState(state: SharedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be unavailable (private mode, quota): sync over the channel still works.
  }
}

export function loadSharedState(): SharedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSharedState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function isAudienceWindow(search: string): boolean {
  return new URLSearchParams(search).get('deck') === 'audience';
}

export function audienceWindowUrl(): string {
  const url = new URL(window.location.href);
  url.search = '?deck=audience';
  url.hash = '';
  return url.toString();
}
