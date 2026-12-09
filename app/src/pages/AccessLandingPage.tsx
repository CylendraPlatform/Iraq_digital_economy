import { useState } from 'react';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import ProposalAccessForm from '../components/auth/ProposalAccessForm';
import { BrandMark } from '../components/primitives';
import { HERO } from '../content/story';
import { siteConfig } from '../config/site';

const HIGHLIGHTS = [
  'دراسة تنظيمية وقانونية كنقطة بدء، دون افتراض أي نتيجة مسبقة.',
  'منصة تداول مركزية للعملات المشفرة مقترحة، رهناً بالترخيص والموافقات.',
  'تطبيقات بلوك تشين لاحقة، فقط بعد إثبات الجدوى وقرار مستقل.',
];

export default function AccessLandingPage() {
  const [authNotice] = useState(
    () => new URLSearchParams(window.location.search).get('error') === 'auth_required',
  );

  return (
    <div dir="rtl" lang="ar" className="min-h-[100dvh] flex flex-col bg-paper text-ink">
      <header className="border-b border-line bg-surface">
        <div className="container-page h-[4.5rem] flex items-center gap-3">
          <BrandMark className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <p className="text-[0.85rem] sm:text-base font-extrabold text-navy leading-snug">{siteConfig.name.ar}</p>
            <p className="text-xs text-subtle">{siteConfig.name.statusLabel}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden">
        <div className="absolute inset-0 grid-backdrop [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" aria-hidden="true" />
        <div className="relative container-page py-12 sm:py-16 lg:py-20 grid lg:grid-cols-[1.15fr_.85fr] gap-10 lg:gap-16 items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal-soft px-3.5 py-1.5 text-sm font-medium text-teal">
              <span className="w-2 h-2 rounded-full bg-teal" aria-hidden="true" />
              عرض تعريفي مخصص للشركاء المحتملين
            </p>
            <h1 className="mt-6 text-[clamp(1.9rem,4.4vw,3.25rem)] font-extrabold leading-[1.35] text-navy">{HERO.title}</h1>
            <p className="mt-5 text-lg leading-9 text-ink/85 max-w-2xl">{HERO.lead}</p>
            <ul className="mt-8 grid gap-3 max-w-2xl">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-3 leading-8">
                  <CheckCircle2 className="w-5 h-5 mt-1.5 shrink-0 text-teal" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="card p-6 sm:p-8 shadow-xl" aria-labelledby="access-title">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-teal">الاطلاع على التصوّر الكامل</span>
                <h2 id="access-title" className="mt-1 text-xl font-extrabold text-navy">عرض المشروع</h2>
              </div>
              <span className="w-11 h-11 rounded-xl bg-teal-soft text-teal flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 mb-6 text-sm leading-7 text-subtle">
              يفتح الزر جلسة اطلاع آمنة تلقائياً للعرض الكامل: الرؤية، والمنظومة المقترحة، والحوكمة، ومراحل التنفيذ، ونموذج الشراكة.
            </p>
            {authNotice && (
              <p role="status" className="mb-4 rounded-xl bg-caution-soft border border-caution/20 px-4 py-3 text-sm text-caution">
                انتهت الجلسة أو لم تبدأ بعد. اضغط الزر أدناه للمتابعة.
              </p>
            )}
            <ProposalAccessForm />
          </aside>
        </div>

        <div className="relative container-page pb-14">
          <p className="flex items-start gap-3 rounded-2xl border border-caution/20 bg-caution-soft px-5 py-4 text-sm leading-7 text-caution">
            <Info className="w-4 h-4 mt-1.5 shrink-0" aria-hidden="true" />
            <span>{siteConfig.disclaimer}</span>
          </p>
        </div>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="container-page py-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-subtle">
          <span>© {siteConfig.copyrightYear} {siteConfig.name.ar}</span>
          <span>{HERO.note}</span>
        </div>
      </footer>
    </div>
  );
}
