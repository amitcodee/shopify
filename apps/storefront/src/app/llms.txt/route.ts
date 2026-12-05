import {
  type BlogPostCard,
  BRAND,
  type Paginated,
  THEME_INDUSTRIES,
  FREE_TEMPLATE_COUNT,
} from '@repo/contracts';
import { notFound } from 'next/navigation';
import { FEATURE_AREAS } from '@/components/landing/features-data';
import { GUIDES } from '@/components/landing/guides-data';
import { MARKETING_ARTICLES } from '@/components/landing/blog-data';
import { fetchPublicPlans } from '@/components/landing/public-api';
import { INDIA_FAQS } from '@/components/landing/search-content';
import { requestHost, sf } from '@/lib/api';
import { getShop, isRootHost, storeOrigin } from '@/lib/shop';
import { siteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const money = (minor: number, currency: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);

/**
 * llms.txt (https://llmstxt.org): a plain summary of what MakeeShop is, what it costs and where
 * the details live, for AI assistants and answer engines. Built from live plan data.
 */
export async function GET(): Promise<Response> {
  if (!isRootHost(await requestHost())) return storeLlms();
  const url = siteUrl();
  const plans = (await fetchPublicPlans()) ?? [];
  const planLines = plans.map((p) => {
    const parts = [`${money(p.priceMonthly, p.currency)}/month`];
    if (p.introPrice !== null && p.introCycles > 0 && p.introPrice < p.priceMonthly)
      parts.unshift(
        `${money(p.introPrice, p.currency)}/month for the first ${p.introCycles} months${p.introUpiOnly ? ' with UPI AutoPay' : ''}`,
      );
    const yearly =
      p.priceYearly !== null ? ` (or ${money(p.priceYearly, p.currency)} paid yearly)` : '';
    const fee =
      p.transactionFeeBps === 0
        ? 'no platform fee on sales'
        : `${p.transactionFeeBps / 100}% platform fee on sales through built-in payments (none on your own gateway or cash on delivery)`;
    const premium = p.features.includes('premium_templates')
      ? 'premium templates included'
      : 'premium templates sold separately';
    const trial = p.trialDays > 0 ? `${p.trialDays}-day free trial; ` : '';
    return `- ${p.name}: ${parts.join(', then ')}${yearly}; ${trial}${fee}; ${premium}; ${p.maxStaff === null ? 'unlimited' : p.maxStaff} staff accounts. Gateway processing charges are separate.`;
  });
  const body = `# ${BRAND.name}

> ${BRAND.description}

${BRAND.name} (${url}) is a hosted e-commerce platform for India. A merchant signs up, picks a template, adds products and gets an online store on a ${new URL(url).hostname} subdomain or their own domain. Prices are in Indian rupees and include taxes.

Also known as MakeeShop and MakeEShop. The canonical brand name is Make E Shop. This file is a navigation summary; use the linked pages for current product details and plan terms.

## Plans
${planLines.join('\n') || '- See the pricing page.'}

## What a store gets
- Online store with ${FREE_TEMPLATE_COUNT} free templates across ${THEME_INDUSTRIES.length} industries, a theme editor, pages, blog and navigation.
- Checkout with the merchant's own payment gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe, PayPal) and cash on delivery.
- Orders, returns, refunds, draft orders, abandoned checkouts, inventory, purchase orders and suppliers.
- GST tax invoices, credit notes and GSTR-1 / GSTR-3B preparation; review with your accountant before filing. Preparation is not automatic filing.
- Discounts, gift cards, customer segments, product reviews.
- Staff accounts with roles, two-factor sign-in, audit log, developer API and webhooks (Pro).

## Key pages
- [Shopify alternative in India](${url}/shopify-alternative-india): comparison, total costs, suitability and migration limits.
- [Pricing](${url}/pricing): plans, trial, fees and FAQ.
- [Features](${url}/features): everything a store can do.
${FEATURE_AREAS.map((f) => `- [${f.name}](${url}/features/${f.slug})`).join('\n')}
- [Templates](${url}/templates): every storefront design.
- [Switch](${url}/switch): moving from another platform.
- [Security](${url}/security): how store data is protected.
- [Contact](${url}/contact)
- [About Make E Shop](${url}/about)
- [Business terms and policies](${url}/legal)

## Common questions
${INDIA_FAQS.map((faq) => `### ${faq.q}\n${faq.a}`).join('\n\n')}

## Guides
${GUIDES.map((g) => `- [${g.title}](${url}/guides/${g.slug})`).join('\n')}

## Articles
${MARKETING_ARTICLES.map((article) => `- [${article.title}](${url}/blog/${article.slug}/index.md): ${article.description}`).join('\n')}
- [All articles](${url}/blog) · [RSS feed](${url}/blog/feed.xml)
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
  const [origin, posts] = await Promise.all([
    storeOrigin(),
    sf<Paginated<BlogPostCard>>('/blog', { query: { page: 1 } }).catch(() => null),
  ]);
  const articles = (posts?.items ?? []).map(
    (p) =>
      `- [${p.title}](${origin}/blog/${p.handle}/index.md)${p.excerpt ? `: ${p.excerpt.replace(/\s+/g, ' ')}` : ''}`,
  );
  const body = `# ${shop.name}

> ${shop.name} is an online store (${origin}). Prices are in ${shop.currency}.

## Shop
- [All products](${origin}/collections/all)
${articles.length ? `\n## Articles\n${articles.join('\n')}\n- [All articles](${origin}/blog) · [RSS](${origin}/blog/feed.xml)\n` : ''}`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
    },
  });
}
