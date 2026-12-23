import 'server-only';
import { STORE_FEATURE_LINES } from '@/components/landing/llms-facts';
import { BRAND } from '@repo/contracts';
import type { Metadata } from 'next';
import { marketingPageInfo } from '@/components/landing/search-content';

/**
 * The marketing site's canonical origin: https://<root domain> in production (never www, never
 * the request's own host), http://localhost:<port> in development.
 */
export function siteUrl(): string {
  const root = (process.env.STOREFRONT_ROOT_DOMAIN ?? 'localhost').toLowerCase();
  if (root === 'localhost') return 'http://localhost:3200';
  if (root.startsWith('localhost:')) return `http://${root}`;
  return `https://${root}`;
}

/** Complete per-page metadata prevents generic descriptions leaking into social previews. */
export function marketingMetadata(path: string): Metadata {
  const info = marketingPageInfo(path);
  if (!info) return { robots: { index: false, follow: true } };
  // Google shows about 60 characters: long titles keep their words and drop the brand suffix.
  const branded = `${info.title} | ${BRAND.name}`;
  const title = info.title.includes(BRAND.name) || branded.length > 60 ? info.title : branded;
  const canonical = `${siteUrl()}${path === '/' ? '' : path.replace(/\/+$/, '')}`;
  const image = {
    url: `${siteUrl()}/brand/og`,
    width: 1200,
    height: 630,
    alt: `${BRAND.name}: ${BRAND.tagline}`,
  };
  return {
    title: { absolute: title },
    description: info.description,
    alternates: { canonical, languages: { 'en-IN': canonical, 'x-default': canonical } },
    openGraph: {
      type: 'website',
      title,
      description: info.description,
      siteName: BRAND.name,
      locale: 'en_IN',
      url: canonical,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description: info.description, images: [image] },
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  };
}

/** Only real marketing pages get a WebPage entity, with the same copy as their metadata. */
export function marketingWebPage(path: string) {
  const info = marketingPageInfo(path);
  if (!info) return null;
  const url = `${siteUrl()}${path === '/' ? '' : path}`;
  return {
    '@context': 'https://schema.org',
    '@type': info.type ?? 'WebPage',
    '@id': `${url}${path === '/' ? '/' : ''}#webpage`,
    url,
    name: info.title,
    description: info.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${siteUrl()}/#website` },
    publisher: { '@id': `${siteUrl()}/#organization` },
    ...(path !== '/' ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
  };
}

/** Serialises structured data for a <script type="application/ld+json"> (`<` is escaped so no string can close the script). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Organization + WebSite: who runs the site, shown on every marketing page. */
export function siteGraph(input: {
  email?: string | null;
  phone?: string | null;
  legalName?: string | null;
  address?: string | null;
}) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${url}/#organization`,
        name: BRAND.name,
        ...(input.legalName ? { legalName: input.legalName } : {}),
        ...(input.address ? { address: input.address } : {}),
        alternateName: BRAND.alternateNames,
        url,
        // Google wants a square logo of at least 112px; the full lockup goes in `image`.
        logo: {
          '@type': 'ImageObject',
          url: `${url}/brand/icon-512.png`,
          width: 512,
          height: 512,
        },
        image: `${url}/brand/logo.png`,
        slogan: BRAND.slogan,
        description: BRAND.description,
        areaServed: 'IN',
        ...(input.email || input.phone
          ? {
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'customer support',
                areaServed: 'IN',
                availableLanguage: ['en'],
                ...(input.email ? { email: input.email } : {}),
                ...(input.phone ? { telephone: input.phone } : {}),
              },
            }
          : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${url}/#website`,
        name: BRAND.name,
        alternateName: BRAND.alternateNames,
        url,
        inLanguage: 'en-IN',
        publisher: { '@id': `${url}/#organization` },
      },
    ],
  };
}

/** Says that a plan price does not include GST, which checkout adds. */
const beforeGst = (minor: number, priceCurrency: string) => ({
  '@type': 'UnitPriceSpecification',
  price: (minor / 100).toFixed(2),
  priceCurrency,
  valueAddedTaxIncluded: false,
});

/** The product itself, with the live plan prices (so search results never show stale ones). */
export function softwareApplication(
  plans: { name: string; priceMonthly: number; priceYearly: number | null; currency: string }[],
) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${url}/#software`,
    name: BRAND.name,
    alternateName: BRAND.alternateNames,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'E-commerce website builder',
    operatingSystem: 'Web',
    url,
    description: BRAND.description,
    publisher: { '@id': `${url}/#organization` },
    featureList: STORE_FEATURE_LINES.map((line) => line.replace(/^- /, '')),
    offers: plans.flatMap((p) => [
      {
        '@type': 'Offer',
        name: `${p.name} (monthly)`,
        price: (p.priceMonthly / 100).toFixed(2),
        priceCurrency: p.currency,
        priceSpecification: beforeGst(p.priceMonthly, p.currency),
        url: `${url}/pricing`,
      },
      ...(p.priceYearly !== null
        ? [
            {
              '@type': 'Offer',
              name: `${p.name} (yearly)`,
              price: (p.priceYearly / 100).toFixed(2),
              priceCurrency: p.currency,
              priceSpecification: beforeGst(p.priceYearly, p.currency),
              url: `${url}/pricing`,
            },
          ]
        : []),
    ]),
  };
}

export function faqPage(faqs: { q: string; a: string }[], path?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(path ? { '@id': `${siteUrl()}${path}#faq`, url: `${siteUrl()}${path}#faq` } : {}),
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function breadcrumbs(items: { name: string; path: string }[], path?: string) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    ...(path ? { '@id': `${url}${path}#breadcrumb` } : {}),
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${url}${item.path === '/' ? '' : item.path}`,
    })),
  };
}

/** Crawlers of AI assistants and answer engines that the marketing site welcomes. */
export const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
  'DuckAssistBot',
  'Meta-ExternalAgent',
  'cohere-ai',
];
