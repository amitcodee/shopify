import { TEMPLATE_INDUSTRY_COPY } from '@/components/landing/template-industries';
import type { StorefrontSitemap } from '@repo/contracts';
import type { MetadataRoute } from 'next';
import { FEATURE_AREAS } from '@/components/landing/features-data';
import { GLOSSARY } from '@/components/landing/glossary-data';
import { GUIDES } from '@/components/landing/guides-data';
import { LEGAL_DOCS } from '@/components/landing/legal-data';
import { MARKETING_ARTICLES } from '@/components/landing/blog-data';
import { MARKETING_PAGES } from '@/components/landing/search-content';
import { TOOLS } from '@/components/landing/tools-data';
import { requestHost, sf } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { siteUrl } from '@/lib/seo';

/** Depends on the request host (each store has its own), so never prerendered at build time. */
export const dynamic = 'force-dynamic';

/** The platform's own marketing pages, for the root host's sitemap. */
function platformSitemap(origin: string): MetadataRoute.Sitemap {
  const paths = [
    ...Object.keys(MARKETING_PAGES),
    ...MARKETING_ARTICLES.map((article) => `/blog/${article.slug}`),
    ...FEATURE_AREAS.map((f) => `/features/${f.slug}`),
    // Industry hubs only: single designs are noindex (near-duplicates).
    ...TEMPLATE_INDUSTRY_COPY.map((c) => `/templates/${c.id}`),
    ...GUIDES.map((g) => `/guides/${g.slug}`),
    ...GLOSSARY.map((t) => `/glossary/${t.slug}`),
    ...TOOLS.map((t) => `/tools/${t.slug}`),
    ...LEGAL_DOCS.map((d) => `/legal/${d.slug}`),
  ];
  // Only editorial articles have reliable content dates; never use request-time lastmod.
  const articleDates = new Map(
    MARKETING_ARTICLES.map((article) => [`/blog/${article.slug}`, article.updatedAt]),
  );
  return paths.map((path) => ({
    url: `${origin}${path}`,
    ...(articleDates.has(path) ? { lastModified: articleDates.get(path) } : {}),
    changeFrequency: path === '/' || path === '/pricing' ? 'weekly' : 'monthly',
    priority:
      path === '/'
        ? 1
        : ['/pricing', '/templates', '/features', '/sell-online-india', '/tools'].includes(path) ||
            path.startsWith('/tools/') ||
            path.startsWith('/templates/')
          ? 0.9
          : path.startsWith('/legal')
            ? 0.3
            : 0.6,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const shop = await getShop();
  if (!shop) {
    return isRootHost(await requestHost()) ? platformSitemap(siteUrl()) : [];
  }
  if (shop.locked) return [];
  const [origin, data] = await Promise.all([storeOrigin(), sf<StorefrontSitemap>('/sitemap')]);
  return [
    { url: `${origin}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${origin}/collections/all`, changeFrequency: 'daily' },
    ...data.collections.map((c) => ({
      url: `${origin}/collections/${c.handle}`,
      lastModified: c.updatedAt,
    })),
    ...data.products.map((p) => ({
      url: `${origin}/products/${p.handle}`,
      lastModified: p.updatedAt,
    })),
    { url: `${origin}/blog` },
    ...data.posts.map((p) => ({ url: `${origin}/blog/${p.handle}`, lastModified: p.updatedAt })),
    ...data.pages.map((p) => ({ url: `${origin}/pages/${p.handle}`, lastModified: p.updatedAt })),
    ...data.policies.map((kind) => ({ url: `${origin}/policies/${kind}` })),
  ];
}
