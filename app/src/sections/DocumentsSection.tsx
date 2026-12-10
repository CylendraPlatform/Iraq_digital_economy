import { BookOpenText, CheckCircle2, Clock, Download, Layers3, type LucideIcon } from 'lucide-react';
import { SectionHeader } from '../components/primitives';
import { isMediaReady, siteConfig } from '../config/site';

/**
 * Project documents: the strategic investment study (40-page PDF) and the technical architecture
 * blueprint V1.1 (33-page PDF). Page counts and sizes are read from the files in public/documentations.
 * A card shows its file details and download only when its manifest entry is ready.
 */

const STUDY_PAGES = 40;
const STUDY_SIZE_LABEL = '0.7 ميغابايت';
const BLUEPRINT_PAGES = 33;
const BLUEPRINT_SIZE_LABEL = '1.3 ميغابايت';

interface DocumentCardProps {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly english: string;
  readonly description: string;
  readonly ready: boolean;
  readonly testId: string;
  readonly meta?: readonly string[];
  readonly href?: string;
  readonly downloadName?: string;
}

function StatusBadge({ ready }: { readonly ready: boolean }) {
  return ready ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 text-xs font-bold text-teal">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      متوفرة
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-caution-soft px-3 py-1 text-xs font-bold text-caution">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      قيد الإعداد
    </span>
  );
}

function DocumentCard({ icon: Icon, title, english, description, ready, testId, meta, href, downloadName }: DocumentCardProps) {
  return (
    <article
      className={`relative flex h-full flex-col overflow-hidden rounded-3xl border bg-surface ${
        ready ? 'border-line shadow-sm' : 'border-dashed border-navy/25'
      }`}
      data-testid={testId}
      data-document-status={ready ? 'ready' : 'preparing'}
    >
      <span className={`h-1.5 ${ready ? 'bg-teal' : 'bg-navy/15'}`} aria-hidden="true" />
      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
              ready ? 'bg-navy text-white' : 'bg-sand text-navy'
            }`}
          >
            <Icon className="h-7 w-7" aria-hidden="true" />
          </span>
          <StatusBadge ready={ready} />
        </div>

        <h3 className="mt-6 text-2xl font-extrabold leading-snug text-navy">{title}</h3>
        <p className="mt-1 text-sm font-semibold text-teal" dir="ltr" lang="en">
          <span className="block text-end">{english}</span>
        </p>
        <p className="mt-4 leading-8 text-subtle">{description}</p>

        {meta && meta.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="تفاصيل الملف">
            {meta.map((item) => (
              <li key={item} className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-navy">
                {item}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-7">
          {ready && href ? (
            <a href={href} download={downloadName || true} className="btn btn-primary w-full sm:w-auto" data-testid={`${testId}-download`}>
              <Download className="h-4 w-4" aria-hidden="true" />
              تحميل PDF
            </a>
          ) : (
            <p className="flex items-center gap-2 rounded-xl bg-paper px-4 py-3 text-sm font-bold text-subtle" role="note">
              <Clock className="h-4 w-4 shrink-0 text-caution" aria-hidden="true" />
              ستُتاح الوثيقة هنا عند اكتمال إعدادها واعتمادها.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function DocumentsSection() {
  const study = siteConfig.media.document;
  if (!study.enabled) return null;
  const studyReady = isMediaReady(study);
  const blueprint = siteConfig.media.blueprint;
  const blueprintReady = blueprint.enabled && isMediaReady(blueprint);

  return (
    <section id="media-document" aria-labelledby="media-document-title" data-media-kind="document" className="section">
      <div className="container-page">
        <SectionHeader overline="وثائق المشروع" title="الدراسة الاستثمارية والمخطط التقني" titleId="media-document-title" />
        <div className="grid gap-6 lg:grid-cols-2">
          <DocumentCard
            testId="doc-study"
            icon={BookOpenText}
            title="الوثيقة الاستثمارية"
            english="Strategic Investment Study"
            description="دراسة شاملة للرؤية الاقتصادية، وحجم السوق، والمنصة العراقية للعملات المشفرة، ومشروع IraqChain، ونماذج الإيرادات، والمتطلبات التنظيمية والشراكة الاستراتيجية."
            ready={studyReady}
            meta={studyReady ? [`${STUDY_PAGES} صفحة`, 'PDF', STUDY_SIZE_LABEL] : undefined}
            href={studyReady ? study.src : undefined}
            downloadName={study.downloadName}
          />
          <DocumentCard
            testId="doc-blueprint"
            icon={Layers3}
            title="المخطط المعماري والتقني"
            english="Technical Architecture & Execution Blueprint"
            description="معمارية المنصة المركزية، وشبكة IraqChain، والأمن والحفظ، والامتثال، والتكاملات المصرفية، وخطة التنفيذ والاختبارات."
            ready={blueprintReady}
            meta={blueprintReady ? [`${BLUEPRINT_PAGES} صفحة`, 'PDF', 'الإصدار 1.1', BLUEPRINT_SIZE_LABEL] : undefined}
            href={blueprintReady ? blueprint.src : undefined}
            downloadName={blueprint.downloadName}
          />
        </div>
      </div>
    </section>
  );
}
