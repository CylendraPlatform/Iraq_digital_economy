import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { BrandMark } from '../components/primitives';
import SessionHeaderControls from '../components/auth/SessionHeaderControls';
import { PRIMARY_NAV, SECONDARY_NAV } from '../content/story';
import { openPartnershipForm, PROPOSAL_WATERMARK, scrollToSection, siteConfig } from '../config/site';

function useActiveSection(ids: readonly string[]): string {
  const [active, setActive] = useState('');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setActive(visible[0].target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

const ALL_IDS = [...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => item.id);

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const moreMenuId = useId();
  const mobileMenuId = useId();
  const active = useActiveSection(ALL_IDS);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointer = (event: MouseEvent) => {
      if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const go = (id: string) => {
    setMobileOpen(false);
    setMoreOpen(false);
    scrollToSection(`#${id}`);
  };

  const linkClass = (id: string) =>
    `px-2 py-2 rounded-lg text-[0.9rem] font-medium whitespace-nowrap transition-colors ${
      active === id ? 'text-teal' : 'text-ink/80 hover:text-teal'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-surface/90 backdrop-blur-md border-b border-line">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:right-2 focus:z-50 btn btn-primary">
        تخطَّ إلى المحتوى
      </a>
      <div className="container-page flex items-center justify-between gap-4 h-[4.5rem]">
        <a href="#top" onClick={(event) => { event.preventDefault(); go('top'); }} className="flex items-center gap-3 min-w-0">
          <BrandMark className="w-10 h-10 shrink-0" />
          <span className="min-w-0 text-[0.74rem] min-[400px]:text-[0.8rem] sm:text-[0.9rem] font-extrabold text-navy leading-[1.35]">
            <span className="block truncate">المنظومة العراقية للعملات</span>
            <span className="block truncate text-teal">المشفرة وتقنيات البلوك تشين</span>
            <span className="sr-only">{siteConfig.name.statusLabel}</span>
          </span>
        </a>

        <nav aria-label="التنقل الرئيسي" className="hidden xl:flex items-center gap-0.5">
          {PRIMARY_NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} onClick={(event) => { event.preventDefault(); go(item.id); }} className={`${linkClass(item.id)}${item.id === 'contact' ? ' 2xl:hidden' : ''}`} aria-current={active === item.id ? 'true' : undefined}>
              {item.label}
            </a>
          ))}
          <div ref={moreRef} className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={moreOpen}
              aria-controls={moreMenuId}
              className="px-2 py-2 rounded-lg text-[0.9rem] font-medium whitespace-nowrap text-ink/80 hover:text-teal inline-flex items-center gap-1"
            >
              المزيد
              <ChevronDown className={`w-4 h-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {moreOpen && (
              <ul id={moreMenuId} className="absolute left-0 mt-2 w-60 card p-2 shadow-lg">
                {SECONDARY_NAV.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} onClick={(event) => { event.preventDefault(); go(item.id); }} className="block px-3 py-2 rounded-lg text-sm text-ink hover:bg-teal-soft hover:text-teal">
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-2">
          <button type="button" onClick={openPartnershipForm} className="btn btn-primary hidden md:inline-flex xl:hidden 2xl:inline-flex whitespace-nowrap !min-h-[2.5rem] !py-2 !px-4 text-sm">
            اطلب اجتماعاً تعريفياً
          </button>
          <SessionHeaderControls />
          <button
            type="button"
            className="xl:hidden w-11 h-11 inline-flex items-center justify-center rounded-xl border border-line text-navy"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-controls={mobileMenuId}
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <p className="border-t border-line bg-teal-soft/70 px-4 py-1 text-center text-[11px] sm:text-xs font-medium text-teal">
        <span className="inline-block w-1.5 h-1.5 ml-2 align-middle rounded-full bg-teal" aria-hidden="true" />
        {PROPOSAL_WATERMARK}
      </p>
      {mobileOpen && (
        <nav id={mobileMenuId} aria-label="قائمة الجوال" className="xl:hidden border-t border-line bg-surface max-h-[calc(100dvh-4.5rem)] overflow-y-auto">
          <ul className="container-page py-4 grid gap-1">
            {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} onClick={(event) => { event.preventDefault(); go(item.id); }} className="block px-3 py-3 rounded-lg text-base text-ink hover:bg-teal-soft">
                  {item.label}
                </a>
              </li>
            ))}
            <li className="pt-2">
              <button type="button" onClick={() => { setMobileOpen(false); openPartnershipForm(); }} className="btn btn-primary w-full">
                اطلب اجتماعاً تعريفياً
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
