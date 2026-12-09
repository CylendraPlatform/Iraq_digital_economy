import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import { revealSteps, SLIDE_COUNT, slideSrc, thumbSrc } from './deck';

type LoadState = 'loading' | 'ready' | 'error';

interface SlideStageProps {
  readonly slide: number;
  /** Number of reveal steps shown. Pass the slide's full step count for a whole slide. */
  readonly step: number;
  readonly blackout?: boolean;
  readonly reduceMotion?: boolean;
  /** "full" loads the original image; "preview" uses the small WebP (presenter previews, overview). */
  readonly quality?: 'full' | 'preview';
  readonly className?: string;
  readonly rounded?: boolean;
  readonly testId?: string;
}

/** Keeps decoded neighbours warm without holding every 4000px slide in memory: one Image per neighbour, replaced on move. */
function usePreloadNeighbours(slide: number, enabled: boolean): void {
  const cache = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    if (!enabled) return;
    cache.current = [slide + 1, slide - 1]
      .filter((n) => n >= 1 && n <= SLIDE_COUNT)
      .map((n) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = slideSrc(n);
        return img;
      });
    return () => {
      cache.current = [];
    };
  }, [slide, enabled]);
}

/**
 * One slide at 16:9 with its reveal covers. The original image is shown whole (object-contain on an exact 16:9 box),
 * and covers sit on top in the same percentage space, so nothing is cropped or stretched.
 */
export default function SlideStage({
  slide, step, blackout = false, reduceMotion = false, quality = 'full', className = '', rounded = true, testId,
}: SlideStageProps) {
  const [load, setLoad] = useState<{ key: string; state: LoadState }>({ key: '', state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const src = quality === 'full' ? slideSrc(slide) : thumbSrc(slide);
  const key = `${src}#${attempt}`;
  const state: LoadState = load.key === key ? load.state : 'loading';
  const steps = revealSteps(slide);

  usePreloadNeighbours(slide, quality === 'full');

  const fade = reduceMotion ? '' : 'transition-opacity duration-300 ease-out';

  return (
    <div
      className={`deck-stage relative w-full aspect-video overflow-hidden select-none bg-white ${rounded ? 'rounded-xl' : ''} ${className}`}
      data-testid={testId}
      data-slide={slide}
      data-step={step}
      data-load={state}
    >
      <img
        key={key}
        src={attempt > 0 ? `${src}?retry=${attempt}` : src}
        alt={`الشريحة ${slide} من ${SLIDE_COUNT}`}
        draggable={false}
        decoding="async"
        onLoad={() => setLoad({ key, state: 'ready' })}
        onError={() => setLoad({ key, state: 'error' })}
        className={`absolute inset-0 h-full w-full object-contain ${fade} ${state === 'ready' ? 'opacity-100' : 'opacity-0'}`}
      />

      {state === 'ready' && steps.map((s, index) => (
        <div key={`${slide}-${index}`} aria-hidden="true" data-reveal-step={index + 1} data-revealed={index < step ? 'true' : 'false'}>
          {s.rects.map((r, j) => (
            <div
              key={j}
              className={`absolute pointer-events-none ${reduceMotion ? '' : 'transition-opacity duration-500 ease-out'}`}
              style={{
                left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%`,
                background: r.c,
                // Sub-pixel spread hides anti-aliasing seams between neighbouring covers.
                boxShadow: `0 0 0 0.75px ${r.c}`,
                opacity: index < step ? 0 : 1,
              }}
            />
          ))}
        </div>
      ))}

      {state === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#F3F6F9]" role="status">
          <Loader2 className={`h-8 w-8 text-[#007F91] ${reduceMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
          <span className="sr-only">جارٍ تحميل الشريحة {slide}</span>
        </div>
      )}

      {state === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#F3F6F9] p-4 text-center text-[#102A43]" role="alert">
          <AlertTriangle className="h-8 w-8 text-[#B45309]" aria-hidden="true" />
          <p className="text-sm font-bold">تعذّر تحميل الشريحة {slide}.</p>
          <button type="button" className="deck-btn deck-btn-light" onClick={() => setAttempt((n) => n + 1)}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            إعادة المحاولة
          </button>
        </div>
      )}

      {blackout && <div className="absolute inset-0 bg-black" data-testid="deck-blackout" aria-label="الشاشة معتّمة مؤقتاً" role="img" />}
    </div>
  );
}
