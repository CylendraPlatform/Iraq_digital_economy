import { useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, Grid3x3, Maximize, MonitorPlay, PanelsTopLeft } from 'lucide-react';
import SlideStage from './SlideStage';
import ThumbnailStrip from './ThumbnailStrip';
import PresenterShow, { type ShowView } from './PresenterShow';
import { OverviewDialog } from './DeckDialogs';
import { PDF_DOWNLOAD_NAME, PDF_SIZE_BYTES, SLIDE_COUNT, slidesWithReveal, stepCount } from './deck';
import { clampSlide } from './model';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { isMediaReady, siteConfig } from '../../config/site';

interface ShowRequest {
  readonly progressive: boolean;
  readonly view: ShowView;
}

const PDF_SIZE_LABEL = `${(PDF_SIZE_BYTES / (1024 * 1024)).toFixed(1)} ميغابايت`;

/** Browse keys inside the viewer only (it must have focus), so page scrolling keys elsewhere keep working. */
function browseKey(key: string): 'next' | 'prev' | 'first' | 'last' | null {
  if (key === 'ArrowRight' || key === 'PageDown') return 'next';
  if (key === 'ArrowLeft' || key === 'PageUp') return 'prev';
  if (key === 'Home') return 'first';
  if (key === 'End') return 'last';
  return null;
}

function requestDocumentFullscreen(): void {
  const root = document.documentElement;
  if (!document.fullscreenElement && typeof root.requestFullscreen === 'function') {
    root.requestFullscreen().catch(() => undefined);
  }
}

/** The investment deck inside the site: a 16:9 viewer, toolbar, thumbnail strip, PDF and the interactive show. */
export default function PresentationSection() {
  const asset = siteConfig.media.presentation;
  const reduceMotion = useReducedMotion();
  const [slide, setSlide] = useState(1);
  const [show, setShow] = useState<ShowRequest | null>(null);
  const [overview, setOverview] = useState(false);

  if (!asset.enabled) return null;
  const pdfReady = isMediaReady(asset);
  const go = (n: number) => setSlide(clampSlide(n));
  const revealCount = slidesWithReveal().length;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target !== event.currentTarget) return;
    const action = browseKey(event.key);
    if (!action) return;
    event.preventDefault();
    if (action === 'next') go(slide + 1);
    else if (action === 'prev') go(slide - 1);
    else if (action === 'first') go(1);
    else go(SLIDE_COUNT);
  };

  const openShow = (request: ShowRequest, wantFullscreen: boolean) => {
    if (wantFullscreen) requestDocumentFullscreen();
    setShow(request);
  };

  return (
    <section
      id="media-presentation"
      aria-labelledby="media-presentation-title"
      data-media-kind="presentation"
      className="section bg-[#102A43] text-white"
    >
      <div className="container-page">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between mb-8 sm:mb-10">
          <div className="max-w-3xl">
            <span className="overline !text-[#38C6D6]">العرض الاستثماري · 2027–2035</span>
            <h2 id="media-presentation-title" className="heading-section mt-3 !text-white">استعرض العرض الاستثماري للمشروع</h2>
            <p className="lead-text mt-4 !text-white/75">
              44 شريحة تستعرض التحول العالمي، والفرصة العراقية، والمنصة الوطنية للعملات المشفرة، ومشروع IraqChain، والرؤية الاستثمارية حتى عام 2035.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="deck-btn deck-btn-primary" onClick={() => openShow({ progressive: true, view: 'stage' }, true)} data-testid="start-show">
              <MonitorPlay className="h-4 w-4" aria-hidden="true" /> بدء العرض التفاعلي
            </button>
            <button type="button" className="deck-btn deck-btn-ghost" onClick={() => openShow({ progressive: true, view: 'console' }, false)} data-testid="start-presenter">
              <PanelsTopLeft className="h-4 w-4" aria-hidden="true" /> واجهة المقدم
            </button>
          </div>
        </div>

        <div
          className="rounded-2xl bg-[#0B2036] p-2 sm:p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38C6D6]"
          tabIndex={0}
          onKeyDown={onKeyDown}
          role="region"
          aria-roledescription="عارض الشرائح"
          aria-label={`عارض العرض الاستثماري، الشريحة ${slide} من ${SLIDE_COUNT}. استخدم الأسهم للتنقل.`}
          data-testid="deck-viewer"
        >
          <SlideStage slide={slide} step={stepCount(slide)} reduceMotion={reduceMotion} testId="deck-stage" />

          <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button type="button" className="deck-icon-btn" onClick={() => go(slide - 1)} disabled={slide === 1} aria-label="الشريحة السابقة" data-testid="deck-prev">
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <p className="min-w-[8.5rem] text-center text-sm font-bold tabular-nums" aria-live="polite" data-testid="deck-counter">
                الشريحة {slide} من {SLIDE_COUNT}
              </p>
              <button type="button" className="deck-icon-btn" onClick={() => go(slide + 1)} disabled={slide === SLIDE_COUNT} aria-label="الشريحة التالية" data-testid="deck-next">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className="deck-icon-btn" onClick={() => setOverview(true)} aria-label="جميع الشرائح" title="جميع الشرائح" data-testid="deck-overview-open">
                <Grid3x3 className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" className="deck-icon-btn" onClick={() => openShow({ progressive: false, view: 'stage' }, true)} aria-label="ملء الشاشة" title="ملء الشاشة" data-testid="deck-fullscreen">
                <Maximize className="h-5 w-5" aria-hidden="true" />
              </button>
              {pdfReady && (
                <>
                  <a href={asset.src} target="_blank" rel="noopener" className="deck-btn deck-btn-ghost" data-testid="deck-pdf-open">
                    <ExternalLink className="h-4 w-4" aria-hidden="true" /> فتح PDF
                  </a>
                  <a href={asset.src} download={asset.downloadName || PDF_DOWNLOAD_NAME} className="deck-btn deck-btn-primary" data-testid="deck-pdf-download">
                    <Download className="h-4 w-4" aria-hidden="true" /> تحميل العرض PDF
                    <span className="text-xs font-normal text-white/75">({PDF_SIZE_LABEL})</span>
                  </a>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <ThumbnailStrip current={slide} onSelect={go} reduceMotion={reduceMotion} />
        </div>

        <p className="mt-3 text-xs leading-6 text-white/55">
          في العرض التفاعلي تُكشف عناصر {revealCount} شريحة تدريجياً حسب تسلسلها؛ والشريحة الأولى (الغلاف) تُعرض كاملة.
          مفاتيح العرض: المسافة أو Enter أو → للتقدم، ← أو Backspace للرجوع، F لملء الشاشة، G للانتقال إلى رقم، B لتعتيم الشاشة، R لإعادة خطوات الشريحة.
        </p>
      </div>

      <OverviewDialog open={overview} onOpenChange={setOverview} current={slide} onSelect={go} />

      {show && (
        <PresenterShow
          startSlide={slide}
          progressive={show.progressive}
          initialView={show.view}
          reduceMotion={reduceMotion}
          onClose={(last) => { setShow(null); go(last); }}
        />
      )}
    </section>
  );
}
