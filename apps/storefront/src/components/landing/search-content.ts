import { findTemplateIndustry } from './template-industries';
import { BRAND, findThemeTemplate } from '@repo/contracts';
import { findMarketingArticle } from './blog-data';
import { findFeatureArea } from './features-data';
import { guideExtras } from './guides-seo';
import { findGlossaryTerm } from './glossary-data';
import { findTool } from './tools-data';
import { findGuide } from './guides-data';
import { findLegalDoc } from './legal-data';
import { livePlanText } from './plan-facts';

export interface MarketingPageInfo {
  title: string;
  description: string;
  label: string;
  type?: 'AboutPage' | 'ContactPage' | 'CollectionPage';
}

/** One identity and one page description across search, social previews and JSON-LD. */
export const MARKETING_PAGES: Record<string, MarketingPageInfo> = {
  '/': {
    title: 'Make E Shop: Create Your Online Store in India, No Coding',
    description:
      'Build your online store with Make E Shop. An India-focused Shopify alternative with UPI, cash on delivery, GST invoicing tools and storefront templates.',
    label: 'Home',
  },
  '/sell-online-india': {
    title: 'How to Sell Online in India: Your Own Ecommerce Store',
    description:
      'Start selling online in India with your own store. Accept UPI, COD and cards, manage inventory, ship across India and grow your brand — no marketplace commissions.',
    label: 'Sell online in India',
  },
  '/shopify-alternative-india': {
    title: 'Shopify Alternatives in India: Make E Shop and Others Compared',
    description:
      'Shopify alternatives for Indian sellers: Make E Shop, WooCommerce, Wix, Zoho Commerce, Instamojo and Dukaan compared on payments, fees, GST workflows and migration.',
    label: 'Shopify alternatives in India',
  },
  '/pricing': {
    title: 'Online Store Plans & Pricing in India',
    description:
      'See Make E Shop plans in INR, trial terms, monthly and yearly billing, platform fees and included features. Compare the full cost before starting your store.',
    label: 'Pricing',
  },
  '/features': {
    title: 'Ecommerce Features for Indian Businesses',
    description:
      'Explore Make E Shop tools for online stores, UPI payments, checkout, GST invoices, inventory, orders and marketing. Find the features your business needs.',
    label: 'Features',
    type: 'CollectionPage',
  },
  '/templates': {
    title: 'Online Store Templates for Your Business',
    description:
      'Browse free and premium Make E Shop ecommerce templates for fashion, beauty, food and more. Preview designs and choose a storefront for your brand.',
    label: 'Templates',
    type: 'CollectionPage',
  },
  '/switch': {
    title: 'Move Your Online Store to Make E Shop',
    description:
      'Move your catalog with a Shopify-style product CSV. Follow the Make E Shop checklist for images, payments, domain setup and testing before launch.',
    label: 'Switch to Make E Shop',
  },
  '/blog': {
    title: 'Ecommerce Guides for India: Start, Sell and Grow',
    description:
      'Learn to build with Make E Shop: online store setup, selling clothes, product photos, inventory, payments and SEO guides for Indian businesses.',
    label: 'Blog',
    type: 'CollectionPage',
  },
  '/security': {
    title: 'Store Security & Data Protection',
    description:
      'Learn how Make E Shop protects store data with database isolation, hosted gateway payments, staff permissions, two-factor sign-in and signed webhooks.',
    label: 'Security',
  },
  '/guides': {
    title: 'Online Store Setup & Selling Guides',
    description:
      'Learn how to launch and run a Make E Shop store: add products, choose a template, connect payments, set shipping and manage orders step by step.',
    label: 'Guides',
    type: 'CollectionPage',
  },
  '/tools': {
    title: 'Free Tools for Online Sellers: GST Calculator & Policy Generators',
    description:
      'Free tools for Indian sellers: GST calculator and invoice generator, UPI QR codes, margin and courier weight calculators, and store policy generators.',
    label: 'Free tools',
    type: 'CollectionPage',
  },
  '/glossary': {
    title: 'Ecommerce Glossary: UPI, COD, RTO, GST and More Explained',
    description:
      'Plain-English definitions of the ecommerce terms Indian sellers meet: payment gateways, UPI, COD, RTO, GSTIN, HSN codes, SKUs, chargebacks, AEO and more.',
    label: 'Glossary',
    type: 'CollectionPage',
  },
  '/about': {
    title: 'About Make E Shop',
    description:
      'Meet Make E Shop, an ecommerce platform for Indian businesses. Learn about the product, its approach to online selling and the business behind it.',
    label: 'About',
    type: 'AboutPage',
  },
  '/contact': {
    title: 'Contact Make E Shop Support',
    description:
      'Get help with your Make E Shop store. Find support contact details, setup guides and answers about payments, plans and running your online business.',
    label: 'Contact',
    type: 'ContactPage',
  },
  '/legal': {
    title: 'Terms, Privacy & Store Policies',
    description:
      'Read Make E Shop policies for subscriptions, billing, refunds, privacy, cookies and acceptable use, with business and grievance contact details.',
    label: 'Legal',
    type: 'CollectionPage',
  },
};

/**
 * Search titles and descriptions for pages that already rank on Google's first two pages, written
 * for the searches they appear for (Search Console, December 2026). The page's own heading stays.
 */
const SEARCH_OVERRIDES: Record<string, { title?: string; description?: string }> = {
  '/blog/gst-registration-online-selling-india': {
    description:
      'When online sellers in India must register for GST, what a GST invoice needs and the filing basics, explained simply for small ecommerce businesses.',
  },
  '/blog/ecommerce-shipping-strategy-india': {
    description:
      'Self-ship, courier aggregator or direct courier contract? Choose shipping for your Indian online store, with packaging, COD, returns and RTO covered.',
  },
  '/blog/first-100-customers-online-store': {
    description:
      'How to get your first 100 customers for a new online store in India: your network, WhatsApp, Instagram, Google Business Profile, local marketing.',
  },
  '/blog/whatsapp-business-ecommerce-india': {
    description:
      'Use WhatsApp Business for your online store in India: catalog, order updates, customer support, broadcasts that people do not block, and measuring results.',
  },
  '/blog/sell-organic-products-online-india': {
    description:
      'Sell organic food, skincare and natural products online in India: certification, honest labelling, building trust and finding health-conscious buyers.',
  },
  '/blog/sell-handicrafts-online-india': {
    description:
      'Where to sell handmade products in India (own website, Etsy, Amazon, Instagram, craft fairs) and how: sourcing, GI tags, storytelling and pricing.',
  },
  '/blog/ecommerce-legal-requirements-india': {
    description:
      'Legal requirements for an online store in India: business registration, GST, the E-Commerce Rules, consumer protection, policies and data privacy.',
  },
  '/blog/ecommerce-trends-india-2027': {
    description:
      'The ecommerce trends shaping Indian online retail in 2027, from quick commerce and social selling to regional languages and AI, and what sellers can use.',
  },
  '/blog/d2c-brand-building-india': {
    description:
      'How to build a direct-to-consumer brand in India: positioning, storytelling, community, and the sales channels that work for Indian shoppers.',
  },
  '/blog/ecommerce-sitemap-robots-seo': {
    description:
      "Set up your online store's sitemap and robots.txt so Google can crawl and index the right pages: what to include, what to block and how to check it.",
  },
  '/blog/woocommerce-vs-makeeshop-india': {
    description:
      'WooCommerce vs Make E Shop for Indian sellers: hosting, setup time, payments, upkeep and the total cost of running each for a small business.',
  },
  '/blog/dukaan-vs-makeeshop-comparison': {
    description:
      'Dukaan vs Make E Shop for Indian sellers: features, pricing, payments, design options, shipping and which platform suits which kind of store.',
  },
  '/blog/shopify-vs-makeeshop-india': {
    description:
      'Shopify vs Make E Shop for Indian sellers: rupee pricing, payment gateways, cash on delivery, GST invoices, apps and the total cost for a small business.',
  },
  '/blog/best-ecommerce-platform-india-2027': {
    description:
      'The best ecommerce website builders for Indian sellers in 2027 compared: Make E Shop, Shopify, Zoho Commerce, WooCommerce, Dukaan, Instamojo and Wix.',
  },
  '/blog/marketplace-vs-own-store-india': {
    description:
      'Amazon and Flipkart or your own online store? Fees, control, customer ownership and long-term profit compared for Indian sellers, and how to do both.',
  },
  '/blog/etsy-vs-own-store-india': {
    description:
      'Etsy or your own online store for handmade products from India? Fees, branding, customer ownership and growth compared, and when to use both.',
  },
  '/blog/zoho-commerce-vs-makeeshop': {
    description:
      'Zoho Commerce vs Make E Shop for Indian sellers: store builder, payment gateways, cash on delivery, GST invoices, inventory, shipping and pricing.',
  },
  '/blog/ecommerce-sxo-checklist-store-experience': {
    description:
      'A search experience (SXO) checklist for online stores: clear navigation, useful product information, fast mobile pages and a checkout shoppers trust.',
  },
  '/features/payments': {
    description:
      'Connect your own payment gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe, PayPal), offer cash on delivery, and handle refunds and disputes.',
  },
  '/features/international': {
    description:
      'Sell to shoppers abroad in their own currency: set your exchange rates and price rounding, and show prices in the currency each shopper picks.',
  },
  '/features/analytics': {
    description:
      'See net sales, orders, average order value and your best-selling products in Make E Shop, so you know what is working in your online store.',
  },
  '/guides/create-your-store': {
    title: 'How to Make an Online Shop: Create Your Store in Minutes',
    description:
      'Create your online store in a few minutes: sign up, confirm your email, choose your store address, currency and industry, and open your admin.',
  },
  '/guides/apply-a-template': {
    description:
      'Preview any template on your own store, apply it in one click, and change colours, fonts, layout and homepage sections. Your products stay as they are.',
  },
  '/glossary/conversion-rate': {
    description:
      'Conversion rate is the share of store visits that end in an order (orders ÷ sessions × 100). How to work it out and simple ways to raise it.',
  },
  '/blog/returns-refunds-policy-ecommerce': {
    title: 'Product Return Policy: How Returns Work, With a Free Sample',
    description:
      'Product return policy explained: return window, refunds, exchanges, COD refunds and India’s e-commerce rules, with a sample return policy to copy.',
  },
  '/blog/meesho-vs-own-online-store': {
    title: 'Meesho vs Your Own Online Store: Costs, Returns and Profit',
  },
  '/blog/sell-electronics-online-india': {
    title: 'How to Sell Electronics Online in India (BIS, Warranty, GST)',
  },
  '/blog/sell-fitness-supplements-online-india': {
    title: 'How to Sell Supplements Online in India: FSSAI Rules and Tips',
  },
  '/blog/sell-tea-coffee-online-india': {
    title: 'How to Sell Tea and Coffee Online in India (FSSAI, Packing)',
  },
  '/blog/sell-toys-kids-products-online-india': {
    title: 'How to Sell Toys Online in India: BIS Rules and Safety Labels',
  },
  '/blog/sell-food-online-india-fssai': {
    title: 'How to Sell Food Online in India: FSSAI License Guide',
  },
  '/blog/festive-season-ecommerce-india': {
    title: 'Festive Season Sales Plan for Online Stores in India (Diwali)',
  },
  '/blog/sell-homemade-products-online-india': {
    title: 'How to Sell Homemade Products Online in India, Step by Step',
  },
  '/blog/sell-shoes-footwear-online-india': {
    title: 'How to Sell Shoes Online in India: Sizes, Photos, Returns',
  },
  '/blog/create-online-store-free-india': {
    title: 'How to Create a Free Online Store in India: Honest Guide',
  },
  '/blog/best-payment-gateway-ecommerce-india': {
    title: 'Best Payment Gateway in India for Ecommerce, Compared',
    description:
      'Razorpay, PayU, Cashfree, PhonePe and Paytm compared for Indian online stores: UPI support, settlement time, fees and what matters for a small business.',
  },
  '/blog/sell-jewelry-online-india': {
    title: 'How to Sell Jewellery Online in India (BIS Hallmark Guide)',
  },
  '/glossary/refund': {
    title: 'Refund Meaning: What Refunded Means and How Long It Takes',
    description:
      'Refund meaning in online shopping: money sent back to your card, UPI or wallet. How long refunds take in India, COD refunds and duplicate charges.',
  },
  '/glossary/upi-autopay': {
    title: 'What Is UPI AutoPay? Meaning, Safety and How to Cancel',
    description:
      'UPI AutoPay meaning: recurring UPI payments approved once with a mandate, where to see AutoPay details, how safe it is and how to cancel a mandate.',
  },
  '/glossary/settlement': {
    title: 'Payment Settlement Meaning: What Payment Settled Means',
    description:
      'Payment settlement meaning: when a payment gateway pays your sales into your bank account, how long it takes in India and why the amount is lower.',
  },
  '/glossary/chargeback': {
    title: 'Chargeback Meaning: Credit Card Chargeback vs Refund',
    description:
      'What a chargeback on a credit card is, how it differs from a refund, and how an online store can avoid and contest chargebacks.',
  },
  '/glossary/d2c': {
    title: 'D2C Full Form and Meaning: Direct to Consumer Explained',
    description:
      'D2C full form is direct to consumer: a brand selling straight to buyers through its own website. D2C vs B2C and how to start a D2C brand online.',
  },
  '/glossary/ssl-https': {
    title: 'SSL Certificate for Website: What It Is, Do You Need One',
    description:
      'What an SSL certificate does for a website, why every online store needs HTTPS, whether SSL is free, and the difference between SSL and TLS.',
  },
  '/glossary/gstin': {
    title: 'GSTIN Meaning: Format, How to Check It, When You Need It',
    description:
      'GSTIN meaning: the 15-character GST number of a registered business in India, how to read and check it, and when online sellers need one.',
  },
  '/glossary/cod-remittance': {
    title: 'COD Remittance Meaning: How Couriers Pay Out COD Cash',
    description:
      'COD remittance meaning: the courier paying you the cash collected on cash on delivery orders, minus its charges, and how long remittance takes.',
  },
  '/glossary/abandoned-checkout': {
    title: 'Abandoned Checkout Meaning and How to Recover Sales',
    description:
      'An abandoned checkout is a checkout a shopper started but left before paying. What it means, why it happens and how stores win those sales back.',
  },
  '/glossary/discount-code': {
    title: 'Coupon Code Meaning: What Is a Discount or Promo Code',
    description:
      'What a coupon code is: a discount, promo or shopping code typed at checkout for money off or free shipping, and how it differs from an automatic discount.',
  },
  '/glossary/cash-on-delivery': {
    title: 'Cash on Delivery (COD) Meaning: Pay on Delivery Explained',
    description:
      'Cash on delivery or pay on delivery meaning: pay in cash or UPI when the parcel arrives. How COD works in India, its costs for sellers and COD returns.',
  },
  '/glossary/gift-card': {
    title: 'Gift Card Meaning: How Gift Cards Work Online',
    description:
      'Gift card meaning in online shopping: prepaid store credit with a code, used at checkout. How gift card balances work across more than one order.',
  },
  '/glossary/upi': {
    title: 'UPI Payment Meaning: What Is UPI, a UPI Account and UPI ID',
    description:
      'UPI payment meaning in simple words: instant bank-to-bank payments by NPCI, what a UPI account and UPI transaction are, and how online stores accept UPI.',
  },
  '/glossary/payment-gateway': {
    title: 'What Is a Payment Gateway? Meaning, How It Works, Fees',
    description:
      'Payment gateway meaning in simple words: the service that takes card, UPI and netbanking payments for a website, how it works, what it costs and examples.',
  },
  '/glossary/tcs-gst': {
    title: 'TCS Under GST: Rate, Meaning and Who Collects It',
    description:
      'TCS under GST explained: the 0.5% rate e-commerce operators collect from sellers, how it is reported in GSTR-8 and claimed, and when it does not apply.',
  },
  '/glossary/gstr-3b': {
    title: 'GSTR-3B Meaning: What Is 3B in GST, With an Example',
    description:
      'GSTR-3B meaning: the GST summary return for sales, tax and input tax credit, with a worked example, due dates and how it differs from GSTR-1.',
  },
  '/glossary/gstr-1': {
    title: 'GSTR-1 Meaning: What Is the GST R1 Return and Due Date',
    description:
      'GSTR-1 meaning in simple words: the GST return of your sales for a month or quarter, what goes in it, its due date and how it links to GSTR-3B.',
  },
  '/glossary/rto': {
    title: 'RTO Meaning in Delivery: RTO Full Form in Courier',
    description:
      'RTO full form in courier is Return to Origin. What RTO means in delivery and ecommerce, why parcels go RTO, who pays for it and how sellers reduce it.',
  },
  '/glossary/marketplace': {
    title: 'What Is an Online Marketplace? Ecommerce Marketplace Meaning',
    description:
      'Online marketplace meaning: a site like Amazon, Flipkart or Meesho where many sellers sell in one place, their fees, and marketplace vs your own store.',
  },
  '/glossary/hsn-code': {
    title: 'HSN Code Meaning: HSN Description and How to Find It',
    description:
      'HSN code meaning for GST: the product classification code, what the HSN description is, how many digits to show on invoices and how to find yours.',
  },
  '/glossary/sku': {
    title: 'What Is SKU of a Product? SKU Meaning With Examples',
    description:
      'SKU meaning: a stock keeping unit is a seller’s own code for one exact item and variant. Examples of good SKUs and how SKU differs from a barcode.',
  },
  '/glossary/inventory': {
    title: 'Inventory Meaning in Online Selling: Stock Explained',
    description:
      'Inventory meaning in ecommerce: the stock you hold and list for sale, what inventory means on Meesho or Amazon, and how small stores manage it.',
  },
};

/** "Draft order" → "Draft Order"; words already in capitals (UPI, PIN) stay as they are. */
const titleCase = (s: string) =>
  s.replace(/\b([a-z])([a-z]*)/g, (word, first: string, rest: string) =>
    ['and', 'or', 'of', 'a', 'to', 'in'].includes(word) ? word : first.toUpperCase() + rest,
  );

/** Glossary search title: the "<term> meaning" people type, kept within about 60 characters. */
function glossaryTitle(term: string): string {
  const name = titleCase(term.replace(/\s*\(.*\)$/, ''));
  const full = `${name} Meaning in Ecommerce: Definition and Example`;
  return full.length <= 60 ? full : `${name} Meaning in Ecommerce`;
}

export function marketingPageInfo(path: string): MarketingPageInfo | undefined {
  const info = basePageInfo(path);
  const override = SEARCH_OVERRIDES[path.replace(/\/+$/, '')];
  return info && override ? { ...info, ...override } : info;
}

function basePageInfo(path: string): MarketingPageInfo | undefined {
  const normalized = path.replace(/\/+$/, '') || '/';
  if (MARKETING_PAGES[normalized]) return MARKETING_PAGES[normalized];
  const blogArticle = /^\/blog\/([^/]+)$/.exec(normalized);
  if (blogArticle) {
    const article = findMarketingArticle(blogArticle[1]!);
    return article
      ? { title: article.title, description: article.description, label: article.title }
      : undefined;
  }
  const tool = /^\/tools\/([^/]+)$/.exec(normalized);
  if (tool) {
    const found = findTool(tool[1]!);
    return found
      ? { title: found.seoTitle, description: found.description, label: found.name }
      : undefined;
  }
  const glossary = /^\/glossary\/([^/]+)$/.exec(normalized);
  if (glossary) {
    const term = findGlossaryTerm(glossary[1]!);
    if (!term) return undefined;
    const description =
      term.definition.length > 158
        ? `${term.definition.slice(0, term.definition.lastIndexOf(' ', 154)).replace(/[,;:]$/, '')}…`
        : term.definition;
    return {
      title: glossaryTitle(term.term),
      description,
      label: term.term,
    };
  }
  const match = /^\/(features|guides|templates|legal)\/([^/]+)$/.exec(normalized);
  if (!match) return undefined;
  const [, group, slug] = match;
  if (!slug) return undefined;
  if (group === 'features') {
    const area = findFeatureArea(slug);
    return (
      area && {
        title: `${area.name} for Your Online Store`,
        description: `${area.summary} Explore ${BRAND.name} features and setup steps.`,
        label: area.name,
      }
    );
  }
  if (group === 'guides') {
    const guide = findGuide(slug);
    const extras = guide && guideExtras(slug);
    return (
      guide && {
        title: extras?.seoTitle ?? guide.title,
        description: extras?.seoDescription ?? guide.summary,
        label: guide.title,
      }
    );
  }
  if (group === 'legal') {
    const doc = findLegalDoc(slug);
    return doc && { title: doc.title, description: doc.summary, label: doc.title };
  }
  const industry = findTemplateIndustry(slug);
  if (industry) {
    return { title: industry.seoTitle, description: industry.description, label: industry.heading };
  }
  const template = findThemeTemplate(slug);
  return (
    template && {
      title: `${template.name}: ${template.industryLabel} Store Template`,
      description: `${template.name} is a ${template.styleLabel.toLowerCase()} ecommerce template for ${template.industryLabel.toLowerCase()} stores. Preview it and customize it with ${BRAND.name}.`,
      label: template.name,
    }
  );
}

export const INDIA_FAQS = [
  {
    q: 'What is Make E Shop?',
    a: 'Make E Shop is a hosted ecommerce website builder for Indian businesses. You can create a branded online store, add products, connect a supported payment gateway, offer cash on delivery and manage inventory and orders from one admin. MakeeShop and makeeshop.in refer to the same platform.',
  },
  {
    q: 'How can I build an online shop in India without coding?',
    a: 'Use a hosted, no-code ecommerce website builder such as Make E Shop. Sign up and start the {{trial}}-day free trial, pick one of the free store templates, add products with photos, prices and variants, connect your own payment gateway (Razorpay, PayU, Cashfree, PhonePe or Paytm) for UPI and cards, turn on cash on delivery, set shipping zones and GST details, then place a test order on your phone and launch on a makeeshop.in address or your own domain. Plans are {{std.price}} or {{pro.price}} a month plus 18% GST.',
  },
  {
    q: 'Is Make E Shop a Shopify alternative for India?',
    a: 'Yes. Make E Shop is an option for Indian merchants comparing hosted store builders. Compare the plan price, payment fees, templates, GST workflow and integrations you actually need. You can move product data using a Shopify-style CSV; store design, customer accounts and order history are not automatically migrated.',
  },
  {
    q: 'Can I accept UPI and cash on delivery?',
    a: 'Yes. Connect a supported Indian payment gateway such as Razorpay, PayU, Cashfree, PhonePe or Paytm for payment methods available on your gateway account. You can also enable cash on delivery. Gateway approval, supported methods and processing charges depend on the provider.',
  },
  {
    q: 'Does Make E Shop include GST invoicing tools?',
    a: 'Make E Shop has tools for GST tax invoices, credit notes and GSTR-1 and GSTR-3B preparation using your store records. Configure your business and product tax details, then review the output with your accountant. Return preparation does not mean automatic filing.',
  },
  {
    q: 'How much does an online store cost?',
    a: 'Your total includes the store subscription, any paid template or domain you choose, payment gateway charges and shipping costs. Make E Shop shows current plan prices and trial terms on its pricing page. Platform fees for built-in payments depend on the plan; your own gateway and cash on delivery do not carry a platform transaction fee.',
  },
];

// Plan numbers ({{trial}}, {{std.price}}, …) follow the live plans; see plan-facts.ts.
livePlanText(INDIA_FAQS, MARKETING_PAGES);
