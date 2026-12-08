/* eslint-disable @next/next/no-html-link-for-pages -- marketing links require full page loads. */
import { faqPage, jsonLd } from '@/lib/seo';
import { INDIA_FAQS } from './search-content';
import { buttonPrimary, buttonSecondary, container, section, SectionHeading } from './page-parts';

export function AnswerSection({
  path,
  title = 'Questions about selling online in India',
  faqs,
}: {
  path: string;
  title?: string;
  faqs?: { q: string; a: string }[];
}) {
  const items = faqs ?? INDIA_FAQS;
  return (
    <section
      id="faq"
      aria-labelledby="india-faq-title"
      className={`scroll-mt-24 bg-mk-subtle ${section}`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(faqPage(items, path)) }}
      />
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <SectionHeading id="india-faq-title" title={title} eyebrow="Before you start" />
        <div className="mt-9 divide-y divide-mk-line rounded-2xl border border-mk-line bg-mk-surface px-5 sm:px-8">
          {items.map(({ q, a }, index) => (
            <details key={q} open={index === 0} className="group py-5">
              <summary className="cursor-pointer rounded font-semibold text-mk-fg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mk-accent">
                {q}
              </summary>
              <p className="mt-3 text-base leading-7 text-mk-muted">{a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-sm leading-6 text-mk-muted">
          Review{' '}
          <a href="/pricing" className="underline underline-offset-4">
            current pricing
          </a>
          , follow the{' '}
          <a href="/guides" className="underline underline-offset-4">
            setup guides
          </a>
          , or{' '}
          <a href="/contact" className="underline underline-offset-4">
            contact support
          </a>{' '}
          for your store.
        </p>
      </div>
    </section>
  );
}

export function IndiaOverview() {
  const paths = [
    {
      title: 'UPI, cards and cash on delivery',
      body: 'Connect a supported gateway for online payments and offer COD. Check gateway approval and processing costs before you launch.',
      href: '/features/payments',
      link: 'Explore payment options',
    },
    {
      title: 'GST invoices and store records',
      body: 'Keep tax invoices, credit notes and return preparation alongside your orders. Set up your tax details and review exports with your accountant.',
      href: '/features/gst-invoicing',
      link: 'See GST invoicing tools',
    },
    {
      title: 'A storefront for your brand',
      body: 'Choose a template, add your products and manage stock from one admin. Preview the design before you open your store to customers.',
      href: '/templates',
      link: 'Find your store template',
    },
  ];
  return (
    <section
      aria-labelledby="india-store-title"
      className={`border-b border-mk-line bg-mk-surface ${section}`}
    >
      <div className={container}>
        <SectionHeading
          id="india-store-title"
          eyebrow="Make E Shop for Indian businesses"
          title="Your store. The payment options your customers use."
          intro="Make E Shop brings your storefront, payments, products and orders into one workspace. Build a store for your retail shop or online brand, with practical tools for selling in India."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {paths.map((item) => (
            <article
              key={item.href}
              className="flex flex-col rounded-2xl border border-mk-line bg-mk-bg p-6 sm:p-8"
            >
              <h3 className="text-xl font-semibold text-mk-fg">{item.title}</h3>
              <p className="mt-4 flex-1 leading-7 text-mk-muted">{item.body}</p>
              <a
                href={item.href}
                className="mt-6 rounded font-semibold text-mk-accent underline underline-offset-4 focus-visible:outline-2"
              >
                {item.link}
              </a>
            </article>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <a href="/shopify-alternative-india" className={buttonPrimary}>
            Compare with Shopify in India
          </a>
          <a href="/pricing" className={buttonSecondary}>
            See plans and fees
          </a>
        </div>
      </div>
    </section>
  );
}
