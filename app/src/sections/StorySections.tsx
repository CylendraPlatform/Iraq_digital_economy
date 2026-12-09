import { ArrowLeft, Info } from 'lucide-react';
import { Icon, Reveal, SectionHeader } from '../components/primitives';
import { OPERATING_MODEL, PROBLEM, VISION } from '../content/story';
import { VALUE } from '../content/plan';

export function ProblemSection() {
  return (
    <section id="why-now" aria-labelledby="why-now-title" className="section bg-surface border-y border-line">
      <div className="container-page">
        <SectionHeader overline={PROBLEM.overline} title={PROBLEM.title} intro={PROBLEM.intro} titleId="why-now-title" />
        <ol className="grid sm:grid-cols-2 gap-4 sm:gap-5">
          {PROBLEM.questions.map((question, index) => (
            <li key={question.text}>
              <Reveal className="h-full card p-6 sm:p-7 flex gap-4">
                <span className="shrink-0 w-11 h-11 rounded-xl bg-teal-soft text-teal flex items-center justify-center">
                  <Icon name={question.icon} />
                </span>
                <div>
                  <span className="text-xs font-bold text-subtle">سؤال {index + 1}</span>
                  <p className="mt-1 text-lg font-bold leading-8 text-navy">{question.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <Reveal className="mt-10">
          <p className="rounded-2xl bg-navy text-white px-6 py-6 sm:px-10 sm:py-8 text-lg sm:text-xl font-bold leading-9 text-center">
            {PROBLEM.transition}
          </p>
        </Reveal>
      </div>
    </section>
  );
}

export function VisionSection() {
  return (
    <section id="vision" aria-labelledby="vision-title" className="section">
      <div className="container-page">
        <SectionHeader overline={VISION.overline} title={VISION.title} intro={VISION.intro} titleId="vision-title" />
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {VISION.principles.map((principle, index) => (
            <li key={principle.title}>
              <Reveal className="h-full card p-6 sm:p-7 transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl bg-navy text-white flex items-center justify-center">
                    <Icon name={principle.icon} />
                  </span>
                  <span className="text-3xl font-extrabold text-line" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-navy">{principle.title}</h3>
                <p className="mt-2 text-subtle leading-8">{principle.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function OperatingModelSection() {
  return (
    <section id="operating-model" aria-labelledby="operating-model-title" className="section bg-navy text-white overflow-hidden">
      <div className="container-page">
        <SectionHeader overline={OPERATING_MODEL.overline} title={OPERATING_MODEL.title} intro={OPERATING_MODEL.intro} titleId="operating-model-title" tone="dark" />
        <ol className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 lg:gap-2" aria-label="مراحل المسار المفاهيمي">
          {OPERATING_MODEL.steps.map((step, index) => (
            <li key={step.title} className="relative">
              <Reveal className="h-full rounded-2xl border border-white/15 bg-white/[.04] p-5">
                <div className="flex items-center gap-3 lg:flex-col lg:items-start">
                  <span className="w-10 h-10 rounded-xl bg-teal-2/20 text-teal-2 flex items-center justify-center">
                    <Icon name={step.icon} />
                  </span>
                  <span className="text-xs text-white/60">الخطوة {index + 1}</span>
                </div>
                <h3 className="mt-3 text-base font-bold text-white">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-7 text-white/70">{step.text}</p>
              </Reveal>
              {index < OPERATING_MODEL.steps.length - 1 && (
                <ArrowLeft className="hidden lg:block absolute top-1/2 -left-[0.7rem] -translate-y-1/2 w-4 h-4 text-teal-2 z-10" aria-hidden="true" />
              )}
            </li>
          ))}
        </ol>
        <p className="mt-8 flex items-start gap-2.5 text-sm leading-7 text-white/80 max-w-3xl">
          <Info className="w-4 h-4 mt-1.5 shrink-0 text-teal-2" aria-hidden="true" />
          <span>{OPERATING_MODEL.note}</span>
        </p>
      </div>
    </section>
  );
}

export function ValueSection() {
  return (
    <section id="value" aria-labelledby="value-title" className="section">
      <div className="container-page">
        <SectionHeader overline={VALUE.overline} title={VALUE.title} intro={VALUE.intro} titleId="value-title" />
        <ul className="grid sm:grid-cols-2 gap-4 sm:gap-5">
          {VALUE.groups.map((group) => (
            <li key={group.audience}>
              <Reveal className="h-full card p-6 sm:p-7 flex gap-4">
                <span className="shrink-0 w-11 h-11 rounded-xl bg-teal-soft text-teal flex items-center justify-center">
                  <Icon name={group.icon} />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-navy">{group.audience}</h3>
                  <p className="mt-1.5 text-subtle leading-8">{group.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
