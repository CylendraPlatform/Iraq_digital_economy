import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { SLIDE_COUNT, thumbSrc } from './deck';

interface ThumbnailStripProps {
  readonly current: number;
  readonly onSelect: (slide: number) => void;
  readonly reduceMotion: boolean;
  readonly label?: string;
}

const SLIDES = Array.from({ length: SLIDE_COUNT }, (_, i) => i + 1);
/** Pointer travel (px) after which a mouse press counts as a drag and the click is swallowed. */
const DRAG_THRESHOLD = 6;

interface DragState {
  readonly startX: number;
  readonly startScroll: number;
  moved: boolean;
}

/** Horizontal, lazily loaded strip of all 44 slides in order (1 on the right, RTL). Keeps the current slide in view. */
export default function ThumbnailStrip({ current, onSelect, reduceMotion, label = 'الصور المصغرة للشرائح' }: ThumbnailStripProps) {
  const listRef = useRef<HTMLOListElement | null>(null);
  const drag = useRef<DragState | null>(null);

  // Mouse drag-to-scroll; touch and pen keep the browser's native scrolling.
  const onPointerDown = (event: PointerEvent<HTMLOListElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !listRef.current) return;
    drag.current = { startX: event.clientX, startScroll: listRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLOListElement>) => {
    const state = drag.current;
    const list = listRef.current;
    if (!state || !list) return;
    const dx = event.clientX - state.startX;
    if (!state.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!state.moved) list.setPointerCapture(event.pointerId);
    state.moved = true;
    list.scrollLeft = state.startScroll - dx;
  };
  const endDrag = (event: PointerEvent<HTMLOListElement>) => {
    if (listRef.current?.hasPointerCapture(event.pointerId)) listRef.current.releasePointerCapture(event.pointerId);
    // Keep the flag until the click that follows this pointerup has been swallowed.
    window.setTimeout(() => { drag.current = null; }, 0);
  };
  const onClickCapture = (event: MouseEvent<HTMLOListElement>) => {
    if (drag.current?.moved) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-thumb="${current}"]`);
    if (!list || !item) return;
    const listBox = list.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    const offset = itemBox.left + itemBox.width / 2 - (listBox.left + listBox.width / 2);
    // Scroll only the strip, never the page.
    list.scrollBy({ left: offset, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [current, reduceMotion]);

  return (
    <nav aria-label={label}>
      <ol
        ref={listRef}
        className="deck-thumbs flex gap-3 overflow-x-auto overscroll-x-contain snap-x pb-3 pt-1 px-1"
        data-testid="deck-thumbs"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
      >
        {SLIDES.map((n) => {
          const active = n === current;
          return (
            <li key={n} className="snap-center shrink-0" data-thumb={n}>
              <button
                type="button"
                onClick={() => onSelect(n)}
                aria-label={`الانتقال إلى الشريحة ${n}`}
                aria-current={active ? 'true' : undefined}
                className={`deck-thumb relative block w-32 sm:w-40 rounded-lg overflow-hidden border-2 bg-white transition-colors ${
                  active ? 'border-[#00A3B8] ring-2 ring-[#00A3B8]/30' : 'border-white/10 hover:border-white/50'
                }`}
              >
                <img
                  src={thumbSrc(n)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  width={160}
                  height={90}
                  className="block w-full aspect-video object-contain bg-white"
                />
                <span
                  className={`absolute bottom-1 start-1 min-w-6 rounded px-1.5 text-center text-[11px] font-bold leading-5 ${
                    active ? 'bg-[#007F91] text-white' : 'bg-[#102A43]/85 text-white'
                  }`}
                  aria-hidden="true"
                >
                  {n}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
