import manifest from './content-manifest.json';

/**
 * Central site configuration.
 *
 * Everything an editor is expected to change lives here or in
 * content-manifest.json:
 *   - project name, tagline and disclaimer      -> siteConfig.name / disclaimer
 *   - contact channels (left empty on purpose)  -> siteConfig.contact
 *   - contact form wiring                       -> siteConfig.form
 *   - media (document, deck, video, podcast, hero) -> content-manifest.json "media"
 *   - SEO title / description / OG image        -> content-manifest.json "seo"
 *   - colours                                   -> CSS tokens in src/index.css (:root)
 *
 * Do not put invented contact details here. Empty strings hide the related UI.
 */

export type SiteMode = 'ministry-proposal';
export type MediaStatus = 'ready' | 'preparing' | 'unavailable';

export interface MediaAsset {
  readonly enabled: boolean;
  readonly status: MediaStatus;
  readonly title: string;
  readonly src: string;
  readonly poster: string;
  readonly downloadName: string;
  readonly note: string;
  readonly alt: string;
  readonly type: string;
}

function resolveSiteUrl(): string {
  const fromEnv = import.meta.env.VITE_SITE_URL;
  return typeof fromEnv === 'string' ? fromEnv.trim() : '';
}

function toMediaAsset(raw: Record<string, unknown>): MediaAsset {
  const status: MediaStatus =
    raw.status === 'ready' || raw.status === 'unavailable' ? raw.status : 'preparing';
  const text = (key: string): string => (typeof raw[key] === 'string' ? (raw[key] as string) : '');
  return {
    enabled: raw.enabled === true,
    status,
    title: text('title'),
    src: text('src'),
    poster: text('poster'),
    downloadName: text('downloadName'),
    note: text('note'),
    alt: text('alt'),
    type: text('type'),
  };
}

export const siteConfig = {
  siteMode: 'ministry-proposal' as SiteMode,
  siteUrl: resolveSiteUrl(),
  name: {
    ar: 'المنظومة العراقية للعملات المشفرة وتقنيات البلوك تشين',
    tagline: 'تصوّر عراقي لبناء سوق أكثر شفافية، وحوكمة أقوى، وابتكار مسؤول',
    statusLabel: 'مشروع مقترح قيد الدراسة والتطوير',
  },
  disclaimer:
    'يعرض هذا الموقع تصوراً أولياً لمشروع مقترح بغرض النقاش مع الشركاء المحتملين. لا يقدّم الموقع أي خدمة مالية أو استثمارية أو خدمة تداول، ولا يمثل ترخيصاً أو موافقة أو شراكة مع أي جهة حكومية أو رقابية. أي تشغيل مستقبلي مشروط باستيفاء المتطلبات القانونية والحصول على الموافقات اللازمة من الجهات المختصة.',
  contact: {
    // Leave empty until real, approved details are provided.
    email: '',
    phone: '',
    whatsappUrl: '',
    meetingUrl: '',
  },
  form: {
    // Netlify Forms name. Must match the static form in index.html and proposal/index.html.
    name: 'partnership',
    // Optional JSON endpoint. Empty = submit through Netlify Forms.
    endpoint: '',
  },
  seo: manifest.seo,
  media: {
    document: toMediaAsset(manifest.media.document),
    blueprint: toMediaAsset(manifest.media.blueprint),
    presentation: toMediaAsset(manifest.media.presentation),
    video: toMediaAsset(manifest.media.video),
    heroVisual: toMediaAsset(manifest.media.heroVisual),
    podcast: toMediaAsset(manifest.media.podcast),
  },
  features: {
    showTeam: true,
    showMediaCenter: true,
  },
  copyrightYear: new Date().getFullYear(),
} as const;

/** Episode details shown beside the podcast player. Only verified facts belong here. */
export interface PodcastEpisode {
  readonly format: string;
  readonly sizeBytes: number;
  /** Short episode summary, written from the transcript topics only. */
  readonly description: string;
  /** Cover photo path under public/. Empty = built-in artwork, never a borrowed image. */
  readonly cover: string;
  readonly coverAlt: string;
  /** "What you'll hear" items. Taken from the episode transcript only; empty until it is reviewed. */
  readonly topics: readonly string[];
}

function toPodcastEpisode(raw: Record<string, unknown>): PodcastEpisode {
  const text = (key: string): string => (typeof raw[key] === 'string' ? (raw[key] as string) : '');
  const size = typeof raw.sizeBytes === 'number' && raw.sizeBytes > 0 ? raw.sizeBytes : 0;
  const topics = Array.isArray(raw.topics)
    ? raw.topics.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
    : [];
  return { format: text('format'), sizeBytes: size, description: text('description'), cover: text('cover'), coverAlt: text('coverAlt'), topics };
}

export const podcastEpisode: PodcastEpisode = toPodcastEpisode(manifest.media.podcast);

export const PARTNERSHIP_EVENT = 'iraq-crypto:open-contact';

/** A media asset is shown as a real file only when enabled, marked ready and pointing to a file. */
export function isMediaReady(asset: MediaAsset): boolean {
  return asset.enabled && asset.status === 'ready' && asset.src.length > 0;
}

export function hasContactChannel(): boolean {
  const { email, phone, whatsappUrl, meetingUrl } = siteConfig.contact;
  return [email, phone, whatsappUrl, meetingUrl].some((value) => value.length > 0);
}

export function getRobotsContent(): string {
  return 'noindex,nofollow';
}

export function getSiteDisclaimer(): string {
  return siteConfig.disclaimer;
}

export function scrollToSection(selector: string): void {
  if (typeof document === 'undefined') return;
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document
    .querySelector<HTMLElement>(selector)
    ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

/** Persistent on-screen marker shown on every protected page (header strip and print header). */
export const PROPOSAL_WATERMARK = 'تصوّر مقترح للنقاش — ليس خدمة مالية ولا ترخيصاً';

/** Scrolls to the contact section; the form listens for the event and focuses its first field. */
export function openPartnershipForm(): void {
  if (typeof window === 'undefined') return;
  scrollToSection('#contact');
  window.dispatchEvent(new CustomEvent(PARTNERSHIP_EVENT));
}
