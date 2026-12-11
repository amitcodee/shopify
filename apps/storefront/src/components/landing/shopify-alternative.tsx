/* eslint-disable @next/next/no-html-link-for-pages -- marketing links require full page loads. */
import { FREE_TEMPLATE_COUNT } from '@repo/contracts';
import { AnswerSection } from './india-content';
import {
  buttonPrimary,
  buttonSecondary,
  container,
  CtaBand,
  PageHero,
  section,
  SectionHeading,
} from './page-parts';
import { fetchPlanTerms, termsSentence } from './public-api';
import { signupUrl } from './urls';

const comparison = [
  {
    topic: 'Subscription and total cost',
    ours: 'Plans are listed in INR with trial and billing terms on the pricing page. Include gateway, shipping, domain and any premium template costs in your budget.',
    shopify:
      'Shopify lists India plan prices by billing cycle. Check the current plan, app and theme costs for the setup you need.',
  },
  {
    topic: 'Payment gateway fees',
    ours: 'Use your own supported gateway or COD without a platform transaction fee. Built-in payment fees depend on your plan. Gateway processing charges are separate.',
    shopify:
      'Third-party payment provider fees can apply in addition to gateway charges. Shopify publishes the rates and exceptions in its pricing and payment documentation.',
  },
  {
    topic: 'Payment options in India',
    ours: 'Connect Razorpay, PayU, Cashfree, PhonePe or Paytm, or use supported Stripe and PayPal accounts. Enable COD separately. Methods depend on your gateway account.',
    shopify:
      'Shopify supports third-party providers. Confirm that your preferred provider and payment methods are available for your business location.',
  },
  {
    topic: 'Design and customization',
    ours: `Start with one of ${FREE_TEMPLATE_COUNT} free templates or a premium design. Change the layout, fonts, colors and content in the theme editor.`,
    shopify:
      'Shopify offers themes and an app ecosystem. Evaluate the theme, apps and any development work required by your store.',
  },
  {
    topic: 'Moving an existing store',
    ours: 'Import product data with Shopify-style CSV columns. Images, design, customer accounts, past orders and integrations need separate planning.',
    shopify:
      'The requirements depend on your current platform and migration method. Keep exports and check which data the chosen tools can transfer.',
  },
];

/** Other platforms Indian sellers shortlist; each links to our own written comparison. */
const OTHER_ALTERNATIVES = [
  {
    name: 'WooCommerce',
    href: '/blog/woocommerce-vs-makeeshop-india',
    note: 'Free WordPress plugin: full control, but you run hosting, updates, security and plugins yourself.',
  },
  {
    name: 'Wix',
    href: '/blog/wix-vs-makeeshop-india',
    note: 'General website builder with an online store option; strong design tools, less India-specific selling.',
  },
  {
    name: 'Zoho Commerce',
    href: '/blog/zoho-commerce-vs-makeeshop',
    note: 'Store builder from the Zoho suite; a natural fit if you already use Zoho Books or CRM.',
  },
  {
    name: 'Instamojo',
    href: '/blog/instamojo-vs-makeeshop',
    note: 'Payment links and a simple online store, popular with small sellers starting out.',
  },
  {
    name: 'Dukaan',
    href: '/blog/dukaan-vs-makeeshop-comparison',
    note: 'Mobile-first store builder aimed at quick catalogue stores for Indian sellers.',
  },
  {
    name: 'Marketplaces (Amazon, Meesho)',
    href: '/blog/marketplace-vs-own-store-india',
    note: 'Built-in buyers, but commissions, less branding and no customer list of your own.',
  },
  {
    name: 'All platforms compared',
    href: '/blog/best-ecommerce-platform-india-2027',
    note: 'Our longer guide to choosing an ecommerce platform in India, with a requirements checklist.',
  },
];

export async function ShopifyAlternativePage() {
  const terms = await fetchPlanTerms();
  return (
    <>
      <PageHero
        breadcrumbs={[{ label: 'Shopify alternatives in India' }]}
        eyebrow="Make E Shop vs Shopify"
        title="A Shopify alternative built around selling in India"
        subtitle="Make E Shop is a hosted ecommerce platform for Indian businesses that want their own storefront, supported Indian payment gateways, cash on delivery and GST invoicing tools. Compare the workflow and total cost before choosing your platform."
        actions={
          <>
            <a href={signupUrl} className={buttonPrimary}>
              Try Make E Shop
            </a>
            <a href="/pricing" className={buttonSecondary}>
              View current pricing
            </a>
          </>
        }
      />
      <nav aria-label="On this page" className="border-y border-mk-line bg-mk-surface">
        <div className={`${container} flex flex-wrap gap-x-6 gap-y-3 py-5 text-sm font-semibold`}>
          {[
            ['#fit', 'Who it suits'],
            ['#comparison', 'Compare platforms'],
            ['#cost', 'Work out your cost'],
            ['#migration', 'Migration checklist'],
            ['#faq', 'Questions'],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded text-mk-accent underline underline-offset-4 focus-visible:outline-2"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>
      <section id="fit" aria-labelledby="fit-title" className={`scroll-mt-24 ${section}`}>
        <div className={container}>
          <SectionHeading
            id="fit-title"
            eyebrow="Start with your requirements"
            title="Choose the platform that fits your business"
          />
          <div className="mt-8 grid gap-8 text-base leading-7 text-mk-muted md:grid-cols-2">
            <div>
              <h3 className="text-xl font-semibold text-mk-fg">Consider Make E Shop when…</h3>
              <p className="mt-4">
                You want a branded online store with product and inventory management, Indian
                payment options and order handling in one admin. The template editor lets you build
                without writing code, and you can use your own domain.
              </p>
              <p className="mt-4">
                For a fashion label, beauty business, food brand or local retail shop, start by
                testing your real catalog, delivery rules and checkout. Review the{' '}
                <a href="/features" className="underline underline-offset-4">
                  feature list
                </a>{' '}
                and plan limits against your daily work.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-mk-fg">
                Check specialist needs before moving
              </h3>
              <p className="mt-4">
                If your business depends on a particular Shopify app, POS setup, custom checkout or
                international integration, confirm how that workflow would work on Make E Shop
                before switching. Similar feature names do not guarantee identical behavior.
              </p>
              <p className="mt-4">
                The best Shopify alternative is the one that meets your requirements at a cost you
                understand. A test store with real products is more useful than choosing on
                subscription price alone.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section
        id="alternatives"
        aria-labelledby="alternatives-title"
        className={`scroll-mt-24 ${section}`}
      >
        <div className={container}>
          <SectionHeading
            id="alternatives-title"
            eyebrow="The wider shortlist"
            title="Shopify alternatives in India at a glance"
          />
          <p className="mt-6 max-w-3xl text-base leading-7 text-mk-muted">
            Indian sellers usually compare these options with Shopify. Each link opens our written
            comparison with Make E Shop; check current plans and fees on each provider’s own site
            before deciding.
          </p>
          <ul className="mt-8 grid gap-4 text-base leading-7 text-mk-muted md:grid-cols-2">
            {OTHER_ALTERNATIVES.map((a) => (
              <li key={a.href} className="rounded border border-mk-line p-5">
                <a href={a.href} className="font-semibold text-mk-fg underline underline-offset-4">
                  {a.name}
                </a>
                <p className="mt-2">{a.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section
        id="comparison"
        aria-labelledby="comparison-title"
        className={`scroll-mt-24 bg-mk-subtle ${section}`}
      >
        <div className={container}>
          <SectionHeading
            id="comparison-title"
            eyebrow="A practical comparison"
            title="Make E Shop and Shopify: what to evaluate"
            intro="Use this comparison as a buying checklist. Confirm the current plans, provider availability and any required integrations before subscribing."
          />
          <div
            role="region"
            aria-label="Platform comparison table"
            tabIndex={0}
            className="mt-9 overflow-x-auto rounded-xl border border-mk-line focus-visible:outline-2 focus-visible:outline-mk-accent"
          >
            <table className="w-full min-w-[680px] border-collapse bg-mk-surface text-left text-sm leading-6">
              <caption className="sr-only">
                Make E Shop and Shopify comparison for Indian merchants
              </caption>
              <thead className="bg-mk-elevated text-mk-fg">
                <tr>
                  <th scope="col" className="p-5">
                    What matters
                  </th>
                  <th scope="col" className="p-5">
                    Make E Shop
                  </th>
                  <th scope="col" className="p-5">
                    Shopify
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.topic} className="border-t border-mk-line align-top">
                    <th scope="row" className="w-1/5 p-5 font-semibold text-mk-fg">
                      {row.topic}
                    </th>
                    <td className="w-2/5 p-5 text-mk-muted">{row.ours}</td>
                    <td className="w-2/5 p-5 text-mk-muted">{row.shopify}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-5 text-sm leading-6 text-mk-muted">
            Shopify references reviewed on 5 December 2026:{' '}
            <a href="https://www.shopify.com/in/pricing" className="underline underline-offset-4">
              India pricing
            </a>{' '}
            and{' '}
            <a
              href="https://help.shopify.com/en/manual/payments/third-party-providers"
              className="underline underline-offset-4"
            >
              third-party payment providers
            </a>
            . Details can change. Shopify is a trademark of its owner; Make E Shop is an independent
            platform.
          </p>
        </div>
      </section>
      <section id="cost" aria-labelledby="cost-title" className={`scroll-mt-24 ${section}`}>
        <div className={container}>
          <SectionHeading
            id="cost-title"
            eyebrow="Plan your budget"
            title="Compare the full cost of selling online"
          />
          <div className="mt-8 max-w-3xl space-y-5 leading-7 text-mk-muted">
            {terms ? (
              <p className="font-semibold text-mk-fg">Entry plan: {termsSentence(terms)}</p>
            ) : null}
            <p>
              Add the subscription, gateway processing, any platform transaction fee, paid designs
              or apps, domain renewal and shipping charges. Separate one-time setup expenses from
              recurring bills. Check introductory offers against the regular renewal price.
            </p>
            <p>
              With Make E Shop, your own supported payment gateway and cash on delivery have no
              platform transaction fee. Built-in payments follow your plan’s fee terms. A zero
              platform fee does not remove the payment provider’s own charges.
            </p>
            <p>
              For India-specific operations, also try the{' '}
              <a href="/features/gst-invoicing" className="underline underline-offset-4">
                GST invoice and credit note workflow
              </a>
              . Verify the product tax information and reports with your accountant before relying
              on them for your filing process.
            </p>
            <a href="/pricing" className={buttonSecondary}>
              Review plans, limits and fees
            </a>
          </div>
        </div>
      </section>
      <section
        id="migration"
        aria-labelledby="migration-title"
        className={`scroll-mt-24 bg-mk-subtle ${section}`}
      >
        <div className={container}>
          <SectionHeading
            id="migration-title"
            eyebrow="A controlled move"
            title="How to move from Shopify to Make E Shop"
            intro="There is no automatic full-store migration. Product CSV import is the starting point; plan the rest before changing your domain."
          />
          <ol className="mt-9 grid list-decimal gap-6 pl-5 leading-7 text-mk-muted md:grid-cols-2 md:gap-x-12">
            <li>
              <strong className="text-mk-fg">Export and back up.</strong> Keep your source catalog,
              order records, customer records and a list of important URLs. Import a small product
              CSV sample first and check variants, prices and stock.
            </li>
            <li>
              <strong className="text-mk-fg">Rebuild your storefront.</strong> Choose a template,
              add product images, write store policies and recreate pages and menus. Customer
              accounts and historical orders are not imported by the product CSV.
            </li>
            <li>
              <strong className="text-mk-fg">Connect and test.</strong> Configure your gateway,
              shipping, taxes and COD settings. Run test orders, check emails and invoice details,
              and verify the stock changes.
            </li>
            <li>
              <strong className="text-mk-fg">Plan the domain change.</strong> Verify ownership and
              map important old URLs to their new destinations. Confirm redirect support for your
              setup before switching DNS, then monitor visits and orders after launch.
            </li>
          </ol>
          <a href="/switch" className={`mt-9 ${buttonPrimary}`}>
            Read the full migration checklist
          </a>
        </div>
      </section>
      <AnswerSection
        path="/shopify-alternative-india"
        title="Questions about choosing a Shopify alternative"
      />
      <CtaBand />
    </>
  );
}
