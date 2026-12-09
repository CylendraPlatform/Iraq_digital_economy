import { useEffect } from 'react';
import { getRobotsContent, siteConfig } from '../config/site';

const THEME_COLOR = '#0B1F3A';

function setMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export default function SeoHead() {
  useEffect(() => {
    const { seo, siteUrl } = siteConfig;
    const normalizedSiteUrl = siteUrl.replace(/\/$/, '');
    const absoluteImage = normalizedSiteUrl
      ? new URL(seo.ogImage, `${normalizedSiteUrl}/`).href
      : seo.ogImage;

    document.title = seo.title;
    setMeta('meta[name="description"]', 'name', 'description', seo.description);
    setMeta('meta[name="robots"]', 'name', 'robots', getRobotsContent());
    setMeta('meta[name="theme-color"]', 'name', 'theme-color', THEME_COLOR);
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', siteConfig.name.ar);
    setMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    setMeta('meta[property="og:image"]', 'property', 'og:image', absoluteImage);
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absoluteImage);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    let ogUrl = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (normalizedSiteUrl) {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = normalizedSiteUrl;
      if (!ogUrl) {
        ogUrl = document.createElement('meta');
        ogUrl.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrl);
      }
      ogUrl.content = normalizedSiteUrl;
    } else {
      canonical?.remove();
      ogUrl?.remove();
    }

    const scriptId = 'site-structured-data';
    document.getElementById(scriptId)?.remove();
    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteConfig.name.ar,
      description: seo.description,
      inLanguage: 'ar',
      ...(normalizedSiteUrl ? { url: normalizedSiteUrl } : {}),
    });
    document.head.appendChild(script);
    return () => script.remove();
  }, []);

  return null;
}
