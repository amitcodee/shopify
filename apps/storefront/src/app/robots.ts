import type { MetadataRoute } from 'next';
import { requestHost } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { AI_CRAWLERS, siteUrl } from '@/lib/seo';

/** Depends on the request host (each store has its own), so never prerendered at build time. */
export const dynamic = 'force-dynamic';

/** Shopper-specific pages (carts, checkout, accounts, order and invoice links) stay unindexed. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const shop = await getShop();
  const disallow = ['/cart', '/checkout', '/account', '/orders/', '/invoices/', '/search'];
  const platform = !shop && isRootHost(await requestHost());
  return {
    // The marketing site welcomes AI assistants and answer engines by name (see /llms.txt).
    rules: platform
      ? [
          { userAgent: '*', allow: '/', disallow },
          { userAgent: AI_CRAWLERS, allow: '/', disallow },
        ]
      : // Stores welcome answer engines too: being cited by AI assistants brings shoppers.
        [
          { userAgent: '*', allow: '/', disallow },
          { userAgent: AI_CRAWLERS, allow: '/', disallow },
        ],
    ...(platform
      ? { sitemap: `${siteUrl()}/sitemap.xml`, host: siteUrl() }
      : shop
        ? { sitemap: `${await storeOrigin()}/sitemap.xml` }
        : {}),
  };
}
