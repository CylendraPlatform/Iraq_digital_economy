import { ChevronLeft, ChevronRight, Eye, Monitor, Pause, Play, RotateCcw, TimerReset } from 'lucide-react';
import SlideStage from './SlideStage';
import ThumbnailStrip from './ThumbnailStrip';
import SpeakerNotes from './SpeakerNotes';
import { revealSteps, SLIDE_COUNT, stepCount } from './deck';
import { formatElapsed, upcoming, type DeckCommand, type DeckPosition } from './model';
import type { useElapsed } from './hooks';

interface PresenterConsoleProps {
  readonly pos: DeckPosition;
  readonly blackout: boolean;
  readonly reduceMotion: boolean;
  readonly timer: ReturnType<typeof useElapsed>;
  readonly onCommand: (command: DeckCommand) => void;
  readonly onOpenAudience: () => void;
  readonly audienceBlocked: boolean;
}

/** Speaker view: current slide as the audience sees it, what comes next, progress, timer and speaker notes. */
export default function PresenterConsole({ pos, blackout, reduceMotion, timer, onCommand, onOpenAudience, audienceBlocked }: PresenterConsoleProps) {
  const total = stepCount(pos.slide);
  const steps = revealSteps(pos.slide);
  const next = upcoming(pos);
  const nextLabel = next
    ? next.slide === pos.slide
      ? `الخطوة التالية: ${steps[pos.step]?.label ?? ''}`
      : `الشريحة التالية: ${next.slide}`
    : 'نهاية العرض';

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 pb-4" data-testid="presenter-console">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-label="الشريحة الحالية كما يراها الجمهور" className="min-w-0">
          <p className="mb-2 text-xs font-bold text-white/60">ما يراه الجمهور الآن</p>
          <SlideStage slide={pos.slide} step={pos.step} blackout={blackout} reduceMotion={reduceMotion} testId="presenter-current" className="shadow-2xl" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" className="deck-btn deck-btn-ghost" onClick={() => onCommand({ type: 'prev' })} disabled={pos.slide === 1 && pos.step === 0}>
              <ChevronRight className="h-4 w-4" aria-hidden="true" /> السابق
            </button>
            <button type="button" className="deck-btn deck-btn-primary" onClick={() => onCommand({ type: 'next' })} disabled={next === null} data-testid="presenter-next">
              التالي <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="deck-btn deck-btn-ghost" onClick={() => onCommand({ type: 'restartSlide' })} disabled={total === 0}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> إعادة خطوات الشريحة
            </button>
            <button type="button" className="deck-btn deck-btn-ghost" onClick={() => onCommand({ type: 'revealAll' })} disabled={pos.step >= total}>
              <Eye className="h-4 w-4" aria-hidden="true" /> كشف الشريحة كاملة
            </button>
          </div>
        </section>

        <aside className="min-w-0 flex flex-col gap-4">
          <div>
            <p className="mb-2 text-xs font-bold text-white/60" data-testid="presenter-next-label">{nextLabel}</p>
            {next ? (
              <SlideStage slide={next.slide} step={next.step} quality="preview" reduceMotion testId="presenter-preview" className="opacity-90" />
            ) : (
              <div className="aspect-video rounded-xl border border-white/15 flex items-center justify-center text-white/60 text-sm">لا توجد شرائح بعد هذه الشريحة.</div>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-2 text-center" data-testid="presenter-status">
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-[11px] text-white/60">الشريحة</dt>
              <dd className="text-lg font-extrabold">{pos.slide} <span className="text-sm text-white/50">/ {SLIDE_COUNT}</span></dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-[11px] text-white/60">الخطوات المتبقية</dt>
              <dd className="text-lg font-extrabold" data-testid="presenter-remaining">{total - pos.step}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-3">
              <dt className="text-[11px] text-white/60">الوقت المنقضي</dt>
              <dd className="text-lg font-extrabold tabular-nums" dir="ltr">{formatElapsed(timer.seconds)}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="deck-btn deck-btn-ghost" onClick={timer.toggle}>
              {timer.running ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
              {timer.running ? 'إيقاف المؤقت' : 'استئناف المؤقت'}
            </button>
            <button type="button" className="deck-btn deck-btn-ghost" onClick={timer.reset}>
              <TimerReset className="h-4 w-4" aria-hidden="true" /> تصفير
            </button>
            <button type="button" className="deck-btn deck-btn-ghost" onClick={onOpenAudience} data-testid="open-audience">
              <Monitor className="h-4 w-4" aria-hidden="true" /> فتح نافذة الجمهور
            </button>
          </div>
          {audienceBlocked && (
            <p className="text-xs text-[#FCD34D]" role="alert">منع المتصفح فتح النافذة. اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.</p>
          )}

          <SpeakerNotes slide={pos.slide} />
        </aside>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold text-white/60">قائمة الشرائح</p>
        <ThumbnailStrip current={pos.slide} onSelect={(slide) => onCommand({ type: 'goto', slide })} reduceMotion={reduceMotion} label="قائمة الشرائح السريعة" />
      </div>
    </div>
  );
}
