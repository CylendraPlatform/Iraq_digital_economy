import { ArrowLeft, Info } from 'lucide-react';
import { HERO } from '../content/story';
import { isMediaReady, openPartnershipForm, scrollToSection, siteConfig } from '../config/site';

/** Original abstract illustration: study → platform → blockchain, drawn as stacked, linked layers. */
function HeroIllustration() {
  return (
    <svg viewBox="0 0 480 400" className="w-full h-auto" role="img" aria-labelledby="hero-ill-title">
      <title id="hero-ill-title">رسم توضيحي مجرد لمسار المنظومة: الدراسة ثم المنصة ثم تطبيقات البلوك تشين</title>
      <defs>
        <linearGradient id="hero-layer" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(var(--c-surface))" />
          <stop offset="1" stopColor="rgb(var(--c-teal-soft))" />
        </linearGradient>
      </defs>
      <g className="animate-drift">
        {[
          { y: 250, label: 'الدراسة والتفويض', tag: 'A' },
          { y: 160, label: 'المنصة المقترحة', tag: 'B' },
          { y: 70, label: 'تطبيقات البلوك تشين', tag: 'C–E' },
        ].map((layer, index) => (
          <g key={layer.tag} opacity={index === 0 ? 1 : index === 1 ? 0.9 : 0.75}>
            <path d={`M240 ${layer.y} l170 50 -170 50 -170 -50z`} fill="url(#hero-layer)" stroke="rgb(var(--c-navy) / .18)" strokeWidth="1.5" />
            <text x="240" y={layer.y + 56} textAnchor="middle" fontFamily="Tajawal" fontSize="15" fontWeight="700" fill="rgb(var(--c-navy))">{layer.label}</text>
            <circle cx="390" cy={layer.y + 50} r="14" fill="rgb(var(--c-navy))" />
            <text x="390" y={layer.y + 55} textAnchor="middle" fontFamily="Tajawal" fontSize="11" fontWeight="700" fill="#fff">{layer.tag}</text>
          </g>
        ))}
      </g>
      <g stroke="rgb(var(--c-teal))" strokeWidth="2" strokeDasharray="5 7" fill="none" className="animate-dash">
        <path d="M104 300 V 210" />
        <path d="M104 210 V 120" />
      </g>
      <g fill="rgb(var(--c-teal))">
        <circle cx="104" cy="300" r="5" />
        <circle cx="104" cy="210" r="5" />
        <circle cx="104" cy="120" r="5" />
      </g>
    </svg>
  );
}

function HeroVisual() {
  const visual = siteConfig.media.heroVisual;
  if (isMediaReady(visual)) {
    return visual.type === 'video' ? (
      <video className="w-full h-full object-cover rounded-[1.5rem]" src={visual.src} poster={visual.poster || undefined} muted loop playsInline autoPlay aria-label={visual.alt || 'فيديو تعريفي'} />
    ) : (
      <img className="w-full h-full object-cover rounded-[1.5rem]" src={visual.src} alt={visual.alt} />
    );
  }
  return (
    <figure className="relative card grid-backdrop p-6 sm:p-8 overflow-hidden" data-placeholder="hero-visual">
      <HeroIllustration />
      <figcaption className="mt-2 text-center text-xs text-subtle">
        رسم توضيحي مؤقت — مساحة مخصصة لصورة أو فيديو المشروع لاحقاً
      </figcaption>
    </figure>
  );
}

export default function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="relative overflow-hidden bg-paper">
      <div className="absolute inset-x-0 top-0 h-[32rem] bg-[radial-gradient(60%_60%_at_70%_0%,rgb(var(--c-teal-soft))_0%,transparent_70%)]" aria-hidden="true" />
      <div className="relative container-page pt-12 pb-16 sm:pt-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-[1.1fr_.9fr] gap-12 lg:gap-16 items-center">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal-soft px-3.5 py-1.5 text-sm font-medium text-teal">
            <span className="w-2 h-2 rounded-full bg-teal" aria-hidden="true" />
            {siteConfig.name.statusLabel}
          </p>
          <h1 id="hero-title" className="mt-6 text-[clamp(2rem,4.6vw,3.5rem)] font-extrabold leading-[1.35] text-navy">
            {HERO.title}
          </h1>
          <p className="mt-6 text-lg sm:text-xl leading-9 text-ink/85 max-w-2xl">{HERO.lead}</p>
          <p className="mt-3 text-base text-subtle">{siteConfig.name.tagline}</p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button type="button" className="btn btn-primary" onClick={() => scrollToSection('#roadmap')}>
              {HERO.primaryCta}
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-outline" onClick={openPartnershipForm}>
              {HERO.secondaryCta}
            </button>
          </div>

          <p className="mt-8 flex items-start gap-2.5 rounded-xl border border-caution/20 bg-caution-soft px-4 py-3 text-sm leading-7 text-caution max-w-2xl">
            <Info className="w-4 h-4 mt-1.5 shrink-0" aria-hidden="true" />
            <span>{HERO.note}</span>
          </p>
        </div>

        <div className="w-full max-w-xl mx-auto lg:max-w-none">
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}
