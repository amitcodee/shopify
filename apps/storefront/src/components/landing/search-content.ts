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

export function marketingPageInfo(path: string): MarketingPageInfo | undefined {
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
      title: `${term.term.replace(/\s*\(.*\)$/, '')} Meaning: What It Is and How It Works for Sellers`,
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
    a: 'Use a hosted, no-code ecommerce website builder such as Make E Shop. Sign up and start the {{trial}}-day free trial, pick one of the free store templates, add products with photos, prices and variants, connect your own payment gateway (Razorpay, PayU, Cashfree, PhonePe or Paytm) for UPI and cards, turn on cash on delivery, set shipping zones and GST details, then place a test order on your phone and launch on a makeeshop.in address or your own domain. Plans are {{std.price}} or {{pro.price}} a month including taxes.',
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
