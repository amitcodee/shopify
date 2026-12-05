import 'server-only';
import { BRAND } from '@repo/contracts';

/**
 * The marketing site's canonical origin: https://<root domain> in production (never www, never
 * the request's own host), http://localhost:<port> in development.
 */
export function siteUrl(): string {
  const root = (process.env.STOREFRONT_ROOT_DOMAIN ?? 'localhost').toLowerCase();
  if (root === 'localhost') return 'http://localhost:3200';
  return `https://${root}`;
}

/** Serialises structured data for a <script type="application/ld+json"> (`<` is escaped so no string can close the script). */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Organization + WebSite: who runs the site, shown on every marketing page. */
export function siteGraph(input: { email?: string | null; phone?: string | null }) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${url}/#organization`,
        name: BRAND.name,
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
                availableLanguage: ['en', 'hi'],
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
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'E-commerce website builder',
    operatingSystem: 'Web',
    url,
    description: BRAND.description,
    publisher: { '@id': `${url}/#organization` },
    offers: plans.flatMap((p) => [
      {
        '@type': 'Offer',
        name: `${p.name} (monthly)`,
        price: (p.priceMonthly / 100).toFixed(2),
        priceCurrency: p.currency,
        url: `${url}/pricing`,
      },
      ...(p.priceYearly !== null
        ? [
            {
              '@type': 'Offer',
              name: `${p.name} (yearly)`,
              price: (p.priceYearly / 100).toFixed(2),
              priceCurrency: p.currency,
              url: `${url}/pricing`,
            },
          ]
        : []),
    ]),
  };
}

export function faqPage(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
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
