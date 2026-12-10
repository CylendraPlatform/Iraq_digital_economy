import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid3x3, Keyboard, Maximize, Minimize, MonitorPlay, MoonStar, PanelsTopLeft, X } from 'lucide-react';
import SlideStage from './SlideStage';
import PresenterConsole from './PresenterConsole';
import { GotoDialog, OverviewDialog } from './DeckDialogs';
import { SLIDE_COUNT, stepCount } from './deck';
import { upcoming, type KeyAction } from './model';
import { useArrowPreference, useDeckKeys, useElapsed, useFullscreen, useScrollLock } from './hooks';
import { useSyncedDeck } from './useSyncedDeck';
import { audienceWindowUrl } from './sync';

export type ShowView = 'stage' | 'console';

interface PresenterShowProps {
  readonly startSlide: number;
  /** true: presenter mode with progressive reveal. false: browse fullscreen (whole slides). */
  readonly progressive: boolean;
  readonly initialView: ShowView;
  readonly reduceMotion: boolean;
  readonly onClose: (slide: number) => void;
}

/** Full-window deck layer used both for the interactive presentation and for fullscreen browsing. */
export default function PresenterShow({ startSlide, progressive: progressiveAtStart, initialView, reduceMotion, onClose }: PresenterShowProps) {
  const [progressive, setProgressive] = useState(progressiveAtStart);
  const [view, setView] = useState<ShowView>(initialView);
  const [overview, setOverview] = useState(false);
  const [gotoOpen, setGotoOpen] = useState(false);
  const [audienceBlocked, setAudienceBlocked] = useState(false);
  const [arrows, setArrows] = useArrowPreference();
  const fullscreen = useFullscreen();
  const timer = useElapsed();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const initial = { pos: { slide: startSlide, step: progressiveAtStart ? 0 : stepCount(startSlide) }, blackout: false };
  const deck = useSyncedDeck(initial, progressive);
  const { pos, blackout } = deck.state;

  useScrollLock(true);

  // Announce the starting position so an already open audience window follows.
  const announced = useRef(false);
  useEffect(() => {
    if (announced.current) return;
    announced.current = true;
    deck.setState(initial);
    rootRef.current?.focus();
    // initial is derived from props captured on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback(() => {
    fullscreen.exit();
    onClose(deck.state.pos.slide);
  }, [deck.state.pos.slide, fullscreen, onClose]);

  const toggleProgressive = () => {
    const next = !progressive;
    setProgressive(next);
    if (!next) deck.setState({ pos: { slide: pos.slide, step: stepCount(pos.slide) }, blackout });
  };

  const openAudience = () => {
    const win = window.open(audienceWindowUrl(), 'ide-deck-audience', 'popup,width=1280,height=720');
    setAudienceBlocked(win === null);
  };

  const onKey = useCallback(
    (action: KeyAction) => {
      switch (action.type) {
        case 'fullscreen':
          fullscreen.toggle();
          return;
        case 'gotoPrompt':
          setGotoOpen(true);
          return;
        case 'blackout':
          deck.toggleBlackout();
          return;
        case 'overview':
          setOverview(true);
          return;
        default:
          deck.dispatch(action);
      }
    },
    [deck, fullscreen],
  );

  useDeckKeys(!overview && !gotoOpen, arrows, onKey);

  // Escape leaves fullscreen first (browser default), then closes the deck layer.
  useEffect(() => {
    const onEsc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || overview || gotoOpen || document.fullscreenElement) return;
      close();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [close, overview, gotoOpen]);

  const total = stepCount(pos.slide);
  const atStart = pos.slide === 1 && pos.step === 0;
  const atEnd = progressive ? upcoming(pos) === null : pos.slide === SLIDE_COUNT;
  const progress = ((pos.slide - 1 + (total ? pos.step / total : 1)) / SLIDE_COUNT) * 100;

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={progressive ? 'العرض التفاعلي' : 'عرض الشرائح بملء الشاشة'}
      className="fixed inset-0 z-[90] flex flex-col bg-[#081A2B] text-white select-none focus:outline-none"
      data-testid="deck-show"
      data-view={view}
      data-progressive={progressive ? 'true' : 'false'}
    >
      <div className="h-1 w-full bg-white/10" aria-hidden="true">
        <div className={`h-full bg-[#00A3B8] ${reduceMotion ? '' : 'transition-[width] duration-300'}`} style={{ width: `${progress}%` }} data-testid="deck-progress" />
      </div>

      <header className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2">
        <p className="text-sm font-bold" aria-live="polite" data-testid="deck-show-counter">
          الشريحة {pos.slide} من {SLIDE_COUNT}
          {progressive && total > 0 && <span className="text-white/60 font-normal"> · الخطوة {pos.step} من {total}</span>}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className="deck-btn deck-btn-ghost !min-h-9 !py-1.5" onClick={() => setView(view === 'stage' ? 'console' : 'stage')} data-testid="toggle-console">
            {view === 'stage' ? <PanelsTopLeft className="h-4 w-4" aria-hidden="true" /> : <MonitorPlay className="h-4 w-4" aria-hidden="true" />}
            {view === 'stage' ? 'واجهة المقدم' : 'عرض الشريحة فقط'}
          </button>
          <label className="deck-btn deck-btn-ghost !min-h-9 !py-1.5 cursor-pointer">
            <input type="checkbox" className="accent-[#00A3B8]" checked={progressive} onChange={toggleProgressive} data-testid="toggle-progressive" />
            كشف تدريجي
          </label>
          <label className="deck-btn deck-btn-ghost !min-h-9 !py-1.5 cursor-pointer" title="اتجاه أسهم لوحة المفاتيح">
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <select
              value={arrows}
              onChange={(e) => setArrows(e.target.value === 'rtl' ? 'rtl' : 'ltr')}
              className="bg-transparent text-white text-sm focus:outline-none [&>option]:text-[#102A43]"
              aria-label="السهم الذي ينقل إلى الأمام"
              data-testid="arrow-direction"
            >
              <option value="ltr">→ للأمام</option>
              <option value="rtl">← للأمام</option>
            </select>
          </label>
          <button type="button" className="deck-icon-btn !h-9 !w-9" onClick={() => setOverview(true)} aria-label="جميع الشرائح">
            <Grid3x3 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" className="deck-icon-btn !h-9 !w-9" onClick={deck.toggleBlackout} aria-label={blackout ? 'إظهار الشاشة' : 'تعتيم الشاشة'} aria-pressed={blackout}>
            <MoonStar className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" className="deck-icon-btn !h-9 !w-9" onClick={fullscreen.toggle} aria-label={fullscreen.active ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'} data-testid="show-fullscreen">
            {fullscreen.active ? <Minimize className="h-4 w-4" aria-hidden="true" /> : <Maximize className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button type="button" className="deck-icon-btn !h-9 !w-9" onClick={close} aria-label="إغلاق العرض" data-testid="close-show">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {view === 'console' ? (
        <PresenterConsole
          pos={pos}
          blackout={blackout}
          reduceMotion={reduceMotion}
          timer={timer}
          onCommand={deck.dispatch}
          onOpenAudience={openAudience}
          audienceBlocked={audienceBlocked}
        />
      ) : (
        <div className="relative flex-1 min-h-0 flex items-center justify-center px-2 sm:px-6 pb-2">
          <div className="w-full max-h-full" style={{ maxWidth: 'calc((100dvh - 9rem) * 16 / 9)' }}>
            <div
              className="block w-full cursor-pointer rounded-xl"
              onClick={() => deck.dispatch({ type: 'next' })}
              data-testid="show-advance"
            >
              <SlideStage slide={pos.slide} step={pos.step} blackout={blackout} reduceMotion={reduceMotion} testId="show-stage" className="shadow-2xl" />
            </div>
          </div>
        </div>
      )}

      {view === 'stage' && (
        <footer className="flex items-center justify-center gap-3 px-3 py-3">
          <button type="button" className="deck-icon-btn" onClick={() => deck.dispatch({ type: 'prev' })} disabled={atStart} aria-label="السابق" data-testid="show-prev">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          {progressive && total > 0 && (
            <ol className="flex items-center gap-1.5" aria-label="خطوات الشريحة">
              {Array.from({ length: total }, (_, i) => (
                <li key={i} className={`h-2 w-2 rounded-full ${i < pos.step ? 'bg-[#00A3B8]' : 'bg-white/25'}`} aria-label={`الخطوة ${i + 1}${i < pos.step ? ' (مكشوفة)' : ''}`} />
              ))}
            </ol>
          )}
          <button type="button" className="deck-icon-btn" onClick={() => deck.dispatch({ type: 'next' })} disabled={atEnd} aria-label="التالي" data-testid="show-next">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        </footer>
      )}

      <OverviewDialog open={overview} onOpenChange={setOverview} current={pos.slide} onSelect={(slide) => deck.dispatch({ type: 'goto', slide })} />
      <GotoDialog open={gotoOpen} onOpenChange={setGotoOpen} onGo={(slide) => deck.dispatch({ type: 'goto', slide })} />
    </div>
  );
}
