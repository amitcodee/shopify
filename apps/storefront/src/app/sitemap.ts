import { type StorefrontSitemap, THEME_TEMPLATES } from '@repo/contracts';
import type { MetadataRoute } from 'next';
import { FEATURE_AREAS } from '@/components/landing/features-data';
import { GUIDES } from '@/components/landing/guides-data';
import { LEGAL_DOCS } from '@/components/landing/legal-data';
import { requestHost, sf } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { siteUrl } from '@/lib/seo';

/** Depends on the request host (each store has its own), so never prerendered at build time. */
export const dynamic = 'force-dynamic';

/** The platform's own marketing pages, for the root host's sitemap. */
function platformSitemap(origin: string): MetadataRoute.Sitemap {
  const paths = [
    '/',
    '/pricing',
    '/templates',
    '/features',
    '/switch',
    '/security',
    '/guides',
    '/contact',
    '/about',
    '/legal',
    ...FEATURE_AREAS.map((f) => `/features/${f.slug}`),
    ...THEME_TEMPLATES.map((t) => `/templates/${t.id}`),
    ...GUIDES.map((g) => `/guides/${g.slug}`),
    ...LEGAL_DOCS.map((d) => `/legal/${d.slug}`),
  ];
  const now = new Date();
  return paths.map((path) => ({
    url: `${origin}${path}`,
    lastModified: now,
    changeFrequency: path === '/' || path === '/pricing' ? 'weekly' : 'monthly',
    priority:
      path === '/'
        ? 1
        : ['/pricing', '/templates', '/features'].includes(path)
          ? 0.9
          : path.startsWith('/legal')
            ? 0.3
            : 0.6,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!(await getShop())) {
    return isRootHost(await requestHost()) ? platformSitemap(siteUrl()) : [];
  }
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
