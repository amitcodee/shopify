import type { Flow } from './flow-diagram';
import { livePlanText } from './plan-facts';

/**
 * Search and answer-engine extras for each guide in guides-data.ts: a descriptive title and
 * meta description, the time it takes, a process diagram, real admin screenshots (captured from
 * a demo store by e2e/screenshots/guides.spec.ts) and short FAQs. Every statement must match the
 * shipped admin; labels in quotes are the admin's own.
 */
export interface GuideShot {
  /** File in /media/guides (WebP, 1366×860). */
  file: string;
  alt: string;
  caption: string;
  /** Shown after this step (1-based). */
  afterStep: number;
}

export interface GuideExtras {
  seoTitle: string;
  seoDescription: string;
  minutes: number;
  flow: Flow;
  shots: GuideShot[];
  faqs: { q: string; a: string }[];
}

export const GUIDE_EXTRAS: Record<string, GuideExtras> = {
  'create-your-store': {
    seoTitle: 'How to Create an Online Store in India (Step by Step)',
    seoDescription:
      'Create your online store in a few minutes: sign up, confirm your email, pick your store address, currency and industry, and open your admin. Screenshots included.',
    minutes: 10,
    flow: {
      title: 'From sign-up to your own store',
      steps: [
        { label: 'Create account', detail: 'Name, email and a password of 12+ characters' },
        { label: 'Confirm email', detail: 'Open the link we send (valid 24 hours)' },
        { label: 'Name your store', detail: 'Store name and a permanent store address' },
        { label: 'Currency and industry', detail: 'Picks a matching starting template' },
        { label: 'Open your admin', detail: 'Set up payments next' },
      ],
      caption: 'The order the sign-up and onboarding screens appear in.',
    },
    shots: [
      {
        file: 'create-your-store-1',
        alt: 'Make E Shop sign-up form with name, email and password fields filled in',
        caption: 'The sign-up form. A password needs at least 12 characters.',
        afterStep: 1,
      },
      {
        file: 'create-your-store-2',
        alt: 'Onboarding chapter 1 of 7: store name Chai Co and an available store address',
        caption:
          'Chapter 1 of onboarding: the store name and the store address, which is checked as you type.',
        afterStep: 3,
      },
    ],
    faqs: [
      {
        q: 'How long does it take to create a store?',
        a: 'Most people finish sign-up and onboarding in about ten minutes. Adding products and setting up payments takes longer and depends on your catalogue.',
      },
      {
        q: 'Can I change my store address later?',
        a: 'No. The store address you choose during onboarding is permanent. You can still connect your own domain later, and the store address keeps working alongside it.',
      },
      {
        q: 'Do I need to pay to create a store?',
        a: 'New stores start with a {{trial}}-day free trial. See the pricing page for the current plans after the trial.',
      },
    ],
  },
  'add-products': {
    seoTitle: 'How to Add Products, Variants and Collections to Your Store',
    seoDescription:
      'Add products with sizes, colours, prices and stock, upload photos, publish them and group them into collections. A step-by-step guide with admin screenshots.',
    minutes: 15,
    flow: {
      title: 'Adding a product',
      steps: [
        { label: 'Add product', detail: 'Title, description, status Draft' },
        { label: 'Options and variants', detail: 'Size, colour: price, SKU, stock each' },
        { label: 'Create, then images', detail: 'Upload photos with alt text' },
        { label: 'Set status Active', detail: 'The product shows on your store' },
        { label: 'Add to a collection', detail: 'Manual or automated by tag' },
      ],
    },
    shots: [
      {
        file: 'add-products-1',
        alt: 'Add product form with the title Wildflower Honey 500 g, status Active and a price in rupees',
        caption: 'The “Add product” form: title, status, price and starting stock.',
        afterStep: 1,
      },
      {
        file: 'add-products-2',
        alt: 'Products list showing four active products with photos, stock and prices in rupees',
        caption: 'The Products list after adding four products, with stock and prices.',
        afterStep: 4,
      },
    ],
    faqs: [
      {
        q: 'How many options can a product have?',
        a: 'Up to three options, such as size, colour and material. Every combination becomes a variant with its own price, SKU, weight and stock.',
      },
      {
        q: 'Which image formats can I upload?',
        a: 'JPEG, PNG, WebP, GIF or AVIF, up to 20 MB each. Add alt text so shoppers using screen readers and search engines know what the photo shows.',
      },
      {
        q: 'Can I import products from a spreadsheet?',
        a: 'Yes. Use “Import” on the Products page to upload a CSV, for example when moving from another platform.',
      },
    ],
  },
  'set-up-payments': {
    seoTitle: 'Set Up Online Payments: Razorpay, UPI, Cards and COD',
    seoDescription:
      'Connect Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal with your own keys, or offer cash on delivery. Step-by-step payment setup for your store.',
    minutes: 15,
    flow: {
      title: 'Ways your store gets paid',
      steps: [
        { label: 'Open Settings → Payments', detail: 'Ways to get paid' },
        { label: 'Connect your gateway', detail: 'Paste API keys, Verify and connect' },
        { label: 'Test, then go live', detail: 'Switch to live keys when ready' },
        { label: 'Use for checkout', detail: 'Pick the gateway shoppers pay with' },
        { label: 'Add cash on delivery', detail: 'Optional, with email confirmation' },
      ],
      caption: 'Your own gateway pays into your account; cash on delivery can run alongside it.',
    },
    shots: [
      {
        file: 'set-up-payments-1',
        alt: 'Settings, Payments page listing Razorpay and PhonePe under India with 0 of 9 gateways connected',
        caption:
          'Settings → Payments: each gateway card shows its country, currencies and how to connect it.',
        afterStep: 2,
      },
    ],
    faqs: [
      {
        q: 'Which payment gateways can I connect?',
        a: 'Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe and PayPal with your own API keys. Money goes straight to your gateway account.',
      },
      {
        q: 'Is there a platform fee when I use my own gateway?',
        a: 'No platform fee is added on sales through your own gateway or cash on delivery. Your gateway charges its own processing fees.',
      },
      {
        q: 'How do I test payments without real money?',
        a: 'Connect test keys first. Razorpay and Stripe read the mode from the key (rzp_test_ or sk_test_); other gateways have a “Test (no real money)” choice. Switch to live keys when you are ready.',
      },
      {
        q: 'Can I offer cash on delivery?',
        a: 'Yes. Tick “Offer cash on delivery” in the Cash on delivery card. You can also ask shoppers to confirm COD orders by email, which cancels unconfirmed orders after 12 hours.',
      },
    ],
  },
  'shipping-and-taxes': {
    seoTitle: 'Set Up Shipping Rates, PIN Code Delivery, Tax and GST Invoices',
    seoDescription:
      'Create shipping zones and rates, choose the PIN codes you deliver to and where COD is off, add tax rates and turn on GST invoices with CGST, SGST and IGST.',
    minutes: 20,
    flow: {
      title: 'Shipping and tax setup',
      steps: [
        { label: 'Shipping zone', detail: 'Countries as 2-letter codes' },
        { label: 'Shipping rates', detail: 'Standard, Express, order limits' },
        { label: 'PIN codes', detail: 'Delivery area, COD off, delivery days' },
        { label: 'Tax rates', detail: 'Country, region and rate %' },
        { label: 'GST invoices', detail: 'GSTIN, legal name, address' },
        { label: 'Product GST slab', detail: 'Tax rate and HSN per product' },
      ],
    },
    shots: [
      {
        file: 'shipping-and-taxes-1',
        alt: 'Settings, Shipping page with no zones yet, a note that shipping is currently free everywhere, and a Create zone button',
        caption:
          'Settings → Shipping before any zone exists: click “Create zone”, then add its rates.',
        afterStep: 1,
      },
      {
        file: 'shipping-and-taxes-2',
        alt: 'Settings, Taxes page explaining prices that include tax versus tax added at checkout, with GST invoices below',
        caption:
          'Settings → Taxes: choose whether your prices include GST (MRP) or tax is added at checkout, then set up GST invoices.',
        afterStep: 4,
      },
    ],
    faqs: [
      {
        q: 'What happens before I add a shipping zone?',
        a: 'Until you add a zone, customers get free standard shipping everywhere and no tax is charged.',
      },
      {
        q: 'Can my prices include GST, like MRP?',
        a: 'Yes. On the Taxes page, tick “My prices include tax (GST-inclusive / MRP)”. Otherwise tax is added on top of the price at checkout.',
      },
      {
        q: 'Can I deliver only to some PIN codes, or turn off COD for some?',
        a: 'Yes. Under “Delivery & PIN codes” on the Shipping page, deliver to all PIN codes, only the listed ones, or all except the listed ones, and list PIN codes where cash on delivery is off. Shoppers check their PIN code on the product page, and checkout refuses addresses outside your area.',
      },
      {
        q: 'Does the store split CGST, SGST and IGST?',
        a: 'Yes. With GST invoices turned on, orders inside your state show CGST and SGST, and orders to other states show IGST. Invoice numbers restart every April.',
      },
    ],
  },
  'apply-a-template': {
    seoTitle: 'How to Change Your Store Template and Customize the Design',
    seoDescription:
      'Preview any template on your own store, apply it in one click and customize colours, fonts, layout and homepage sections. Your products and content stay as they are.',
    minutes: 10,
    flow: {
      title: 'Changing your store’s design',
      steps: [
        { label: 'Settings → Theme', detail: 'Browse and filter templates' },
        { label: 'Preview', detail: 'Your store, new tab, shoppers see nothing yet' },
        { label: 'Apply', detail: 'Live within 30 seconds' },
        { label: 'Customize and save', detail: 'Colours, fonts, sections' },
      ],
    },
    shots: [
      {
        file: 'apply-a-template-1',
        alt: 'Theme settings with the template gallery, industry filters and the current template',
        caption: 'Settings → Theme: every template with industry and style filters.',
        afterStep: 1,
      },
      {
        file: 'apply-a-template-2',
        alt: 'Chai Co storefront catalogue page showing four products with photos and rupee prices',
        caption: 'What shoppers see: the Chai Co catalogue in its applied template.',
        afterStep: 3,
      },
    ],
    faqs: [
      {
        q: 'Will changing my template delete my products?',
        a: 'No. Templates change how your store looks, never your products or content. Headlines you have written are kept when you switch.',
      },
      {
        q: 'Can I see a template on my store before shoppers do?',
        a: 'Yes. “Preview” opens your own store in that template in a new tab. Nothing changes for shoppers until you click “Apply”.',
      },
    ],
  },
  'connect-a-domain': {
    seoTitle: 'Connect Your Own Domain to Your Online Store (DNS Guide)',
    seoDescription:
      'Add your own domain, create the TXT and CNAME records at your DNS provider, verify it and make it primary. HTTPS is set up for you. Step-by-step guide.',
    minutes: 15,
    flow: {
      title: 'Connecting a domain',
      steps: [
        { label: 'Add domain', detail: 'For example shop.example.com' },
        { label: 'Add DNS records', detail: 'TXT to prove ownership, CNAME to point' },
        { label: 'Verify', detail: 'Retry later if DNS has not spread' },
        { label: 'Make primary', detail: 'Emails and links use it' },
      ],
      caption: 'Your store address keeps working throughout.',
    },
    shots: [
      {
        file: 'connect-a-domain-1',
        alt: 'Settings, Domains page with the store address and an Add domain button',
        caption: 'Settings → Domains: your permanent store address, and “Add domain” for your own.',
        afterStep: 1,
      },
    ],
    faqs: [
      {
        q: 'Do I need to move my domain to connect it?',
        a: 'No. Keep the domain where you bought it and add the two DNS records your admin shows.',
      },
      {
        q: 'How long does domain verification take?',
        a: 'It depends on your DNS provider. Changes can take a while to spread; if the record is not found yet, click “Verify” again later.',
      },
      {
        q: 'Do I need to buy an SSL certificate?',
        a: 'No. HTTPS is set up for you once the domain is verified.',
      },
    ],
  },
  'run-a-discount': {
    seoTitle: 'Create Discount Codes and Gift Cards for Your Store',
    seoDescription:
      'Create percentage, fixed-amount and free-shipping discount codes with limits and dates, and issue or sell gift cards. Step-by-step guide with screenshots.',
    minutes: 10,
    flow: {
      title: 'Discounts and gift cards',
      steps: [
        { label: 'Create a code', detail: 'Percentage, fixed or free shipping' },
        { label: 'Limits and dates', detail: 'Minimum order, usage limit' },
        { label: 'Issue a gift card', detail: 'Optionally email it' },
        { label: 'Or sell gift cards', detail: 'A product sold as a gift card' },
      ],
    },
    shots: [
      {
        file: 'run-a-discount-1',
        alt: 'Discounts page with the Create discount code form: code, type Percentage off, value and optional limits',
        caption: 'Discounts: create a code and see its status.',
        afterStep: 1,
      },
      {
        file: 'run-a-discount-2',
        alt: 'Gift cards page with the Issue gift card form',
        caption: 'Gift cards: issue a card with a value and optional expiry.',
        afterStep: 3,
      },
    ],
    faqs: [
      {
        q: 'When does a discount use count?',
        a: 'Only when an order is paid. Abandoned checkouts do not use up a limited code.',
      },
      {
        q: 'Can I pause a discount code?',
        a: 'Yes. Use “Deactivate” to pause a code without deleting it.',
      },
    ],
  },
  'fulfil-and-refund': {
    seoTitle: 'How to Fulfil Orders, Track Delivery and Issue Refunds',
    seoDescription:
      'Print packing slips, fulfil orders one by one or in bulk, mark them out for delivery, delivered or RTO, refund full or partial amounts and process returns.',
    minutes: 10,
    flow: {
      title: 'An order’s life after payment',
      steps: [
        { label: 'Unfulfilled view', detail: 'Print the packing slip' },
        { label: 'Mark as fulfilled', detail: 'Courier and tracking, email sent' },
        { label: 'Delivery status', detail: 'Out for delivery, delivered or RTO' },
        { label: 'Refund if needed', detail: 'Amount, reason, restock' },
        { label: 'Returns', detail: 'Approve, receive and refund' },
      ],
    },
    shots: [
      {
        file: 'fulfil-and-refund-1',
        alt: 'Orders list with order 1001 paid and unfulfilled',
        caption: 'Orders: a new paid order waiting to be fulfilled.',
        afterStep: 1,
      },
      {
        file: 'fulfil-and-refund-2',
        alt: 'Order 1001 page with items, customer, payment and the Fulfill order form for carrier and tracking',
        caption:
          'The order page: items, customer and payment, with “Fulfill order” for carrier and tracking.',
        afterStep: 2,
      },
    ],
    faqs: [
      {
        q: 'Can I refund part of an order?',
        a: 'Yes. Enter any amount up to what was paid, add an optional reason and choose which items return to stock.',
      },
      {
        q: 'How do customers request a return?',
        a: 'From their account on your store. You review requests under Orders → Returns, approve or decline them, and use “Receive and refund” when the items arrive.',
      },
      {
        q: 'Can I fulfil or print packing slips for many orders at once?',
        a: 'Yes. Tick orders in the list, then use “Mark as fulfilled”, “Mark delivered” or “Print packing slips” in the bar that appears. Orders that do not qualify are skipped and listed with the reason.',
      },
      {
        q: 'Does Make E Shop update delivery status from the courier?',
        a: 'Not yet. There is no courier connection: you mark a shipment out for delivery, delivered or returned to origin (RTO) yourself, and the customer gets an email and sees the step on their order page.',
      },
      {
        q: 'Can I create an order for a phone or WhatsApp customer?',
        a: 'Yes. Use Draft orders → “Create order”, then “Send invoice” for online payment or “Mark as paid”.',
      },
    ],
  },
  'multi-currency': {
    seoTitle: 'Sell in Multiple Currencies with Your Own Exchange Rates',
    seoDescription:
      'Let shoppers browse and pay in other currencies: enable a currency, set its exchange rate and choose price rounding. Reports stay in your store currency.',
    minutes: 5,
    flow: {
      title: 'Adding a currency',
      steps: [
        { label: 'Settings → Currencies' },
        { label: 'Enable and set rate', detail: 'Per 1 unit of store currency' },
        { label: 'Choose rounding', detail: 'Exact, whole units or charm' },
        { label: 'Save', detail: 'Shoppers can switch currency' },
      ],
    },
    shots: [
      {
        file: 'multi-currency-1',
        alt: 'Settings, Currencies page listing currencies that can be enabled with a rate field',
        caption: 'Settings → Currencies: tick a currency and set its rate.',
        afterStep: 2,
      },
    ],
    faqs: [
      {
        q: 'Are exchange rates updated automatically?',
        a: 'No. You set the rate for each currency yourself, so prices change only when you change them.',
      },
      {
        q: 'Which currency do my reports use?',
        a: 'Your store currency. Gift cards and draft orders also always use the store currency.',
      },
    ],
  },
  'invite-staff': {
    seoTitle: 'Invite Staff with Roles and Turn On Two-Factor Sign-In',
    seoDescription:
      'Give staff only the access they need with roles and permissions, manage invitations, and protect your account with two-factor authentication. Step by step.',
    minutes: 5,
    flow: {
      title: 'Team access',
      steps: [
        { label: 'Invite staff', detail: 'Email, role, permissions' },
        { label: 'Adjust access', detail: 'Update or remove members' },
        { label: 'Turn on 2FA', detail: 'Authenticator app code' },
      ],
    },
    shots: [
      {
        file: 'invite-staff-1',
        alt: 'Settings, Staff page with the members list showing the store owner and an Invite staff button',
        caption: 'Settings → Staff: invite people and choose what they can do.',
        afterStep: 1,
      },
    ],
    faqs: [
      {
        q: 'What can an admin not do?',
        a: 'Admins can do everything except manage staff and billing. Staff get only the permissions you tick.',
      },
      {
        q: 'Can I see who changed something?',
        a: 'Yes. Settings → “Audit log” shows who changed what.',
      },
    ],
  },
  'api-and-webhooks': {
    seoTitle: 'Create Admin API Tokens and Signed Webhooks',
    seoDescription:
      'Connect other systems to your store: create scoped Admin API tokens, add signed webhooks for orders and products, and verify each delivery with HMAC-SHA256.',
    minutes: 15,
    flow: {
      title: 'Connecting another system',
      steps: [
        { label: 'Create a token', detail: 'Name and permissions, shown once' },
        { label: 'Add a webhook', detail: 'Event and endpoint URL' },
        { label: 'Verify signatures', detail: 'HMAC-SHA256 of the body' },
        { label: 'Call the API', detail: 'OpenAPI documentation' },
      ],
    },
    shots: [
      {
        file: 'api-and-webhooks-1',
        alt: 'Settings, Developer page on the Standard plan showing that the Developer API and webhooks need a higher plan',
        caption:
          'Settings → Developer on the Standard plan. API tokens and webhooks are part of the Pro plan; after upgrading, this page shows the token and webhook forms.',
        afterStep: 1,
      },
    ],
    faqs: [
      {
        q: 'Which plan includes the API and webhooks?',
        a: 'The developer API and webhooks are part of the Pro plan. See the pricing page for current plans.',
      },
      {
        q: 'What if I lose a token or signing secret?',
        a: 'Both are shown only once. Create a new token or webhook and remove the old one.',
      },
    ],
  },
};

export function guideExtras(slug: string): GuideExtras | undefined {
  return GUIDE_EXTRAS[slug];
}

// Plan numbers ({{trial}}, {{std.price}}, …) follow the live plans; see plan-facts.ts.
livePlanText(GUIDE_EXTRAS);
