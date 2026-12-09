import { Clock, Download, FileText, PlayCircle, Presentation } from 'lucide-react';
import type { ReactNode } from 'react';
import { SectionHeader } from '../components/primitives';
import { isMediaReady, siteConfig, type MediaAsset } from '../config/site';

function StatusBadge({ asset }: { readonly asset: MediaAsset }) {
  const ready = isMediaReady(asset);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${ready ? 'bg-teal-soft text-teal' : 'bg-caution-soft text-caution'}`}>
      {!ready && <Clock className="w-3.5 h-3.5" aria-hidden="true" />}
      {ready ? 'متاح' : 'قيد الإعداد'}
    </span>
  );
}

interface MediaCardProps {
  readonly asset: MediaAsset;
  readonly icon: ReactNode;
  readonly fallbackTitle: string;
  readonly children?: ReactNode;
  readonly downloadLabel: string;
}

function MediaCard({ asset, icon, fallbackTitle, children, downloadLabel }: MediaCardProps) {
  const ready = isMediaReady(asset);
  return (
    <article className="card p-6 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <span className="w-11 h-11 rounded-xl bg-navy text-white flex items-center justify-center">{icon}</span>
        <StatusBadge asset={asset} />
      </div>
      <h3 className="mt-4 text-lg font-bold text-navy">{asset.title || fallbackTitle}</h3>
      <div className="mt-4 flex-1">{children}</div>
      {ready ? (
        <a href={asset.src} download={asset.downloadName || true} className="btn btn-outline mt-5">
          <Download className="w-4 h-4" aria-hidden="true" />
          {downloadLabel}
        </a>
      ) : (
        <p className="mt-5 text-sm text-subtle leading-7">{asset.note || 'سيُتاح عند اعتماد النسخة النهائية.'}</p>
      )}
    </article>
  );
}

function PlaceholderFrame({ label, icon }: { readonly label: string; readonly icon: ReactNode }) {
  return (
    <div className="aspect-video rounded-xl border border-dashed border-navy/25 grid-backdrop bg-paper flex flex-col items-center justify-center gap-2 text-subtle" data-placeholder="media">
      {icon}
      <span className="text-sm">{label}</span>
    </div>
  );
}

export default function MediaCenter() {
  const { document, presentation, video } = siteConfig.media;
  const cards = [document, presentation, video].filter((asset) => asset.enabled);
  if (!siteConfig.features.showMediaCenter || cards.length === 0) return null;

  return (
    <section id="media" aria-labelledby="media-title" className="section">
      <div className="container-page">
        <SectionHeader
          overline="الوثائق والعرض"
          title="مواد المشروع"
          intro="تُضاف هنا الوثيقة والعرض التقديمي والفيديو التعريفي عند اعتماد نسخها. لا تُعرض أي ملفات قبل جاهزيتها."
          titleId="media-title"
        />
        <div className="grid md:grid-cols-3 gap-5">
          {document.enabled && (
            <MediaCard asset={document} icon={<FileText className="w-5 h-5" aria-hidden="true" />} fallbackTitle="وثيقة المشروع" downloadLabel="تحميل الوثيقة">
              <PlaceholderFrame label="معاينة الوثيقة" icon={<FileText className="w-8 h-8" aria-hidden="true" />} />
            </MediaCard>
          )}
          {presentation.enabled && (
            <MediaCard asset={presentation} icon={<Presentation className="w-5 h-5" aria-hidden="true" />} fallbackTitle="العرض التقديمي" downloadLabel="تحميل العرض">
              {isMediaReady(presentation) ? (
                <iframe title={presentation.title || 'العرض التقديمي'} src={presentation.src} className="w-full aspect-video rounded-xl border border-line" loading="lazy" />
              ) : (
                <PlaceholderFrame label="معاينة الشرائح" icon={<Presentation className="w-8 h-8" aria-hidden="true" />} />
              )}
            </MediaCard>
          )}
          {video.enabled && (
            <MediaCard asset={video} icon={<PlayCircle className="w-5 h-5" aria-hidden="true" />} fallbackTitle="الفيديو التعريفي" downloadLabel="تحميل الفيديو">
              {isMediaReady(video) ? (
                <video controls preload="metadata" poster={video.poster || undefined} className="w-full aspect-video rounded-xl bg-navy" src={video.src}>
                  متصفحك لا يدعم تشغيل الفيديو.
                </video>
              ) : (
                <PlaceholderFrame label="إطار الفيديو" icon={<PlayCircle className="w-8 h-8" aria-hidden="true" />} />
              )}
            </MediaCard>
          )}
        </div>
      </div>
    </section>
  );
}
