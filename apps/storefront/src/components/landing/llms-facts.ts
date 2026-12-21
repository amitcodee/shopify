import { FREE_TEMPLATE_COUNT, THEME_INDUSTRIES } from '@repo/contracts';
import { fetchPublicPlans } from './public-api';

const money = (minor: number, currency: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(minor / 100);

/**
 * One line per plan, from live plan data, for /llms.txt and /llms-full.txt. Answer engines quote
 * these, so they say exactly what the pricing page says and never more.
 */
export async function planFactLines(): Promise<string[]> {
  const plans = (await fetchPublicPlans()) ?? [];
  return plans.map((p) => {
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
    return `- ${p.name}: ${parts.join(', then ')}${yearly}; ${trial}${fee}; ${premium}; ${p.maxStaff === null ? 'unlimited' : p.maxStaff} staff accounts. ${p.currency === 'INR' ? 'Prices exclude 18% GST, added at checkout. ' : ''}Gateway processing charges are separate.`;
  });
}

/** What every store gets, in plain lines. */
export const STORE_FEATURE_LINES = [
  `- Online store with ${FREE_TEMPLATE_COUNT} free templates across ${THEME_INDUSTRIES.length} industries, a theme editor, pages, blog and navigation.`,
  "- Checkout with the merchant's own payment gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe, PayPal) and cash on delivery.",
  '- Orders, returns, refunds, draft orders, abandoned checkouts, inventory, purchase orders and suppliers.',
  '- GST tax invoices, credit notes and GSTR-1 / GSTR-3B preparation; review with your accountant before filing. Preparation is not automatic filing.',
  '- Discounts, gift cards, customer segments, product reviews.',
  '- Staff accounts with roles, two-factor sign-in, audit log, developer API and webhooks (Pro).',
];

/** Things the platform does not do, so assistants do not claim them. */
export const NOT_INCLUDED_LINES = [
  '- No built-in courier or shipping-label integration: merchants ship with the courier of their choice and add tracking details themselves.',
  '- GST returns are prepared for review, not filed automatically.',
];
