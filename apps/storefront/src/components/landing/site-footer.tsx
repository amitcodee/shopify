import { Logo } from './logo';
import { BRAND } from '@repo/contracts';
import { fetchContact } from './public-api';
import { CookiePreferencesButton } from './cookie-notice';
import { apiDocsUrl, loginUrl, signupUrl } from './urls';

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: 'Platform',
    links: [
      { label: 'All features', href: '/features' },
      { label: 'Templates', href: '/templates' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Sell online in India', href: '/sell-online-india' },
      { label: 'Switch to us', href: '/switch' },
      { label: 'Shopify alternatives in India', href: '/shopify-alternative-india' },
      {
        label: 'Best ecommerce platform in India',
        href: '/blog/best-ecommerce-platform-india-2027',
      },
    ],
  },
  {
    title: 'Features',
    links: [
      { label: 'Online store', href: '/features/online-store' },
      { label: 'Checkout', href: '/features/checkout' },
      { label: 'Payments', href: '/features/payments' },
      { label: 'GST invoicing', href: '/features/gst-invoicing' },
      { label: 'Products & inventory', href: '/features/inventory' },
      { label: 'Orders', href: '/features/orders' },
      { label: 'Marketing', href: '/features/marketing' },
      { label: 'Developers', href: '/features/developers' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Guides', href: '/guides' },
      { label: 'How to create an online store', href: '/guides/create-your-store' },
      { label: 'Ecommerce glossary', href: '/glossary' },
      { label: 'Free GST calculator', href: '/tools/gst-calculator' },
      { label: 'Free GST invoice generator', href: '/tools/gst-invoice-generator' },
      { label: 'Free return policy generator', href: '/tools/return-policy-generator' },
      { label: 'COD RTO cost calculator', href: '/tools/rto-cost-calculator' },
      { label: 'Free seller tools', href: '/tools' },
      { label: 'Blog & ecommerce insights', href: '/blog' },
      { label: 'FAQ', href: '/pricing#faq' },
      { label: 'API docs', href: apiDocsUrl, external: true },
      { label: 'Log in', href: loginUrl },
      { label: 'Start free trial', href: signupUrl },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Create a free online store', href: '/blog/create-online-store-free-india' },
      {
        label: 'Best payment gateways in India',
        href: '/blog/best-payment-gateway-ecommerce-india',
      },
      { label: 'What is a payment gateway?', href: '/glossary/payment-gateway' },
      { label: 'What is UPI?', href: '/glossary/upi' },
      { label: 'Sell jewellery online', href: '/blog/sell-jewelry-online-india' },
      { label: 'UPI QR code generator', href: '/tools/upi-qr-code-generator' },
      { label: 'Marketplace vs website calculator', href: '/tools/marketplace-fee-calculator' },
      { label: 'Shipping label maker', href: '/tools/shipping-label-generator' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Contact', href: '/contact' },
      { label: 'Security', href: '/security' },
      { label: 'Legal', href: '/legal' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms of Service', href: '/legal/terms' },
      { label: 'Privacy Policy', href: '/legal/privacy' },
      { label: 'Cookie Policy', href: '/legal/cookies' },
      { label: 'Billing & Refunds', href: '/legal/billing' },
      { label: 'Grievance Officer', href: '/legal/grievance' },
      { label: 'All policies', href: '/legal' },
    ],
  },
];

export async function SiteFooter() {
  const contact = await fetchContact();
  const owner = contact.legalName ?? BRAND.name;
  return (
    <footer className="mk-dark border-t border-white/10 bg-[#0c2524] text-mk-muted">
      <div className="mx-auto grid max-w-[90rem] gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_3.4fr] lg:px-[5.5rem]">
        <div>
          <Logo size="lg" />
          <p className="mt-5 max-w-xs text-sm leading-6">
            Make E Shop is an ecommerce platform for Indian businesses. Build your store, accept
            payments and manage orders in one place.
          </p>
          <a
            href={signupUrl}
            className="mt-6 inline-flex rounded-md bg-mk-action px-5 py-2.5 text-sm font-semibold text-mk-on-action transition hover:bg-mk-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
          >
            Start free trial
          </a>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3 xl:grid-cols-6">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-mk-fg uppercase">
                {col.title}
              </h2>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="rounded text-mk-dim hover:text-mk-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
                      {...(l.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                    >
                      {l.label}
                      {l.external ? <span aria-label="(opens in a new tab)"> ↗</span> : null}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-mk-line">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-2 px-5 py-6 text-xs text-mk-dim sm:flex-row sm:justify-between sm:px-8 lg:px-[5.5rem]">
          <div className="space-y-1">
            <p>
              © {new Date().getFullYear()} {owner}
              {contact.gstin ? <> · GSTIN {contact.gstin}</> : null}
            </p>
            {contact.registeredAddress ? (
              <p className="max-w-xl">{contact.registeredAddress.replace(/\s*\n\s*/g, ', ')}</p>
            ) : null}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {[
              ['Terms', '/legal/terms'],
              ['Privacy', '/legal/privacy'],
              ['Cookies', '/legal/cookies'],
            ].map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  className="rounded hover:text-mk-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mk-fg"
                >
                  {label}
                </a>
              </li>
            ))}
            <li>
              <CookiePreferencesButton />
            </li>
            <li>Plan prices are in Indian rupees, before GST. 18% GST is added at checkout.</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
