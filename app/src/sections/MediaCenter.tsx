import { Clock, Download, FileText, Headphones, PlayCircle, Presentation } from 'lucide-react';
import type { ReactNode } from 'react';
import { SectionHeader } from '../components/primitives';
import { isMediaReady, siteConfig, type MediaAsset } from '../config/site';

type MediaKind = 'document' | 'presentation' | 'video' | 'podcast';

/** Background per block, alternating like the rest of the page so consecutive media sections read as separate. */
const SECTION_TONE = {
  plain: '',
  surface: ' bg-surface border-y border-line',
  sand: ' bg-sand/60 border-y border-line',
} as const;

type SectionTone = keyof typeof SECTION_TONE;

interface MediaBlockProps {
  readonly id: string;
  readonly kind: MediaKind;
  readonly asset: MediaAsset;
  readonly icon: ReactNode;
  readonly overline: string;
  readonly title: string;
  readonly intro: string;
  readonly previewLabel: string;
  readonly downloadLabel: string;
  readonly tone: SectionTone;
}

function StatusBadge({ asset }: { readonly asset: MediaAsset }) {
  const ready = isMediaReady(asset);
  return (
    <span className={ready
      ? 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold bg-teal-soft text-teal'
      : 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold bg-caution-soft text-caution'}>
      {!ready && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
      {ready ? 'متاح' : 'قيد الإعداد'}
    </span>
  );
}

function PlaceholderFrame({ kind, label, icon }: { readonly kind: MediaKind; readonly label: string; readonly icon: ReactNode }) {
  const ratio = kind === 'podcast' ? 'aspect-[3/1]' : 'aspect-video';
  return (
    <div className={`w-full ${ratio} rounded-2xl border border-dashed border-navy/25 grid-backdrop bg-paper flex flex-col items-center justify-center gap-3 text-subtle`} data-placeholder="media">
      <span className="w-14 h-14 rounded-2xl bg-teal-soft text-teal flex items-center justify-center">{icon}</span>
      <span className="text-sm">{label}</span>
    </div>
  );
}

function MediaPreview({ kind, asset, title, label, icon }: {
  readonly kind: MediaKind;
  readonly asset: MediaAsset;
  readonly title: string;
  readonly label: string;
  readonly icon: ReactNode;
}) {
  if (!isMediaReady(asset)) return <PlaceholderFrame kind={kind} label={label} icon={icon} />;

  if (kind === 'video') {
    return (
      <video controls preload="metadata" poster={asset.poster || undefined} className="w-full aspect-video rounded-2xl bg-navy" src={asset.src}>
        متصفحك لا يدعم تشغيل الفيديو.
      </video>
    );
  }
  if (kind === 'podcast') {
    return <div className="w-full min-h-44 rounded-2xl border border-line bg-paper p-6 flex items-center"><audio controls preload="metadata" aria-label={title} className="w-full" src={asset.src}>متصفحك لا يدعم تشغيل الصوت.</audio></div>;
  }
  return <iframe title={asset.title || title} src={asset.src} className="w-full aspect-video rounded-2xl border border-line bg-white" loading="lazy" />;
}

function MediaBlock({ id, kind, asset, icon, overline, title, intro, previewLabel, downloadLabel, tone }: MediaBlockProps) {
  if (!asset.enabled) return null;
  const titleId = id + '-title';
  const ready = isMediaReady(asset);

  return (
    <section id={id} aria-labelledby={titleId} data-media-kind={kind} className={`section${SECTION_TONE[tone]}`}>
      <div className="container-page">
        <SectionHeader overline={overline} title={title} intro={intro} titleId={titleId} />
        <div className="grid lg:grid-cols-[1.15fr_.85fr] items-stretch gap-6">
          <div className="card p-3 sm:p-5 flex items-center">
            <MediaPreview kind={kind} asset={asset} title={title} label={previewLabel} icon={icon} />
          </div>
          <article className="card p-6 sm:p-8 flex flex-col justify-center">
            <div className="flex items-start justify-between gap-4">
              <span className="w-12 h-12 rounded-2xl bg-navy text-white flex items-center justify-center">{icon}</span>
              <StatusBadge asset={asset} />
            </div>
            <h3 className="mt-5 text-xl font-bold text-navy">{asset.title || title}</h3>
            <p className="mt-3 text-subtle leading-8">{ready ? intro : asset.note || 'سيُتاح هذا المحتوى عند اعتماد نسخته النهائية.'}</p>
            {ready && (
              <a href={asset.src} download={asset.downloadName || true} className="btn btn-outline mt-6 self-start">
                <Download className="w-4 h-4" aria-hidden="true" />
                {downloadLabel}
              </a>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

export default function MediaCenter() {
  if (!siteConfig.features.showMediaCenter) return null;

  return (
    <>
      <MediaBlock
        id="media-document"
        kind="document"
        tone="plain"
        asset={siteConfig.media.document}
        icon={<FileText className="w-6 h-6" aria-hidden="true" />}
        overline="وثائق المشروع"
        title="وثيقة التصوّر الأولي للمنظومة"
        intro="تُعرض الوثيقة هنا عند اعتماد نسختها الأولى."
        previewLabel="معاينة الوثيقة"
        downloadLabel="تحميل الوثيقة"
      />
      <MediaBlock
        id="media-presentation"
        kind="presentation"
        tone="sand"
        asset={siteConfig.media.presentation}
        icon={<Presentation className="w-6 h-6" aria-hidden="true" />}
        overline="العرض التقديمي"
        title="العرض التقديمي للمشروع"
        intro="يعرض هذا القسم الشرائح التعريفية بالمشروع عند اعتماد النسخة النهائية."
        previewLabel="معاينة الشرائح"
        downloadLabel="تحميل العرض"
      />
      <MediaBlock
        id="media-podcast"
        kind="podcast"
        tone="surface"
        asset={siteConfig.media.podcast}
        icon={<Headphones className="w-6 h-6" aria-hidden="true" />}
        overline="البودكاست"
        title="بودكاست المشروع"
        intro="مساحة مستقلة للاستماع إلى الحلقة التعريفية بالصوت."
        previewLabel="مشغل البودكاست"
        downloadLabel="تحميل الحلقة"
      />
      <MediaBlock
        id="media-video"
        kind="video"
        tone="plain"
        asset={siteConfig.media.video}
        icon={<PlayCircle className="w-6 h-6" aria-hidden="true" />}
        overline="الفيديو التعريفي"
        title="فيديو تعريفي بالمشروع"
        intro="يعرض هذا القسم التصوّر المرئي للمنظومة ومراحلها المقترحة."
        previewLabel="مساحة الفيديو التعريفي"
        downloadLabel="تحميل الفيديو"
      />
    </>
  );
}
