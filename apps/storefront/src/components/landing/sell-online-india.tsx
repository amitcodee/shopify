/* eslint-disable @next/next/no-html-link-for-pages -- marketing links require full page loads. */
import { BRAND, FREE_TEMPLATE_COUNT } from '@repo/contracts';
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
import { Photo } from './photos';
import { fetchPlanTerms, termsSentence } from './public-api';
import { signupUrl } from './urls';

const STEPS = [
  {
    number: '01',
    title: 'Create your store',
    body: 'Sign up, pick a template for your industry and add your first products. Your store gets its own address immediately — a free makeeshop.in subdomain or your own custom domain.',
  },
  {
    number: '02',
    title: 'Connect payments',
    body: 'Link a supported Indian gateway — Razorpay, PayU, Cashfree, PhonePe or Paytm — and enable cash on delivery. Your gateway account determines which payment methods are available.',
  },
  {
    number: '03',
    title: 'Set shipping rules',
    body: 'Define shipping zones, charges per region and dispatch time. Add free-shipping thresholds or flat rates. Your delivery promise should match what you can actually fulfil.',
  },
  {
    number: '04',
    title: 'Launch and sell',
    body: 'Test a complete order on your phone, check the admin, then share your store. Use discounts, collections and blog posts to bring shoppers in and give them reasons to buy.',
  },
];

const SELL_CATEGORIES = [
  {
    title: 'Fashion & clothing',
    body: 'Size charts, variant images and collection pages built for browsing. Sell sarees, western wear, kids clothing or accessories with the right product details.',
    href: '/blog/sell-clothes-online-india',
    linkLabel: 'Clothing selling guide',
  },
  {
    title: 'Food & beverages',
    body: 'Sell packaged food, bakery items, coffee or spices online. Display ingredients, weight and FSSAI details. Set delivery zones that match your shelf-life and cold chain.',
    href: '/blog/sell-food-online-india-fssai',
    linkLabel: 'Food selling guide',
  },
  {
    title: 'Handmade & homemade',
    body: 'Candles, soaps, jewelry, artwork or home décor. Photograph your craft, tell your story and price to cover materials, time and packaging.',
    href: '/blog/sell-homemade-products-online-india',
    linkLabel: 'Homemade products guide',
  },
  {
    title: 'Beauty & personal care',
    body: 'Skincare, haircare and cosmetics with ingredient lists, usage instructions and shade variants. Build trust with detailed descriptions and honest product photography.',
    href: '/templates',
    linkLabel: 'Browse beauty templates',
  },
  {
    title: 'Electronics & gadgets',
    body: 'Specifications, warranty terms and comparison tables matter here. Use collections for categories and filters to help buyers find the right model.',
    href: '/templates',
    linkLabel: 'Browse electronics templates',
  },
  {
    title: 'Home & living',
    body: 'Furniture, kitchenware, plants or décor. Show dimensions, materials and room context. Larger items need clear shipping cost and delivery time information.',
    href: '/templates',
    linkLabel: 'Browse home templates',
  },
];

const SELL_FAQS = [
  {
    q: 'How can I sell online in India?',
    a: 'Create an online store with an ecommerce platform like Make E Shop, add your products with photos and descriptions, connect a payment gateway for UPI, cards and COD, set your shipping zones and launch. You need a product to sell, a way to accept payments, and a plan to fulfil and deliver orders.',
  },
  {
    q: 'How much does it cost to sell online in India?',
    a: 'Your costs include a store subscription (starting from a few hundred rupees per month), payment gateway processing charges (typically 1.5–2.5% per transaction), shipping costs per order, and optionally a custom domain and premium template. Check the Make E Shop pricing page for current plan details.',
  },
  {
    q: 'Do I need GST registration to sell online?',
    a: 'GST requirements depend on your business type, turnover and what you sell. Generally, businesses exceeding the threshold turnover need GST registration. If you sell across state lines through an ecommerce platform, registration requirements may apply regardless of turnover. Consult a tax professional for your specific situation.',
  },
  {
    q: 'Can I sell online without a website?',
    a: 'You can sell through social media or marketplaces, but your own online store gives you control over branding, customer data, pricing and the buying experience. A store also avoids marketplace commissions and lets you build a direct relationship with your customers.',
  },
  {
    q: 'What products sell best online in India?',
    a: 'Fashion and apparel, beauty products, electronics, home décor and food items are popular categories. But success depends more on product quality, clear information, reliable delivery and trust than on the category itself. Start with products you know well and can supply reliably.',
  },
  {
    q: 'How do I get customers for my online store?',
    a: 'Start with your existing network — friends, family, existing customers. Use Instagram and WhatsApp to share products. Optimize your store for search engines. Run small, targeted campaigns once you have validated your product and checkout flow. Focus on repeat customers before scaling acquisition.',
  },
];

export async function SellOnlineIndiaPage() {
  const terms = await fetchPlanTerms();
  return (
    <>
      <PageHero
        breadcrumbs={[{ label: 'Sell online in India' }]}
        eyebrow="Your own online store"
        title="Sell online in India with your own ecommerce store"
        subtitle="Create a branded online store, accept UPI and COD, manage inventory, process orders and ship across India — all from one platform. No marketplace commissions, no code required."
        actions={
          <>
            <a href={signupUrl} className={buttonPrimary}>
              Start free trial →
            </a>
            <a href="/pricing" className={buttonSecondary}>
              View pricing
            </a>
          </>
        }
      />

      {/* How it works */}
      <section className={`bg-mk-subtle ${section}`}>
        <div className={container}>
          <SectionHeading
            title="From sign-up to selling in four steps"
            eyebrow="How it works"
          />
          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div key={step.number}>
                <span className="text-sm font-bold text-mk-accent">{step.number}</span>
                <h3 className="mt-2 text-lg font-semibold text-mk-fg">{step.title}</h3>
                <p className="mt-2 text-base leading-7 text-mk-muted">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What you can sell */}
      <section className={section}>
        <div className={container}>
          <SectionHeading
            title="Sell anything from fashion to food"
            eyebrow="Industry solutions"
            intro="Choose a template designed for your industry. Each one comes with the layout, sections and product display that suits what you sell."
          />
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SELL_CATEGORIES.map((cat) => (
              <div
                key={cat.title}
                className="rounded-2xl border border-mk-line bg-mk-surface p-6"
              >
                <h3 className="text-lg font-semibold text-mk-fg">{cat.title}</h3>
                <p className="mt-2 text-sm leading-6 text-mk-muted">{cat.body}</p>
                <a
                  href={cat.href}
                  className="mt-4 inline-block text-sm font-semibold text-mk-accent hover:underline"
                >
                  {cat.linkLabel} →
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Platform highlights */}
      <section className={`bg-mk-subtle ${section}`}>
        <div className={container}>
          <SectionHeading
            title="Built for selling in India"
            eyebrow="Platform features"
          />
          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Indian payment gateways',
                body: 'Razorpay, PayU, Cashfree, PhonePe, Paytm. Accept UPI, cards, net banking and wallets. Enable cash on delivery for orders where buyers prefer to pay at the door.',
              },
              {
                title: 'GST invoicing tools',
                body: 'Generate GST tax invoices and credit notes from your orders. Prepare GSTR-1 and GSTR-3B summaries from store records for review with your accountant.',
              },
              {
                title: `${FREE_TEMPLATE_COUNT}+ store templates`,
                body: 'Free and premium designs for every industry. Fashion, food, electronics, beauty, home — choose a starting point and customize colors, fonts and layout.',
              },
              {
                title: 'Inventory & orders',
                body: 'Track stock across variants, process orders, print shipping labels and manage returns. Set low-stock alerts and keep your catalog accurate.',
              },
              {
                title: 'Shipping zones',
                body: 'Set rates by region, offer free shipping above a threshold, or use flat rates. Configure dispatch time and delivery estimates that match your operations.',
              },
              {
                title: 'Your own domain',
                body: 'Start with a free subdomain and connect your branded domain when ready. Full SSL, custom email-from addresses and professional store URLs.',
              },
            ].map((f) => (
              <div key={f.title}>
                <h3 className="text-base font-semibold text-mk-fg">{f.title}</h3>
                <p className="mt-2 text-sm leading-6 text-mk-muted">{f.body}</p>
              </div>
            ))}
          </div>
          {terms && (
            <p className="mt-10 text-center text-sm text-mk-muted">{termsSentence(terms)}</p>
          )}
        </div>
      </section>

      {/* Photo + CTA */}
      <section className={section}>
        <div className={`${container} grid items-center gap-10 lg:grid-cols-2`}>
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-mk-accent uppercase">
              Ready to start?
            </p>
            <h2 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.03em] text-mk-fg sm:text-4xl">
              Your store is a few clicks away
            </h2>
            <p className="mt-4 text-lg leading-8 text-mk-muted">
              Start your free trial, add products, connect payments and launch. No credit card
              needed. Upgrade when your store is ready for customers.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href={signupUrl} className={buttonPrimary}>
                Start free trial →
              </a>
              <a href="/templates" className={buttonSecondary}>
                Browse templates
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl">
            <Photo name="boutique-interior" priority />
          </div>
        </div>
      </section>

      {/* Blog links */}
      <section className={`bg-mk-subtle ${section}`}>
        <div className={container}>
          <SectionHeading
            title="Guides to help you sell online"
            eyebrow="From the blog"
            intro="Practical advice for Indian businesses starting or growing an online store."
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'How to start an online store in India',
                href: '/blog/start-online-store-india',
              },
              {
                title: 'Online store costs in India',
                href: '/blog/online-store-cost-india',
              },
              {
                title: 'How to accept UPI payments',
                href: '/blog/accept-upi-payments-website',
              },
              {
                title: 'Product page SEO checklist',
                href: '/blog/product-page-seo-checklist',
              },
              {
                title: 'Cash on delivery operations',
                href: '/blog/cod-orders-rto-checklist',
              },
              {
                title: 'Ecommerce SEO checklist for India',
                href: '/blog/ecommerce-seo-checklist-india',
              },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-xl border border-mk-line bg-mk-surface px-5 py-4 font-semibold text-mk-fg transition hover:border-mk-accent hover:bg-mk-surface-2"
              >
                {link.title} →
              </a>
            ))}
          </div>
        </div>
      </section>

      <AnswerSection
        path="/sell-online-india"
        title="Questions about selling online in India"
        faqs={SELL_FAQS}
      />

      <CtaBand />
    </>
  );
}
