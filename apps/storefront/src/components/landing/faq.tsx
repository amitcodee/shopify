import { faqPage, jsonLd } from '@/lib/seo';
import { FREE_TEMPLATE_COUNT, PREMIUM_FROM_PRICE, PREMIUM_STYLES } from '@repo/contracts';
import { fetchPlanTerms } from './public-api';
import { inr } from './template-card';

const FEES_ANSWER = '__FEES__';

const FAQS: { q: string; a: string }[] = [
  {
    q: 'Can I use my own domain?',
    a: 'Yes. Every store gets its own address as soon as you create it, and you can connect a domain you own. You prove ownership with a DNS record, and HTTPS certificates are issued and renewed automatically.',
  },
  {
    q: 'How do I get paid?',
    a: 'Paste the API keys of your own Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal account and money settles straight to it. You can also offer cash on delivery. Every gateway has a test mode, so you can place test orders before going live.',
  },
  {
    q: 'Do I need to know how to code?',
    a: `No. Pick one of ${FREE_TEMPLATE_COUNT} free templates (or a premium design), then change colors, fonts, layout and wording from your admin. Templates are settings rather than code, so switching design never breaks your store.`,
  },
  {
    q: 'Are there paid templates?',
    a: `${FREE_TEMPLATE_COUNT} templates are free, one for every industry. The rest are sold by design style (${PREMIUM_STYLES.length} styles): buy a style once per store from ${inr(PREMIUM_FROM_PRICE)} plus 18% GST, and use it in every industry. You can preview any of them free on your own products first, and the Pro plan includes every design.`,
  },
  {
    q: 'Can I switch templates later?',
    a: 'Any time. Applying a new template keeps your products, pages and the headlines you have written — only the design changes.',
  },
  {
    q: 'Can shoppers pay in their own currency?',
    a: 'Yes. Enable the currencies you want with your own exchange rates and rounding, and shoppers see prices in the one they pick. They can pay in it when your gateway supports that currency (Stripe or PayPal); Indian gateways charge in rupees. Your reports stay in your store currency.',
  },
  {
    q: 'What fees will I pay?',
    a: FEES_ANSWER,
  },
  {
    q: 'Which payment methods can my customers use?',
    a: 'Connect your own Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal account so money settles straight to your bank, and offer cash on delivery. Each phone number can hold only a few open cash orders, and you can require shoppers to confirm cash orders from their email, which cuts fake orders.',
  },
  {
    q: 'What happens when my trial ends?',
    a: 'Subscribe any time during the trial with UPI AutoPay or a card; the first charge happens when the trial ends. If you do not subscribe, the storefront pauses and your data is kept until you do.',
  },
  {
    q: 'Can I bring my existing products?',
    a: 'Yes. Import products from a CSV file with familiar Shopify-style columns, one row per variant. You can export your catalog the same way.',
  },
  {
    q: 'How is my data kept secure?',
    a: 'Each store’s data is isolated at the database level, passwords are hashed with Argon2id, staff can protect sign-in with two-factor authentication, and webhooks are signed so you can verify them.',
  },
];

export async function Faq() {
  const terms = await fetchPlanTerms();
  const fees = terms
    ? `Only your plan: ${terms.phrase}. 18% GST is added to these prices at checkout.${terms.noSalesFee ? ' We take no fee on your sales.' : ` On this plan, payments through our built-in payments carry a ${(terms.salesFeeBps / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}% platform fee; there is none on your own gateway or cash on delivery, and none on Pro.`} Your payment gateway charges its own processing fees separately.`
    : 'Only your plan, shown on this page, plus 18% GST. Your payment gateway charges its own processing fees separately.';
  const faqs = FAQS.map((f) => (f.a === FEES_ANSWER ? { ...f, a: fees } : f));
  return (
    <section id="faq" className="scroll-mt-24 bg-mk-subtle py-20 sm:py-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(faqPage(faqs)) }}
      />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-[0.14em] text-mk-accent uppercase">FAQ</p>
          <h2 className="mt-4 font-[family-name:var(--font-display)] text-[2rem] leading-tight font-semibold tracking-[-0.03em] text-mk-fg sm:text-5xl">
            Questions, answered
          </h2>
        </div>
        <div className="mt-12 divide-y divide-mk-line rounded-xl bg-mk-surface shadow-[0_20px_40px_-30px_rgb(10_34_54/0.35)] ring-1 ring-mk-line">
          {faqs.map(({ q, a }) => (
            <details key={q} className="group px-5 sm:px-7">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded py-5 font-semibold text-mk-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg [&::-webkit-details-marker]:hidden">
                {q}
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                  className="size-5 shrink-0 text-mk-dim transition group-open:rotate-45"
                >
                  <path d="M10 4a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2h-4v4a1 1 0 1 1-2 0v-4H5a1 1 0 1 1 0-2h4V5a1 1 0 0 1 1-1Z" />
                </svg>
              </summary>
              <p className="-mt-1 pb-5 text-mk-muted leading-7">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
