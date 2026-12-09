import { AlertTriangle, ArrowLeft, CheckCircle2, Flag, GitBranch, UserRound } from 'lucide-react';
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

export function TeamSection() {
  const members = TEAM.members.filter((member) => member.visible);
  if (!siteConfig.features.showTeam || members.length === 0) return null;
  return (
    <section id="team" aria-labelledby="team-title" className="section bg-surface border-y border-line">
      <div className="container-page">
        <SectionHeader overline={TEAM.overline} title={TEAM.title} intro={TEAM.intro} titleId="team-title" />
        <ul className="grid md:grid-cols-2 gap-5">
          {members.map((member) => (
            <li key={member.name}>
              <Reveal className="h-full card p-6 sm:p-7 flex gap-5">
                <span className="shrink-0 w-14 h-14 rounded-2xl bg-sand text-navy flex items-center justify-center" aria-hidden="true">
                  <UserRound className="w-7 h-7" />
                </span>
                <div>
                  <h3 className="text-xl font-bold text-navy">{member.name}</h3>
                  <p className="text-sm font-bold text-teal mt-0.5">{member.focus}</p>
                  <p className="mt-3 flex items-start gap-2 text-subtle leading-8">
                    <CheckCircle2 className="w-4 h-4 mt-2 shrink-0 text-teal" aria-hidden="true" />
                    <span>{member.summary}</span>
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-subtle">{TEAM.note}</p>
      </div>
    </section>
  );
}
