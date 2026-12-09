import type { Flow } from './flow-diagram';
import { livePlanText } from './plan-facts';

/**
 * Process diagrams for journal articles, drawn by FlowDiagram after the named section's text.
 * Kept apart from the article copy so the long article files stay plain text. Every step must
 * agree with the article it sits in.
 */
export const ARTICLE_DIAGRAMS: Record<string, { section: string; flow: Flow }> = {
  'start-online-store-india': {
    section: 'define-first-collection',
    flow: {
      title: 'Launching an online store in India',
      steps: [
        { label: 'Pick a first collection', detail: 'Products you can fulfil reliably' },
        { label: 'Build the storefront', detail: 'Template, photos, clear product pages' },
        { label: 'Payments and delivery', detail: 'Gateway, COD, shipping rates' },
        { label: 'Rehearse on a phone', detail: 'Place and refund a test order' },
        { label: 'Improve in week one', detail: 'Fix what real orders reveal' },
      ],
    },
  },
  'what-is-make-e-shop': {
    section: 'how-it-works',
    flow: {
      title: 'How a Make E Shop store comes together',
      steps: [
        { label: 'Sign up', detail: '{{trial}}-day free trial' },
        { label: 'Name your store', detail: 'Address on makeeshop.in' },
        { label: 'Add products', detail: 'Variants, photos, stock' },
        { label: 'Connect payments', detail: 'Your gateway or COD' },
        { label: 'Take orders', detail: 'Fulfil, invoice, refund' },
      ],
    },
  },
  'create-ecommerce-website-without-coding': {
    section: 'what-no-code-means',
    flow: {
      title: 'Seven steps to a store without code',
      steps: [
        { label: 'Prepare', detail: 'Products, prices, photos' },
        { label: 'Create store', detail: 'Account and address' },
        { label: 'Add products', detail: 'And collections' },
        { label: 'Template', detail: 'Pick and adjust design' },
        { label: 'Payments', detail: 'Gateway and COD' },
        { label: 'Shipping and tax', detail: 'Rates and policies' },
        { label: 'Test and launch', detail: 'On your phone first' },
      ],
    },
  },
  'accept-upi-payments-website': {
    section: 'connect-gateway',
    flow: {
      title: 'How a UPI payment reaches your account',
      steps: [
        { label: 'Shopper checks out', detail: 'On your store' },
        { label: 'Gateway page', detail: 'UPI app, QR or ID' },
        { label: 'Payment confirmed', detail: 'Order marked paid' },
        { label: 'Settlement', detail: 'Gateway pays your bank' },
        { label: 'Reconcile', detail: 'Match orders to payouts' },
      ],
      caption: 'Settlement timing and fees depend on your payment gateway account.',
    },
  },
  'razorpay-setup-online-store': {
    section: 'connect-keys',
    flow: {
      title: 'Connecting Razorpay to your store',
      steps: [
        { label: 'Razorpay account', detail: 'Activated, KYC done' },
        { label: 'Copy API keys', detail: 'Start with test keys' },
        { label: 'Verify and connect', detail: 'Settings → Payments' },
        { label: 'Add the webhook', detail: 'Copy webhook URL' },
        { label: 'Go live', detail: 'Live keys, Use for checkout' },
      ],
    },
  },
  'cod-orders-rto-checklist': {
    section: 'before-dispatch',
    flow: {
      title: 'A COD order before and after dispatch',
      steps: [
        { label: 'COD order placed' },
        { label: 'Confirm with shopper', detail: 'Address, phone, intent' },
        { label: 'Dispatch', detail: 'Only confirmed orders' },
        { label: 'Delivery follow-up', detail: 'Before the courier attempt' },
        { label: 'Delivered or RTO', detail: 'Record the outcome' },
      ],
    },
  },
  'order-fulfillment-process-ecommerce': {
    section: 'order-receipt',
    flow: {
      title: 'The order fulfilment process',
      steps: [
        { label: 'Order received', detail: 'Verify payment and address' },
        { label: 'Pick and pack', detail: 'Packing slip' },
        { label: 'Label and dispatch', detail: 'Hand over to courier' },
        { label: 'Tracking sent', detail: 'Customer emailed' },
        { label: 'Delivered', detail: 'Returns if needed' },
      ],
    },
  },
  'returns-refunds-policy-ecommerce': {
    section: 'processing-returns',
    flow: {
      title: 'Handling a return',
      steps: [
        { label: 'Return requested', detail: 'From the customer account' },
        { label: 'Approve or decline', detail: 'With a reason' },
        { label: 'Item comes back', detail: 'Inspect it' },
        { label: 'Refund', detail: 'Restock if resellable' },
      ],
    },
  },
  'gst-invoicing-ecommerce-guide': {
    section: 'mandatory-fields',
    flow: {
      title: 'From paid order to GST filing',
      steps: [
        { label: 'Order paid', detail: 'Invoice numbered' },
        { label: 'Tax split', detail: 'CGST+SGST or IGST' },
        { label: 'Returns', detail: 'Credit notes' },
        { label: 'Monthly summary', detail: 'GSTR-1 and 3B preparation' },
        { label: 'Review and file', detail: 'With your accountant' },
      ],
      caption: 'Preparation is not automatic filing; review figures with your accountant.',
    },
  },
  'custom-domain-setup-ecommerce': {
    section: 'dns-setup',
    flow: {
      title: 'Pointing a domain at your store',
      steps: [
        { label: 'Add domain in admin' },
        { label: 'TXT record', detail: 'Proves you own it' },
        { label: 'CNAME record', detail: 'Points it at the store' },
        { label: 'Verify', detail: 'After DNS spreads' },
        { label: 'HTTPS and primary', detail: 'Links use your domain' },
      ],
    },
  },
  'migrate-woocommerce-to-makeeshop': {
    section: 'preparation',
    flow: {
      title: 'Moving a store without losing search traffic',
      steps: [
        { label: 'Export and audit', detail: 'Products, URLs, content' },
        { label: 'Import products', detail: 'CSV, then check' },
        { label: 'Map old URLs', detail: 'Plan redirects' },
        { label: 'Test checkout', detail: 'Before switching DNS' },
        { label: 'Go live and watch', detail: 'Search Console, 404s' },
      ],
    },
  },
  'whatsapp-catalog-vs-online-store': {
    section: 'use-both-together',
    flow: {
      title: 'Using WhatsApp and a store together',
      steps: [
        { label: 'Chat on WhatsApp', detail: 'Questions and trust' },
        { label: 'Share product link', detail: 'From your store' },
        { label: 'Shopper checks out', detail: 'Pays online or COD' },
        { label: 'Order in admin', detail: 'Stock and invoice update' },
        { label: 'Updates on WhatsApp', detail: 'Tracking and support' },
      ],
    },
  },
  'answer-engine-optimization-ecommerce': {
    section: 'answer-first',
    flow: {
      title: 'Making a page easy for answer engines to use',
      steps: [
        { label: 'Real question', detail: 'What buyers actually ask' },
        { label: 'Direct answer', detail: 'First two sentences' },
        { label: 'Evidence', detail: 'Specific, consistent facts' },
        { label: 'Crawlable', detail: 'Plain HTML, schema' },
        { label: 'Review', detail: 'Update when facts change' },
      ],
      caption:
        'No markup guarantees a citation; these steps make a page clearer to people and machines.',
    },
  },
};

// Plan numbers ({{trial}}, {{std.price}}, …) follow the live plans; see plan-facts.ts.
livePlanText(ARTICLE_DIAGRAMS);
