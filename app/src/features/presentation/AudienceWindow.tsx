import { useCallback, useEffect, useState } from 'react';
import SlideStage from './SlideStage';
import { START, type KeyAction } from './model';
import { useArrowPreference, useDeckKeys, useFullscreen } from './hooks';
import { restoredState, useSyncedDeck } from './useSyncedDeck';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const HINT_MS = 6000;

/**
 * Second-screen window (/proposal?deck=audience). Shows only the slide: no notes, no presenter controls.
 * It follows the presenter console over BroadcastChannel and restores the last state when reopened.
 */
export default function AudienceWindow() {
  const reduceMotion = useReducedMotion();
  const [arrows] = useArrowPreference();
  const fullscreen = useFullscreen();
  const [hint, setHint] = useState(true);
  const deck = useSyncedDeck(restoredState({ pos: START, blackout: false }), true);
  const { pos, blackout } = deck.state;

  useEffect(() => {
    document.title = `الشريحة ${pos.slide} · نافذة الجمهور`;
  }, [pos.slide]);

  useEffect(() => {
    const id = window.setTimeout(() => setHint(false), HINT_MS);
    return () => window.clearTimeout(id);
  }, []);

  const onKey = useCallback(
    (action: KeyAction) => {
      if (action.type === 'fullscreen') fullscreen.toggle();
      else if (action.type === 'blackout') deck.toggleBlackout();
      else if (action.type !== 'gotoPrompt' && action.type !== 'overview') deck.dispatch(action);
    },
    [deck, fullscreen],
  );
  useDeckKeys(true, arrows, onKey);

  return (
    <div dir="rtl" lang="ar" className="fixed inset-0 flex items-center justify-center bg-black select-none" data-testid="audience-window">
      <div className="w-full" style={{ maxWidth: 'calc(100dvh * 16 / 9)' }}>
        <SlideStage slide={pos.slide} step={pos.step} blackout={blackout} reduceMotion={reduceMotion} rounded={false} testId="audience-stage" />
      </div>
      {hint && !fullscreen.active && (
        <button
          type="button"
          onClick={() => { fullscreen.toggle(); setHint(false); }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-2 text-sm text-white/80 backdrop-blur"
        >
          اضغط هنا أو على F لملء الشاشة. انقل هذه النافذة إلى شاشة العرض.
        </button>
      )}
    </div>
  );
}
