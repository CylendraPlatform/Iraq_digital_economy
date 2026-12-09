import { ArrowRight, ShieldCheck } from 'lucide-react';
import ProposalAccessForm from '../components/auth/ProposalAccessForm';
import { BrandMark } from '../components/primitives';
import { siteConfig } from '../config/site';

export default function PublicLabGatePage() {
  return (
    <div dir="rtl" lang="ar" className="min-h-[100dvh] flex flex-col bg-paper text-ink">
      <header className="border-b border-line bg-surface">
        <div className="container-page h-[4.5rem] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-navy truncate">{siteConfig.name.ar}</p>
              <p className="text-xs text-subtle">المختبر الفني</p>
            </div>
          </div>
          <a href="/proposal" className="btn btn-outline !min-h-[2.5rem] !py-2 !px-3 text-sm">
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة إلى العرض</span>
          </a>
        </div>
      </header>

      <main className="flex-1 container-page max-w-md py-14 text-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-teal-soft text-teal px-3 py-1 text-sm font-bold">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          منطقة محمية لفرق العمل الفنية
        </p>
        <h1 className="mt-5 text-2xl font-extrabold text-navy">دخول المختبر الفني</h1>
        <p className="mt-3 mb-8 text-sm leading-7 text-subtle">
          يتطلب الدخول رمزاً فنياً مستقلاً. لا يحتوي المختبر حالياً على نماذج تجريبية لهذا المشروع.
        </p>
        <div className="card p-6 text-right">
          <ProposalAccessForm targetRole="lab" onSuccess={() => window.location.reload()} />
        </div>
      </main>

      <footer className="border-t border-line bg-surface py-5 text-center text-xs text-subtle">
        © {siteConfig.copyrightYear} {siteConfig.name.ar}
      </footer>
    </div>
  );
}
