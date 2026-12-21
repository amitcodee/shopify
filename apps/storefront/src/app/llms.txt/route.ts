import { TEMPLATE_INDUSTRY_COPY } from '@/components/landing/template-industries';
import { type BlogPostCard, BRAND, type Paginated } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { FEATURE_AREAS } from '@/components/landing/features-data';
import { GLOSSARY } from '@/components/landing/glossary-data';
import { TOOLS } from '@/components/landing/tools-data';
import { GUIDES } from '@/components/landing/guides-data';
import { guideExtras } from '@/components/landing/guides-seo';
import { MARKETING_ARTICLES } from '@/components/landing/blog-data';
import {
  NOT_INCLUDED_LINES,
  planFactLines,
  STORE_FEATURE_LINES,
} from '@/components/landing/llms-facts';
import { INDIA_FAQS } from '@/components/landing/search-content';
import { requestHost, sf } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { siteUrl } from '@/lib/seo';
import { ensurePlanFacts } from '@/components/landing/plan-facts';

export const dynamic = 'force-dynamic';

/**
 * llms.txt (https://llmstxt.org): a plain summary of what Make E Shop is, what it costs and where
 * the details live, for AI assistants and answer engines. Built from live plan data.
 */
export async function GET(): Promise<Response> {
  await ensurePlanFacts();
  if (!isRootHost(await requestHost())) return storeLlms();
  const url = siteUrl();
  const planLines = await planFactLines();
  const body = `# ${BRAND.name}

> ${BRAND.description}

${BRAND.name} (${url}) is a hosted e-commerce platform for India. A merchant signs up, picks a template, adds products and gets an online store on a ${new URL(url).hostname} subdomain or their own domain. Prices are in Indian rupees, before 18% GST, which is added at checkout.

Also known as MakeeShop and MakeEShop. The canonical brand name is Make E Shop. This file is a navigation summary; use the linked pages for current product details and plan terms.

## Plans
${planLines.join('\n') || '- See the pricing page.'}

## What a store gets
${STORE_FEATURE_LINES.join('\n')}

## What it does not do
${NOT_INCLUDED_LINES.join('\n')}

## Product and business pages
- [Home](${url}/): product overview and store setup paths.
- [Sell online in India](${url}/sell-online-india): how to start selling online in India with your own ecommerce store.
- [Shopify alternatives in India](${url}/shopify-alternative-india): Make E Shop vs Shopify and other platforms, total costs, suitability and migration limits.
- [Pricing](${url}/pricing): plans, trial, fees and FAQ.
- [Features](${url}/features): everything a store can do.
${FEATURE_AREAS.map((f) => `- [${f.name}](${url}/features/${f.slug})`).join('\n')}
- [Templates](${url}/templates): every storefront design.
- [Switch](${url}/switch): moving from another platform.
- [Security](${url}/security): how store data is protected.
- [About Make E Shop](${url}/about): product and company information.
- [Contact](${url}/contact): support contact details.
- [Business terms and policies](${url}/legal)

## Guides
${GUIDES.map((g) => `- [${guideExtras(g.slug)?.seoTitle ?? g.title}](${url}/guides/${g.slug}/index.md): ${guideExtras(g.slug)?.seoDescription ?? g.summary}`).join('\n')}

## Free tools
${TOOLS.map((t) => `- [${t.heading}](${url}/tools/${t.slug}/index.md): ${t.description}`).join('\n')}

## Store templates by industry
${TEMPLATE_INDUSTRY_COPY.map((c) => `- [${c.heading}](${url}/templates/${c.id}/index.md): ${c.description}`).join('\n')}

## Glossary
${GLOSSARY.map((t) => `- [${t.term}](${url}/glossary/${t.slug}/index.md): ${t.definition}`).join('\n')}

## Articles
${MARKETING_ARTICLES.map((article) => `- [${article.title}](${url}/blog/${article.slug}/index.md): ${article.description}`).join('\n')}
- [All articles](${url}/blog) · [RSS feed](${url}/blog/feed.xml)

## Common questions
${INDIA_FAQS.map((faq) => `### ${faq.q}\n${faq.a}`).join('\n\n')}

## Machine-readable discovery
- [Robots rules](${url}/robots.txt)
- [XML sitemap](${url}/sitemap.xml)
- [RSS feed](${url}/blog/feed.xml)
- [This navigation file](${url}/llms.txt)
- [Full text of guides and glossary](${url}/llms-full.txt)

Plan prices and feature availability can change. Use the live pricing and product pages for current terms. This file is a navigation aid, not a ranking or citation guarantee.
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

/**
 * A store's own llms.txt: what the store is and its newest articles, each linked to its clean
 * Markdown copy, so assistants can cite the merchant's guides directly.
 */
async function storeLlms(): Promise<Response> {
  const shop = await getShop();
  if (!shop) notFound();
  if (shop.locked) return new Response('Not found', { status: 404 });
  const [origin, posts] = await Promise.all([
    storeOrigin(),
    sf<Paginated<BlogPostCard>>('/blog', { query: { page: 1 } }),
  ]);
  const articles = posts.items.map(
    (p) =>
      `- [${p.title}](${origin}/blog/${p.handle}/index.md)${p.excerpt ? `: ${p.excerpt.replace(/\s+/g, ' ')}` : ''}`,
  );
  const body = `# ${shop.name}

> ${shop.name} is an online store (${origin}). Prices are in ${shop.currency}.

## Shop
- [All products](${origin}/collections/all)
${shop.collections.map((collection) => `- [${collection.title}](${origin}/collections/${collection.handle})`).join('\n')}
${articles.length ? `\n## Articles\n${articles.join('\n')}\n- [All articles](${origin}/blog) · [RSS](${origin}/blog/feed.xml)\n` : ''}

## Machine-readable discovery
- [Robots rules](${origin}/robots.txt)
- [XML sitemap](${origin}/sitemap.xml)
- [This navigation file](${origin}/llms.txt)`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
    },
  });
}
