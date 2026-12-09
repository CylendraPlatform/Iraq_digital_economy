import { useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { Icon, SectionHeader } from '../components/primitives';
import { ECOSYSTEM } from '../content/story';

const MODULES = ECOSYSTEM.modules;

/** Small schematic that highlights the selected module around a central "framework" node. */
function EcosystemDiagram({ activeIndex, onSelect }: { readonly activeIndex: number; readonly onSelect: (index: number) => void }) {
  const radius = 120;
  const center = 160;
  return (
    <svg viewBox="0 0 320 320" className="w-full max-w-[20rem] mx-auto" aria-hidden="true">
      <circle cx={center} cy={center} r={radius} fill="none" stroke="rgb(var(--c-line))" strokeWidth="1.5" strokeDasharray="4 6" />
      {MODULES.map((module, index) => {
        const angle = (index / MODULES.length) * Math.PI * 2 - Math.PI / 2;
        const x = center + radius * Math.cos(angle);
        const y = center + radius * Math.sin(angle);
        const active = index === activeIndex;
        return (
          <g key={module.id} onClick={() => onSelect(index)} style={{ cursor: 'pointer' }}>
            <line x1={center} y1={center} x2={x} y2={y} stroke={active ? 'rgb(var(--c-teal))' : 'rgb(var(--c-line))'} strokeWidth={active ? 2.5 : 1.5} />
            <circle cx={x} cy={y} r={active ? 22 : 17} fill={active ? 'rgb(var(--c-teal))' : 'rgb(var(--c-surface))'} stroke={active ? 'rgb(var(--c-teal))' : 'rgb(var(--c-navy) / .25)'} strokeWidth="1.5" />
            <text x={x} y={y + 5} textAnchor="middle" fontFamily="Tajawal" fontSize="14" fontWeight="700" fill={active ? '#fff' : 'rgb(var(--c-navy))'}>{index + 1}</text>
          </g>
        );
      })}
      <circle cx={center} cy={center} r="44" fill="rgb(var(--c-navy))" />
      <text x={center} y={center - 2} textAnchor="middle" fontFamily="Tajawal" fontSize="13" fontWeight="700" fill="#fff">الإطار</text>
      <text x={center} y={center + 16} textAnchor="middle" fontFamily="Tajawal" fontSize="11" fill="rgb(255 255 255 / .75)">التنظيمي</text>
    </svg>
  );
}

export default function EcosystemSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = MODULES[activeIndex];

  const focusTab = (index: number) => {
    const next = (index + MODULES.length) % MODULES.length;
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  };

  // RTL: ArrowLeft moves forward, ArrowRight moves back.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keyMap: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowLeft: index + 1,
      ArrowUp: index - 1,
      ArrowRight: index - 1,
      Home: 0,
      End: MODULES.length - 1,
    };
    if (event.key in keyMap) {
      event.preventDefault();
      focusTab(keyMap[event.key]);
    }
  };

  return (
    <section id="ecosystem" aria-labelledby="ecosystem-title" className="section bg-surface border-y border-line">
      <div className="container-page">
        <SectionHeader overline={ECOSYSTEM.overline} title={ECOSYSTEM.title} intro={ECOSYSTEM.intro} titleId="ecosystem-title" />

        <div className="grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] gap-6 lg:gap-10 items-start">
          <div role="tablist" aria-label="وحدات المنظومة المقترحة" aria-orientation="vertical" className="grid gap-2">
            {MODULES.map((module, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={module.id}
                  ref={(element) => { tabRefs.current[index] = element; }}
                  type="button"
                  role="tab"
                  id={`eco-tab-${module.id}`}
                  aria-selected={selected}
                  aria-controls="eco-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className={`text-right w-full flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                    selected ? 'border-teal bg-teal-soft' : 'border-line bg-surface hover:border-teal/50'
                  }`}
                >
                  <span className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${selected ? 'bg-teal text-white' : 'bg-sand text-navy'}`}>
                    <Icon name={module.icon} className="w-[18px] h-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-navy leading-6">{module.title}</span>
                    <span className="block text-xs text-subtle">{module.short}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="card p-6 sm:p-8 lg:p-10 grid md:grid-cols-[1fr_15rem] gap-8 items-center">
            <div id="eco-panel" role="tabpanel" aria-labelledby={`eco-tab-${active.id}`} aria-live="polite">
              <span className="text-sm font-bold text-teal">الوحدة {activeIndex + 1} من {MODULES.length}</span>
              <h3 className="mt-2 text-2xl font-extrabold text-navy leading-10">{active.title}</h3>
              <ul className="mt-5 grid gap-3">
                {active.points.map((point) => (
                  <li key={point} className="flex items-start gap-3 leading-8">
                    <CheckCircle2 className="w-5 h-5 mt-1.5 shrink-0 text-teal" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 flex items-start gap-2.5 rounded-xl bg-caution-soft border border-caution/20 px-4 py-3 text-sm leading-7 text-caution">
                <Info className="w-4 h-4 mt-1.5 shrink-0" aria-hidden="true" />
                <span>{active.caveat}</span>
              </p>
            </div>
            <div className="hidden md:block">
              <EcosystemDiagram activeIndex={activeIndex} onSelect={setActiveIndex} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
