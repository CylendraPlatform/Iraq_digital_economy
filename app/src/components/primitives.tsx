import { useEffect, useRef, type ReactNode } from 'react';
import {
  AlertTriangle, Banknote, Blocks, Building2, ClipboardList, Eye, FileText, Globe2,
  Handshake, KeyRound, Landmark, LineChart, Lock, Scale, Server, ShieldCheck,
  Target, User, Users, Waypoints, type LucideIcon,
} from 'lucide-react';
import type { IconName } from '../content/story';

const ICONS: Record<IconName, LucideIcon> = {
  scale: Scale,
  shield: ShieldCheck,
  eye: Eye,
  lock: Lock,
  steps: Waypoints,
  target: Target,
  landmark: Landmark,
  chart: LineChart,
  alert: AlertTriangle,
  key: KeyRound,
  report: ClipboardList,
  blocks: Blocks,
  user: User,
  building: Building2,
  handshake: Handshake,
  globe: Globe2,
  banknote: Banknote,
  users: Users,
  server: Server,
  file: FileText,
};

interface IconProps {
  readonly name: IconName;
  readonly className?: string;
}

export function Icon({ name, className = 'w-5 h-5' }: IconProps) {
  const Component = ICONS[name];
  return <Component className={className} aria-hidden="true" strokeWidth={1.75} />;
}

interface SectionHeaderProps {
  readonly overline: string;
  readonly title: string;
  readonly intro?: string;
  readonly titleId: string;
  readonly align?: 'start' | 'center';
  readonly tone?: 'light' | 'dark';
}

export function SectionHeader({ overline, title, intro, titleId, align = 'start', tone = 'light' }: SectionHeaderProps) {
  const centered = align === 'center';
  const dark = tone === 'dark';
  return (
    <div className={`max-w-3xl mb-10 sm:mb-14 ${centered ? 'mx-auto text-center' : ''}`}>
      <span className={`overline ${dark ? '!text-teal-2' : ''}`}>{overline}</span>
      <h2 id={titleId} className={`heading-section mt-3 ${dark ? '!text-white' : ''}`}>{title}</h2>
      {intro ? <p className={`lead-text mt-4 ${dark ? '!text-white/75' : ''}`}>{intro}</p> : null}
    </div>
  );
}

interface RevealProps {
  readonly children: ReactNode;
  readonly className?: string;
}

/** Fades content in once when it enters the viewport. Visible immediately with reduced motion. */
export function Reveal({ children, className = '' }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-visible');
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}

/**
 * Project mark: the navy and teal linked-chain logo, public/images/brand-mark.png (also the source of the
 * favicon, Apple touch icon and share image: scripts/generate-og-image.mjs). Its background is transparent,
 * so on dark surfaces it sits on a white tile to keep the navy link visible. Decorative: the project name is
 * always written beside it.
 */
export const BRAND_MARK_SRC = '/images/brand-mark.png';

interface BrandMarkProps {
  readonly className?: string;
  /** 'dark' = placed on a navy surface (footer). */
  readonly surface?: 'light' | 'dark';
}

export function BrandMark({ className = 'w-9 h-9', surface = 'light' }: BrandMarkProps) {
  const image = (
    <img src={BRAND_MARK_SRC} alt="" aria-hidden="true" width={500} height={392} decoding="async" className="w-full h-full object-contain" data-testid="brand-mark" />
  );
  return surface === 'dark' ? (
    <span className={`${className} inline-flex items-center justify-center rounded-xl bg-white p-1.5`}>{image}</span>
  ) : (
    <span className={`${className} inline-flex items-center justify-center`}>{image}</span>
  );
}
