import { useEffect } from 'react';
import { SEO_CONFIG } from '../config/seo';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface RouteSeoOptions {
  title: string;
  description?: string;
  keywords?: string;
  path: string;
  image?: string;
  imageAlt?: string;
  ogType?: 'website' | 'article' | 'profile';
  robots?: string;
  dedupeTitle?: boolean;
  breadcrumbs?: BreadcrumbItem[];
  jsonLdNodes?: Array<Record<string, unknown>>;
}

const JSON_LD_SCRIPT_ID = 'mv-route-jsonld';

export function canonicalUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized === '/') return `${SEO_CONFIG.siteUrl}/`;
  return `${SEO_CONFIG.siteUrl}${normalized.replace(/\/+$/, '')}`;
}

export function absoluteUrl(src?: string): string {
  if (!src) return SEO_CONFIG.defaultOgImage;
  if (/^https?:\/\//i.test(src)) return src;
  const clean = src.startsWith('/') ? src : `/${src.replace(/^\.\//, '')}`;
  return `${SEO_CONFIG.siteUrl}${clean}`;
}

export function formatTitle(title: string, dedupe = true): string {
  const trimmed = title.trim();
  if (!trimmed) return SEO_CONFIG.defaultTitle;
  if (dedupe && trimmed.toLowerCase().includes(SEO_CONFIG.siteName.toLowerCase())) {
    return trimmed;
  }
  return SEO_CONFIG.titleTemplate.replace('%s', trimmed);
}

export function buildBaseGraphNodes(): Array<Record<string, unknown>> {
  return [
    {
      '@type': 'Organization',
      '@id': SEO_CONFIG.ids.organization,
      name: SEO_CONFIG.studioName,
      alternateName: [...SEO_CONFIG.alternateNames],
      url: `${SEO_CONFIG.siteUrl}/`,
      email: SEO_CONFIG.email,
      telephone: SEO_CONFIG.telephone,
      areaServed: 'Worldwide',
      logo: {
        '@type': 'ImageObject',
        '@id': SEO_CONFIG.ids.logo,
        url: `${SEO_CONFIG.siteUrl}/icon-512.png`,
        width: 512,
        height: 512,
      },
      image: SEO_CONFIG.defaultOgImage,
      founder: { '@id': SEO_CONFIG.ids.person },
      address: {
        '@type': 'PostalAddress',
        addressLocality: SEO_CONFIG.address.addressLocality,
        addressRegion: SEO_CONFIG.address.addressRegion,
        addressCountry: SEO_CONFIG.address.addressCountry,
      },
      sameAs: [...SEO_CONFIG.sameAs],
    },
    {
      '@type': 'Person',
      '@id': SEO_CONFIG.ids.person,
      name: SEO_CONFIG.siteName,
      alternateName: [...SEO_CONFIG.alternateNames],
      jobTitle: 'Visual Designer & Photographer',
      description: SEO_CONFIG.defaultDescription,
      url: `${SEO_CONFIG.siteUrl}/`,
      image: SEO_CONFIG.defaultOgImage,
      email: `mailto:${SEO_CONFIG.email}`,
      telephone: SEO_CONFIG.telephone,
      homeLocation: {
        '@type': 'Place',
        name: 'Galle & Colombo, Sri Lanka',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: SEO_CONFIG.address.addressLocality,
        addressRegion: SEO_CONFIG.address.addressRegion,
        addressCountry: SEO_CONFIG.address.addressCountry,
      },
      knowsAbout: [
        'Brand Identity Design',
        'Visual Design',
        'UI/UX Design',
        'Photo Manipulation',
        'Commercial Photography',
        'Editorial Photography',
        'Portrait Photography',
        'Wedding Photography',
        'Convocation Photography',
        'Event Photography',
        'Architectural Photography',
      ],
      worksFor: { '@id': SEO_CONFIG.ids.organization },
      sameAs: [...SEO_CONFIG.sameAs],
    },
    {
      '@type': 'WebSite',
      '@id': SEO_CONFIG.ids.website,
      url: `${SEO_CONFIG.siteUrl}/`,
      name: SEO_CONFIG.brandName,
      alternateName: [...SEO_CONFIG.alternateNames],
      description: SEO_CONFIG.defaultDescription,
      inLanguage: SEO_CONFIG.language,
      publisher: { '@id': SEO_CONFIG.ids.person },
    },
  ];
}

export function buildBreadcrumbNode(
  url: string,
  items: BreadcrumbItem[]
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

function setMetaTag(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
}

function setLinkTag(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteSeo(options: RouteSeoOptions) {
  if (typeof document === 'undefined') return;

  const fullTitle = formatTitle(options.title, options.dedupeTitle ?? true);
  const description = options.description || SEO_CONFIG.defaultDescription;
  const keywords = options.keywords || SEO_CONFIG.defaultKeywords;
  const url = canonicalUrl(options.path);
  const image = absoluteUrl(options.image);
  const imageAlt = options.imageAlt || fullTitle;
  const ogType = options.ogType || 'website';
  const robots = options.robots || 'index, follow';

  document.title = fullTitle;

  setMetaTag('meta[name="description"]', { name: 'description', content: description });
  setMetaTag('meta[name="keywords"]', { name: 'keywords', content: keywords });
  setMetaTag('meta[name="robots"]', { name: 'robots', content: robots });

  setLinkTag('canonical', url);

  // Open Graph
  setMetaTag('meta[property="og:type"]', { property: 'og:type', content: ogType });
  setMetaTag('meta[property="og:site_name"]', {
    property: 'og:site_name',
    content: SEO_CONFIG.brandName,
  });
  setMetaTag('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
  setMetaTag('meta[property="og:description"]', {
    property: 'og:description',
    content: description,
  });
  setMetaTag('meta[property="og:url"]', { property: 'og:url', content: url });
  setMetaTag('meta[property="og:image"]', { property: 'og:image', content: image });
  setMetaTag('meta[property="og:image:alt"]', { property: 'og:image:alt', content: imageAlt });

  // Twitter Card
  setMetaTag('meta[name="twitter:card"]', {
    name: 'twitter:card',
    content: 'summary_large_image',
  });
  setMetaTag('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
  setMetaTag('meta[name="twitter:description"]', {
    name: 'twitter:description',
    content: description,
  });
  setMetaTag('meta[name="twitter:image"]', { name: 'twitter:image', content: image });
  setMetaTag('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: imageAlt });

  // Connected Schema.org @graph JSON-LD
  const graph: Array<Record<string, unknown>> = [...buildBaseGraphNodes()];
  if (options.breadcrumbs && options.breadcrumbs.length > 0) {
    graph.push(buildBreadcrumbNode(url, options.breadcrumbs));
  }
  if (options.jsonLdNodes && options.jsonLdNodes.length > 0) {
    graph.push(...options.jsonLdNodes);
  }

  let script = document.getElementById(JSON_LD_SCRIPT_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

export function useSeo(options: RouteSeoOptions) {
  const serialized = JSON.stringify(options);
  useEffect(() => {
    applyRouteSeo(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized]);
}
