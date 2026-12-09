export type SiteMode = 'ministry-proposal';

export interface SeoInput {
  title: string;
  description: string;
  ogImage: string;
}

export interface BuildSeoTags {
  robots: string;
  title: string;
  description: string;
  ogImage: string;
  canonical: string;
  ogUrl: string;
}

export function getBuildSeo(
  _siteMode: SiteMode,
  siteUrl: string,
  seo: SeoInput,
): BuildSeoTags {
  const normalized = (siteUrl || '').replace(/\/$/, '');
  const robots = 'noindex,nofollow';
  const absoluteImage = normalized
    ? new URL(seo.ogImage, `${normalized}/`).href
    : seo.ogImage;

  return {
    robots,
    title: seo.title,
    description: seo.description,
    ogImage: absoluteImage,
    canonical: normalized || '',
    ogUrl: normalized || '',
  };
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

export function applySeoToHtml(html: string, tags: BuildSeoTags): string {
  let next = html;
  next = next.replace(
    /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="robots" content="${tags.robots}" />`,
  );
  next = next.replace(/<title>[^<]*<\/title>/i, `<title>${tags.title}</title>`);
  next = next.replace(
    /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="description" content="${escapeAttr(tags.description)}" />`,
  );
  next = next.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:title" content="${escapeAttr(tags.title)}" />`,
  );
  next = next.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:description" content="${escapeAttr(tags.description)}" />`,
  );
  next = next.replace(
    /<meta\s+property=["']og:image["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:image" content="${escapeAttr(tags.ogImage)}" />`,
  );
  next = next.replace(
    /<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeAttr(tags.title)}" />`,
  );
  next = next.replace(
    /<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeAttr(tags.description)}" />`,
  );
  next = next.replace(
    /<meta\s+name=["']twitter:image["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeAttr(tags.ogImage)}" />`,
  );

  next = next.replace(/<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>\s*/gi, '');
  next = next.replace(/<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>\s*/gi, '');

  if (tags.canonical) {
    next = next.replace(
      /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
      (match) =>
        `${match}\n    <link rel="canonical" href="${escapeAttr(tags.canonical)}" />\n    <meta property="og:url" content="${escapeAttr(tags.ogUrl)}" />`,
    );
  }

  return next;
}
