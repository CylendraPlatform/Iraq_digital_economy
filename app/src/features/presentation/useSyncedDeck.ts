import { useCallback, useEffect, useRef, useState } from 'react';
import { applyCommand, type DeckCommand } from './model';
import { loadSharedState, openDeckChannel, saveSharedState, type DeckChannel, type SharedState } from './sync';

export interface SyncedDeck {
  readonly state: SharedState;
  readonly dispatch: (command: DeckCommand) => void;
  readonly toggleBlackout: () => void;
  readonly setState: (next: SharedState) => void;
}

/**
 * Deck state shared by every open presenter/audience window of this browser.
 * Each window applies its own commands and broadcasts the resulting state; others adopt it.
 * A window that joins says "hello" and any open peer answers with the current state.
 */
export function useSyncedDeck(initial: SharedState, progressive: boolean, enabled: boolean = true): SyncedDeck {
  const [state, setLocal] = useState<SharedState>(initial);
  const stateRef = useRef(state);
  const channelRef = useRef<DeckChannel | null>(null);

  const publish = useCallback((next: SharedState) => {
    stateRef.current = next;
    setLocal(next);
    saveSharedState(next);
    channelRef.current?.post({ type: 'state', state: next });
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const channel = openDeckChannel((message) => {
      if (message.type === 'hello') {
        channel.post({ type: 'state', state: stateRef.current });
        return;
      }
      if (message.type === 'state') {
        stateRef.current = message.state;
        setLocal(message.state);
      }
    });
    channelRef.current = channel;
    channel.post({ type: 'hello' });
    return () => {
      channelRef.current = null;
      channel.close();
    };
  }, [enabled]);

  const dispatch = useCallback(
    (command: DeckCommand) => {
      const current = stateRef.current;
      const pos = applyCommand(current.pos, command, progressive);
      if (pos.slide === current.pos.slide && pos.step === current.pos.step) return;
      publish({ pos, blackout: false });
    },
    [progressive, publish],
  );

  const toggleBlackout = useCallback(() => {
    publish({ ...stateRef.current, blackout: !stateRef.current.blackout });
  }, [publish]);

  return { state, dispatch, toggleBlackout, setState: publish };
}

/** Initial state for a window that just opened: the last presenter state on this device, if any. */
export function restoredState(fallback: SharedState): SharedState {
  return loadSharedState() ?? fallback;
}
