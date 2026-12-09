import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Blocks,
  BrainCircuit,
  Building2,
  CandlestickChart,
  ClipboardCheck,
  Flag,
  GitBranch,
  Layers,
  LineChart,
  Network,
  ShieldCheck,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';
import veneraLogo from '../assets/venera-technology-logo.png';
import { Icon, Reveal, SectionHeader } from '../components/primitives';
import { GOVERNANCE, PARTNERSHIP, ROADMAP, TEAM } from '../content/plan';
import { openPartnershipForm, siteConfig } from '../config/site';

export function RoadmapSection() {
  return (
    <section id="roadmap" aria-labelledby="roadmap-title" className="section">
      <div className="container-page">
        <SectionHeader overline={ROADMAP.overline} title={ROADMAP.title} intro={ROADMAP.intro} titleId="roadmap-title" />

        <p role="note" className="mb-8 flex items-start gap-3 rounded-2xl border border-caution/25 bg-caution-soft px-5 py-4 text-caution font-bold leading-8">
          <AlertTriangle className="w-5 h-5 mt-1.5 shrink-0" aria-hidden="true" />
          <span>{ROADMAP.warning}</span>
        </p>

        <ol className="relative grid gap-4 lg:grid-cols-5 lg:gap-3">
          <span className="hidden lg:block absolute top-7 right-[10%] left-[10%] border-t-2 border-dashed border-line" aria-hidden="true" />
          {ROADMAP.phases.map((phase, index) => {
            const isStart = index === 0;
            return (
              <li key={phase.code} className="relative">
                <Reveal
                  className={`h-full rounded-2xl p-5 sm:p-6 border ${
                    isStart ? 'bg-navy text-white border-navy shadow-lg' : 'bg-surface border-dashed border-navy/25'
                  }`}
                >
                  <div className="flex flex-col items-start gap-3">
                    <span
                      className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center text-lg font-extrabold ${
                        isStart ? 'bg-teal-2 text-navy' : 'bg-sand text-navy border border-line'
                      }`}
                      aria-hidden="true"
                    >
                      {phase.code}
                    </span>
                    <span className={`inline-flex items-start gap-1.5 text-xs font-bold leading-5 rounded-lg px-2.5 py-1 ${
                      isStart ? 'bg-white/10 text-white' : 'bg-caution-soft text-caution'
                    }`}>
                      {isStart ? <Flag className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" /> : <GitBranch className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />}
                      {phase.condition}
                    </span>
                  </div>
                  <h3 className={`mt-4 text-lg font-extrabold leading-8 ${isStart ? 'text-white' : 'text-navy'}`}>
                    <span className="sr-only">المرحلة {phase.code}: </span>
                    {phase.title}
                  </h3>
                  <ul className="mt-3 grid gap-2">
                    {phase.points.map((point) => (
                      <li key={point} className={`flex items-start gap-2 text-sm leading-7 ${isStart ? 'text-white/85' : 'text-subtle'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full mt-3 shrink-0 ${isStart ? 'bg-teal-2' : 'bg-navy/40'}`} aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  {phase.outcome && (
                    <p className={`mt-4 pt-4 border-t text-sm leading-7 ${isStart ? 'border-white/15 text-white' : 'border-line text-ink'}`}>
                      <strong>النتيجة المتوقعة: </strong>{phase.outcome}
                    </p>
                  )}
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function GovernanceSection() {
  return (
    <section id="governance" aria-labelledby="governance-title" className="section bg-sand/60 border-y border-line">
      <div className="container-page">
        <SectionHeader overline={GOVERNANCE.overline} title={GOVERNANCE.title} intro={GOVERNANCE.intro} titleId="governance-title" />
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GOVERNANCE.tracks.map((track) => (
            <li key={track.title}>
              <Reveal className="h-full card p-6">
                <span className="w-10 h-10 rounded-xl bg-navy text-white flex items-center justify-center">
                  <Icon name={track.icon} />
                </span>
                <h3 className="mt-4 text-lg font-bold text-navy leading-8">{track.title}</h3>
                <p className="mt-1.5 text-subtle leading-8">{track.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-subtle">{GOVERNANCE.footnote}</p>
      </div>
    </section>
  );
}

export function PartnershipSection() {
  return (
    <section id="partnership" aria-labelledby="partnership-title" className="section">
      <div className="container-page grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16 items-start">
        <div className="lg:sticky lg:top-28">
          <span className="overline">{PARTNERSHIP.overline}</span>
          <h2 id="partnership-title" className="heading-section mt-3">{PARTNERSHIP.title}</h2>
          <p className="mt-5 text-xl font-bold leading-10 text-navy">{PARTNERSHIP.lead}</p>
          <p className="mt-5 text-subtle leading-8">{PARTNERSHIP.terms}</p>
          <button type="button" onClick={openPartnershipForm} className="btn btn-primary mt-8">
            {PARTNERSHIP.cta}
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <ul className="grid sm:grid-cols-2 gap-4" aria-label="مجالات الشراكة المطلوبة">
          {PARTNERSHIP.areas.map((area) => (
            <li key={area.title}>
              <Reveal className="h-full card p-5 flex items-center gap-4">
                <span className="shrink-0 w-11 h-11 rounded-xl bg-teal-soft text-teal flex items-center justify-center">
                  <Icon name={area.icon} />
                </span>
                <span className="font-bold text-navy leading-7">{area.title}</span>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const CAPABILITY_ICONS: Record<string, LucideIcon> = {
  '01': Blocks,
  '02': CandlestickChart,
  '03': BrainCircuit,
  '04': Layers,
  '05': Network,
  '06': ClipboardCheck,
};

const PRIOR_WORK_ICONS: readonly LucideIcon[] = [ArrowLeftRight, LineChart, Waypoints];
/** Alternating accent: teal and blue, as on slides 40 and 41. */
const ACCENTS = ['bg-teal', 'bg-[#2563EB]', 'bg-navy'] as const;

/** Engineering capabilities and prior work of the preparing organisation (deck slides 40–41). No personal names. */
export function TeamSection() {
  if (!siteConfig.features.showTeam) return null;
  const { organisation, readiness } = TEAM;
  return (
    <section id="team" aria-labelledby="team-title" className="section bg-surface border-y border-line" data-testid="capabilities-section">
      <div className="container-page">
        <SectionHeader overline={TEAM.overline} title={TEAM.title} intro={TEAM.intro} titleId="team-title" />

        <Reveal className="relative overflow-hidden rounded-3xl bg-navy text-white shadow-xl">
          <span className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full border border-white/10" aria-hidden="true" />
          <span className="pointer-events-none absolute -left-10 -bottom-32 h-80 w-80 rounded-full border border-teal-2/20" aria-hidden="true" />
          <div className="relative grid items-center gap-6 p-6 sm:p-8 lg:p-10 md:grid-cols-[auto_minmax(0,1fr)] md:gap-10">
            <div className="mx-auto md:mx-0 w-36 h-36 sm:w-40 sm:h-40 shrink-0 rounded-3xl bg-white p-4 shadow-lg ring-1 ring-white/20">
              <img
                src={veneraLogo}
                alt="شعار VENERA Technology"
                width={600}
                height={600}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain"
                data-testid="venera-logo"
              />
            </div>
            <div className="text-center md:text-start">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-teal-2">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {organisation.role}
              </span>
              <h3 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
                <bdi lang="en">{organisation.name}</bdi>
              </h3>
              <p className="mt-4 max-w-3xl text-base sm:text-lg leading-8 sm:leading-9 text-white/80 md:mx-0 mx-auto">{organisation.summary}</p>
            </div>
          </div>
        </Reveal>

        <h3 className="mt-14 mb-6 text-xl sm:text-2xl font-extrabold text-navy">{TEAM.capabilitiesTitle}</h3>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5" data-testid="capability-grid">
          {TEAM.capabilities.map((capability, index) => {
            const CapabilityIcon = CAPABILITY_ICONS[capability.code] ?? Blocks;
            const blue = index % 2 === 1;
            return (
              <li key={capability.code}>
                <Reveal className="group relative h-full overflow-hidden rounded-2xl border border-line bg-paper p-6 transition-shadow duration-300 hover:shadow-lg">
                  <span className={`absolute inset-x-0 top-0 h-1 ${blue ? 'bg-[#2563EB]' : 'bg-teal'}`} aria-hidden="true" />
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        blue ? 'bg-[#2563EB]/10 text-[#2563EB]' : 'bg-teal-soft text-teal'
                      }`}
                    >
                      <CapabilityIcon className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="text-3xl font-extrabold leading-none text-navy/15 tabular-nums" aria-hidden="true">
                      {capability.code}
                    </span>
                  </div>
                  <h4 className="mt-5 text-lg font-extrabold leading-8 text-navy">{capability.title}</h4>
                  <p className="mt-1 text-sm font-semibold text-subtle" dir="ltr" lang="en">
                    <span className="block text-end">{capability.english}</span>
                  </p>
                  <p className="mt-3 leading-8 text-ink/80">{capability.summary}</p>
                </Reveal>
              </li>
            );
          })}
        </ul>

        <div className="mt-16 max-w-3xl">
          <h3 className="text-xl sm:text-2xl font-extrabold text-navy">{TEAM.priorWorkTitle}</h3>
          <p className="mt-3 leading-8 text-subtle">{TEAM.priorWorkIntro}</p>
        </div>
        <ul className="mt-8 grid gap-5 lg:grid-cols-3" data-testid="prior-work">
          {TEAM.priorWork.map((work, index) => {
            const WorkIcon = PRIOR_WORK_ICONS[index] ?? Waypoints;
            return (
              <li key={work.name}>
                <Reveal className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-sm">
                  <span className={`h-1.5 ${ACCENTS[index % ACCENTS.length]}`} aria-hidden="true" />
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand text-navy">
                      <WorkIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h4 className="mt-5 text-2xl font-extrabold leading-tight text-navy break-words lg:flex lg:min-h-[3.75rem] lg:items-end" dir="ltr" lang="en">
                      <span className="block w-full text-end">{work.name}</span>
                    </h4>
                    <p className="mt-2 font-bold leading-7 text-teal">{work.domain}</p>
                    <hr className="my-5 border-line" />
                    <p className="text-xs font-extrabold text-[#2563EB]">{TEAM.priorWorkLabel}</p>
                    <p className="mt-2 leading-8 text-ink/80">{work.relevance}</p>
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-sm text-subtle">{TEAM.priorWorkNote}</p>

        <Reveal className="mt-12 flex flex-col gap-4 rounded-2xl border border-teal/20 bg-teal-soft/60 p-6 sm:flex-row sm:items-start sm:gap-5 sm:p-7">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-teal shadow-sm">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold text-navy">{readiness.title}</h3>
            <p className="mt-2 leading-8 text-ink/80">{readiness.text}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
