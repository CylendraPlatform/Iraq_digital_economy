import { ArrowRight, FlaskConical } from 'lucide-react';
import SessionHeaderControls from '../components/auth/SessionHeaderControls';
import { BrandMark } from '../components/primitives';
import { siteConfig } from '../config/site';

/**
 * Protected technical lab. The previous project's prototypes were removed; this
 * page stays as an authenticated placeholder until prototypes for the new
 * project exist. Access control for /lab is unchanged.
 */
export default function PrototypeLabPage() {
  return (
    <div dir="rtl" lang="ar" className="min-h-[100dvh] flex flex-col bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="container-page h-[4.5rem] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-navy truncate">{siteConfig.name.ar} — المختبر الفني</h1>
              <p className="text-xs text-subtle">مساحة محمية للنماذج التجريبية</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a href="/proposal" className="btn btn-outline !min-h-[2.5rem] !py-2 !px-3 text-sm">
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">العودة إلى العرض</span>
            </a>
            <SessionHeaderControls />
          </div>
        </div>
      </header>

      <main className="flex-1 container-page max-w-2xl py-16 text-center">
        <span className="mx-auto w-14 h-14 rounded-2xl bg-teal-soft text-teal flex items-center justify-center">
          <FlaskConical className="w-7 h-7" aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-2xl font-extrabold text-navy">لا توجد نماذج تجريبية بعد</h2>
        <p className="mt-3 leading-8 text-subtle">
          ستُضاف هنا نماذج تجريبية توضيحية عند إعدادها. أي نموذج يُعرض في هذه المساحة سيكون للنقاش الفني فقط، ولا يمثل منصة عاملة أو خدمة مالية.
        </p>
      </main>

      <footer className="border-t border-line bg-surface py-5 text-center text-xs text-subtle">
        © {siteConfig.copyrightYear} {siteConfig.name.ar}
      </footer>
    </div>
  );
}
