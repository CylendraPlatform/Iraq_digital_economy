import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { Clock, Download, Headphones, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { SectionHeader } from '../components/primitives';
import { isMediaReady, podcastEpisode, siteConfig } from '../config/site';

const SKIP_SECONDS = 15;
const DEFAULT_VOLUME = 0.8;

type PlayerState = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';

const STATE_LABEL: Record<PlayerState, string> = {
  idle: 'جاهز للتشغيل',
  loading: 'جارٍ تحميل الصوت…',
  playing: 'قيد التشغيل',
  paused: 'متوقف مؤقتاً',
  ended: 'انتهت الحلقة',
  error: 'تعذّر تحميل الملف الصوتي',
};

/** 0:00 or 1:02:03. An em dash until the real duration is known. */
function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function spokenTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return 'غير معروفة بعد';
  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)} دقيقة و${total % 60} ثانية`;
}

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميغابايت`;
}

/** Built-in cover shown until an approved episode photo is set in content-manifest.json. */
function CoverArtwork() {
  return (
    <svg viewBox="0 0 640 360" className="w-full h-full" role="img" aria-label="غلاف توضيحي للحلقة: ميكروفونا استوديو متقابلان">
      <defs>
        <linearGradient id="podcast-cover-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(var(--c-navy))" />
          <stop offset="1" stopColor="rgb(var(--c-navy-2))" />
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#podcast-cover-bg)" />
      <g stroke="rgb(var(--c-teal-2))" strokeOpacity="0.18">
        {Array.from({ length: 15 }, (_, i) => (
          <line key={`v${i}`} x1={i * 46} y1="0" x2={i * 46} y2="360" />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 46} x2="640" y2={i * 46} />
        ))}
      </g>
      {[200, 440].map((cx) => (
        <g key={cx} fill="none" stroke="rgb(var(--c-teal-2))" strokeWidth="6" strokeLinecap="round">
          <rect x={cx - 34} y="104" width="68" height="112" rx="34" fill="rgb(var(--c-teal-2) / 0.16)" />
          <path d={`M${cx - 54} 176 a54 54 0 0 0 108 0`} />
          <line x1={cx} y1="230" x2={cx} y2="262" />
          <line x1={cx - 30} y1="264" x2={cx + 30} y2="264" />
        </g>
      ))}
      <g fill="rgb(var(--c-teal-2))" opacity="0.55">
        {[0.4, 0.7, 1, 0.6, 0.85, 0.5].map((h, i) => (
          <rect key={i} x={292 + i * 10} y={180 - h * 28} width="5" height={h * 56} rx="2.5" />
        ))}
      </g>
    </svg>
  );
}

function StatusPill({ ready }: { readonly ready: boolean }) {
  return (
    <span className={ready
      ? 'shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold bg-teal-soft text-teal'
      : 'shrink-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold bg-caution-soft text-caution'}>
      {!ready && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
      {ready ? 'متاح' : 'قيد الإعداد'}
    </span>
  );
}

interface PlayerProps {
  readonly src: string;
  readonly downloadName: string;
  readonly duration: number;
  readonly onDuration: (seconds: number) => void;
}

/** Custom controls over a real <audio> element: every value shown comes from that element. */
function PodcastPlayer({ src, downloadName, duration, onDuration }: PlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const seekId = useId();
  const volumeId = useId();
  const [state, setState] = useState<PlayerState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = DEFAULT_VOLUME;
  }, []);

  const knownDuration = Number.isFinite(duration) && duration > 0;
  const progress = knownDuration ? Math.min(currentTime / duration, 1) : 0;
  const playing = state === 'playing';

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setState('loading');
    audio.play().catch(() => setState('error'));
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    const next = Math.min(Math.max(seconds, 0), audio.duration);
    audio.currentTime = next;
    setCurrentTime(next);
  }, []);

  const onVolume = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value);
    setVolume(next);
    setMuted(next === 0);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = next;
      audio.muted = next === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  }, []);

  const iconButton = 'w-11 h-11 rounded-full border border-line text-navy flex items-center justify-center hover:border-teal hover:text-teal disabled:opacity-40';

  return (
    <div className="mt-7" data-testid="podcast-player">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => onDuration(event.currentTarget.duration)}
        onDurationChange={(event) => onDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlaying={() => setState('playing')}
        onPause={(event) => setState(event.currentTarget.ended ? 'ended' : 'paused')}
        onWaiting={() => setState('loading')}
        onEnded={() => setState('ended')}
        onError={() => setState('error')}
      />

      {/* Plain progress bar from currentTime / duration. No waveform is drawn: none is derived from the audio. */}
      <div className="h-1.5 rounded-full bg-teal/15 overflow-hidden" aria-hidden="true" data-testid="podcast-progress">
        <span className="block h-full bg-teal transition-[width]" style={{ width: `${progress * 100}%` }} />
      </div>

      <label htmlFor={seekId} className="sr-only">موضع التشغيل في الحلقة</label>
      <input
        id={seekId}
        type="range"
        min={0}
        max={knownDuration ? Math.floor(duration) : 0}
        step={1}
        value={knownDuration ? Math.floor(currentTime) : 0}
        disabled={!knownDuration}
        onChange={(event) => seekTo(Number(event.target.value))}
        aria-valuetext={`${spokenTime(currentTime)} من ${spokenTime(duration)}`}
        className="mt-3 w-full accent-[rgb(var(--c-teal))] cursor-pointer disabled:cursor-not-allowed"
      />
      {/* Same direction as the RTL slider: elapsed time sits at its start (right), total at its end. */}
      <div className="mt-1 flex justify-between text-sm text-subtle tabular-nums">
        <span dir="ltr" data-testid="podcast-current">{formatTime(currentTime)}</span>
        <span dir="ltr" data-testid="podcast-total">{knownDuration ? formatTime(duration) : '—'}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <button type="button" onClick={() => seekTo(currentTime - SKIP_SECONDS)} disabled={!knownDuration} aria-label={`رجوع ${SKIP_SECONDS} ثانية`} className={iconButton}>
          <RotateCcw className="w-5 h-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={togglePlay} aria-label={playing ? 'إيقاف البودكاست مؤقتاً' : 'تشغيل البودكاست'} className="w-14 h-14 rounded-full bg-teal text-white flex items-center justify-center shadow-md hover:bg-teal/90 focus-visible:ring-4 focus-visible:ring-teal/30">
          {playing ? <Pause className="w-6 h-6" aria-hidden="true" /> : <Play className="w-6 h-6" aria-hidden="true" />}
        </button>
        <button type="button" onClick={() => seekTo(currentTime + SKIP_SECONDS)} disabled={!knownDuration} aria-label={`تقديم ${SKIP_SECONDS} ثانية`} className={iconButton}>
          <RotateCw className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 min-w-[9rem] flex-1">
          <button type="button" onClick={toggleMute} aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'} aria-pressed={muted} className="w-9 h-9 shrink-0 rounded-full text-navy flex items-center justify-center hover:text-teal">
            {muted ? <VolumeX className="w-5 h-5" aria-hidden="true" /> : <Volume2 className="w-5 h-5" aria-hidden="true" />}
          </button>
          <label htmlFor={volumeId} className="sr-only">مستوى الصوت</label>
          <input id={volumeId} type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={onVolume} aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)}٪`} className="w-full accent-[rgb(var(--c-teal))] cursor-pointer" />
        </div>

        <a href={src} download={downloadName || true} className="btn btn-outline !min-h-[2.75rem] !py-2 !px-4 text-sm">
          <Download className="w-4 h-4" aria-hidden="true" />
          تنزيل الحلقة
        </a>
      </div>

      <p role="status" aria-live="polite" className="mt-3 text-sm font-medium text-teal" data-testid="podcast-state">
        {STATE_LABEL[state]}
      </p>
    </div>
  );
}

function DetailRow({ label, value, ltr = false }: { readonly label: string; readonly value: string; readonly ltr?: boolean }) {
  return (
    <div className="flex justify-between gap-4 p-4">
      <dt className="text-subtle">{label}</dt>
      <dd className="font-bold text-navy text-left tabular-nums" dir={ltr ? 'ltr' : undefined}>{value}</dd>
    </div>
  );
}

interface PodcastSectionProps {
  /** Section classes, so the block keeps the alternating background of the media area. */
  readonly className: string;
}

export default function PodcastSection({ className }: PodcastSectionProps) {
  const asset = siteConfig.media.podcast;
  const ready = isMediaReady(asset);
  const [duration, setDuration] = useState(Number.NaN);
  const knownDuration = ready && Number.isFinite(duration) && duration > 0;
  const titleId = 'media-podcast-title';

  if (!asset.enabled) return null;

  return (
    <section id="media-podcast" aria-labelledby={titleId} data-media-kind="podcast" className={className}>
      <div className="container-page">
        <SectionHeader
          overline="البودكاست"
          title="بودكاست المشروع"
          intro="حلقة صوتية مرافقة لعرض المشروع، يمكن الاستماع إليها هنا أو تنزيلها ضمن الجلسة المحمية."
          titleId={titleId}
        />

        <article className="card overflow-hidden grid lg:grid-cols-[1.05fr_1fr]" aria-label="الحلقة ومشغّل الصوت" data-testid="podcast-episode">
          <figure className="relative aspect-video lg:aspect-auto lg:min-h-full bg-navy" data-testid="podcast-cover">
            {podcastEpisode.cover ? (
              <img src={podcastEpisode.cover} alt={podcastEpisode.coverAlt} className="absolute inset-0 w-full h-full object-cover" loading="lazy" decoding="async" />
            ) : (
              <CoverArtwork />
            )}
            <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal px-3 py-1 text-xs font-bold text-white shadow">
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                بودكاست
              </span>
              {knownDuration && (
                <span className="rounded-full bg-navy/85 px-3 py-1 text-xs font-bold text-white tabular-nums shadow" dir="ltr">
                  {formatTime(duration)}
                </span>
              )}
            </div>
          </figure>

          <div className="p-5 sm:p-8 border-t-4 lg:border-t-0 lg:border-s-4 border-teal">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-bold text-teal">حلقة صوتية</p>
              <StatusPill ready={ready} />
            </div>
            <h3 className="mt-2 text-xl sm:text-2xl font-extrabold text-navy leading-[1.6]">{asset.title || 'بودكاست المشروع'}</h3>
            {podcastEpisode.description && <p className="mt-3 text-ink/80 leading-8">{podcastEpisode.description}</p>}
            <ul className="mt-4 flex flex-wrap gap-2" aria-label="معلومات الملف">
              <li className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-navy tabular-nums" dir="ltr">{knownDuration ? formatTime(duration) : '—'}</li>
              {podcastEpisode.format && <li className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-navy">{podcastEpisode.format}</li>}
              {podcastEpisode.sizeBytes > 0 && <li className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-navy">{formatMegabytes(podcastEpisode.sizeBytes)}</li>}
            </ul>

            {ready ? (
              <PodcastPlayer src={asset.src} downloadName={asset.downloadName} duration={duration} onDuration={setDuration} />
            ) : (
              <div className="mt-6 aspect-[3/1] rounded-2xl border border-dashed border-navy/25 grid-backdrop bg-paper flex flex-col items-center justify-center gap-3 text-subtle" data-placeholder="media">
                <Headphones className="w-8 h-8 text-teal" aria-hidden="true" />
                <span className="text-sm">مشغّل البودكاست</span>
              </div>
            )}
          </div>
        </article>

        <div className="mt-8 grid lg:grid-cols-[1.5fr_1fr] gap-6 lg:gap-10 items-start">
          <div>
            <h3 className="text-xl font-bold text-navy">ما الذي ستسمعه؟</h3>
            {podcastEpisode.topics.length > 0 ? (
              <ol className="mt-5 space-y-3" data-testid="podcast-topics">
                {podcastEpisode.topics.map((topic, index) => (
                  <li key={topic} className="card p-4 sm:p-5 flex items-start gap-4">
                    <span className="w-8 h-8 shrink-0 rounded-full bg-teal-soft text-teal text-sm font-bold flex items-center justify-center">{index + 1}</span>
                    <span className="text-ink leading-8">{topic}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 card p-5 text-subtle leading-8" data-testid="podcast-topics-pending">
                تُضاف محاور الحلقة هنا بعد مراجعة نصّها المكتوب. لم تُعتمد قائمة المحاور بعد، لذلك لا نعرض محاور غير موثّقة.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-xl font-bold text-navy">تفاصيل الحلقة</h3>
            <dl className="mt-5 card divide-y divide-line" data-testid="podcast-details">
              <DetailRow label="المدة" value={knownDuration ? formatTime(duration) : '—'} ltr />
              {podcastEpisode.format && <DetailRow label="صيغة الملف" value={podcastEpisode.format} />}
              {podcastEpisode.sizeBytes > 0 && <DetailRow label="حجم الملف" value={formatMegabytes(podcastEpisode.sizeBytes)} />}
              <DetailRow label="الإتاحة" value={ready ? 'استماع وتنزيل ضمن الجلسة المحمية' : 'قيد الإعداد'} />
            </dl>
            {asset.note && <p className="mt-3 text-sm text-subtle leading-7">{asset.note}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
