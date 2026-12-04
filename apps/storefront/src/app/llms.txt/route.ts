import { BRAND } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { FEATURE_AREAS } from '@/components/landing/features-data';
import { GUIDES } from '@/components/landing/guides-data';
import { fetchPublicPlans } from '@/components/landing/public-api';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';
import { siteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const rupees = (minor: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(minor / 100);

/**
 * llms.txt (https://llmstxt.org): a plain summary of what MakeeShop is, what it costs and where
 * the details live, for AI assistants and answer engines. Built from live plan data.
 */
export async function GET(): Promise<Response> {
  if (!isRootHost(await requestHost())) notFound();
  const url = siteUrl();
  const plans = (await fetchPublicPlans()) ?? [];
  const planLines = plans.map((p) => {
    const parts = [`${rupees(p.priceMonthly)}/month`];
    if (p.introPrice !== null && p.introCycles > 0)
      parts.unshift(`${rupees(p.introPrice)}/month for the first ${p.introCycles} months`);
    const yearly = p.priceYearly !== null ? ` (or ${rupees(p.priceYearly)} paid yearly)` : '';
    const fee =
      p.transactionFeeBps === 0
        ? 'no platform fee on sales'
        : `${p.transactionFeeBps / 100}% platform fee on sales through built-in payments (none on your own gateway or cash on delivery)`;
    const premium = p.features.includes('premium_templates')
      ? 'premium templates included'
      : 'premium templates sold separately';
    return `- ${p.name}: ${parts.join(', then ')}${yearly}; ${p.trialDays}-day free trial; ${fee}; ${premium}; ${p.maxStaff === null ? 'unlimited' : p.maxStaff} staff accounts.`;
  });
  const body = `# ${BRAND.name}

> ${BRAND.description}

${BRAND.name} (${url}) is a hosted e-commerce platform for India. A merchant signs up, picks a template, adds products and gets an online store on a ${new URL(url).hostname} subdomain or their own domain. Prices are in Indian rupees and include taxes.

## Plans
${planLines.join('\n') || '- See the pricing page.'}

## What a store gets
- Online store with free templates for 12 industries, a theme editor, pages, blog and navigation.
- Checkout with the merchant's own payment gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe, PayPal) and cash on delivery.
- Orders, returns, refunds, draft orders, abandoned checkouts, inventory, purchase orders and suppliers.
- GST tax invoices, credit notes and GSTR-1 / GSTR-3B preparation.
- Discounts, gift cards, customer segments, product reviews.
- Staff accounts with roles, two-factor sign-in, audit log, developer API and webhooks (Pro).

## Key pages
- [Pricing](${url}/pricing): plans, trial, fees and FAQ.
- [Features](${url}/features): everything a store can do.
${FEATURE_AREAS.map((f) => `- [${f.name}](${url}/features/${f.slug})`).join('\n')}
- [Templates](${url}/templates): every storefront design.
- [Switch](${url}/switch): moving from another platform.
- [Security](${url}/security): how store data is protected.
- [Contact](${url}/contact)

## Guides
${GUIDES.map((g) => `- [${g.title}](${url}/guides/${g.slug})`).join('\n')}
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
