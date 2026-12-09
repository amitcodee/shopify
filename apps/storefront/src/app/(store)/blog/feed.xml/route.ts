import type { BlogPostCard, Paginated } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { MARKETING_ARTICLES } from '@/components/landing/blog-data';
import { sf } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { requestHost } from '@/lib/api';
import { siteUrl } from '@/lib/seo';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

export const dynamic = 'force-dynamic';

const xml = (v: string) =>
  v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Characters XML 1.0 does not allow.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

/** RSS 2.0 feed of the newest posts, for feed readers, newsletters and aggregators. */
export async function GET(): Promise<Response> {
  await ensurePlanFacts();
  const shop = await getShop();
  if (!shop && isRootHost(await requestHost())) {
    const origin = siteUrl();
    const items = MARKETING_ARTICLES.map((article) => {
      const link = `${origin}/blog/${article.slug}`;
      return `    <item>
      <title>${xml(article.title)}</title>
      <link>${xml(link)}</link>
      <guid isPermaLink="true">${xml(link)}</guid>
      <pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>
      <category>${xml(article.category)}</category>
      <description>${xml(article.description)}</description>
    </item>`;
    }).join('\n');
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Make E Shop Blog</title>
    <link>${xml(`${origin}/blog`)}</link>
    <atom:link href="${xml(`${origin}/blog/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>Practical ecommerce guides for Indian businesses.</description>
    <language>en-IN</language>
${items}
  </channel>
</rss>
`;
    return new Response(body, {
      headers: {
        'content-type': 'application/rss+xml; charset=utf-8',
        'cache-control': 'public, max-age=600',
      },
    });
  }
  if (!shop) notFound();
  if (shop.locked) return new Response('Not found', { status: 404 });
  const [origin, page] = await Promise.all([
    storeOrigin(),
    sf<Paginated<BlogPostCard>>('/blog', { query: { page: 1 } }),
  ]);
  const items = page.items
    .map((p) => {
      const link = `${origin}/blog/${p.handle}`;
      return `    <item>
      <title>${xml(p.title)}</title>
      <link>${xml(link)}</link>
      <guid isPermaLink="true">${xml(link)}</guid>
      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>${
        p.author ? `\n      <dc:creator>${xml(p.author)}</dc:creator>` : ''
      }${p.tags.map((t) => `\n      <category>${xml(t)}</category>`).join('')}
      <description>${xml(p.excerpt)}</description>${
        p.coverImageUrl
          ? `\n      <enclosure url="${xml(p.coverImageUrl)}" type="image/webp" length="0" />`
          : ''
      }
    </item>`;
    })
    .join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${xml(`${shop.name} Blog`)}</title>
    <link>${xml(`${origin}/blog`)}</link>
    <atom:link href="${xml(`${origin}/blog/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>${xml(`News, guides and stories from ${shop.name}.`)}</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
  return new Response(body, {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=600',
    },
  });
}
