/**
 * The ecommerce glossary (/glossary): short, answer-first definitions of the words Indian
 * merchants meet when they sell online. Each entry opens with a one- or two-sentence definition
 * that stands on its own (what search snippets and answer engines quote), then explains it.
 *
 * Rules for this file: general definitions only; tax and legal entries say they are general
 * information; "In Make E Shop" lines describe only what the product actually does.
 */
export type GlossaryCategory =
  | 'Payments'
  | 'Shipping and orders'
  | 'Tax and GST'
  | 'Store and catalog'
  | 'Growth and search'
  | 'Technical';

export interface GlossaryTerm {
  slug: string;
  term: string;
  /** Other names people search for. */
  aka?: string[];
  category: GlossaryCategory;
  /** Answer-first definition, one or two sentences, readable on its own. */
  definition: string;
  /** Plain-text explanation paragraphs. */
  body: string[];
  /** How the term shows up in the product, only where that is certain. */
  inProduct?: string;
  related: string[];
  /** Deeper reading: guides, articles or feature pages on this site. */
  links: { label: string; href: string }[];
}

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'Payments',
  'Shipping and orders',
  'Tax and GST',
  'Store and catalog',
  'Growth and search',
  'Technical',
];

const TAX_NOTE =
  'This is general information, not tax advice. GST rules change; confirm how they apply to your business with a chartered accountant.';

export const GLOSSARY: GlossaryTerm[] = [
  // Payments
  {
    slug: 'payment-gateway',
    term: 'Payment gateway',
    category: 'Payments',
    definition:
      'A payment gateway is the service that takes a shopper’s online payment (card, UPI, netbanking or wallet), checks it with the bank or payment network, and settles the money into the seller’s bank account.',
    body: [
      'When a shopper pays on your store, they are sent to the gateway’s secure payment page or widget. The gateway confirms whether the payment succeeded and tells your store, which then marks the order as paid. Card numbers and UPI details stay with the gateway, not with your store.',
      'In India, common gateways include Razorpay, PayU, Cashfree, PhonePe and Paytm. Each needs its own account and KYC, charges its own processing fee and decides which payment methods your account can accept.',
    ],
    inProduct:
      'Make E Shop connects to Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe and PayPal with your own API keys, under Settings → Payments. Your own gateway carries no platform transaction fee.',
    related: ['upi', 'settlement', 'chargeback', 'cash-on-delivery'],
    links: [
      { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
      {
        label: 'Best payment gateways for ecommerce in India',
        href: '/blog/best-payment-gateway-ecommerce-india',
      },
      { label: 'Razorpay setup for an online store', href: '/blog/razorpay-setup-online-store' },
    ],
  },
  {
    slug: 'upi',
    term: 'UPI (Unified Payments Interface)',
    aka: ['UPI payment'],
    category: 'Payments',
    definition:
      'UPI is India’s real-time bank-to-bank payment system, run by NPCI, that lets a buyer pay from a UPI app (such as a bank app, Google Pay, PhonePe or Paytm) using a UPI ID or QR code.',
    body: [
      'On an online store, UPI is usually offered through a payment gateway: the shopper picks UPI at checkout, approves the payment in their UPI app, and the gateway confirms it to the store. The money then reaches the seller through the gateway’s settlement.',
      'Taking UPI through a gateway, rather than asking shoppers to send money to a personal UPI ID, means every payment is matched to an order automatically and refunds go back through the same route.',
    ],
    related: ['payment-gateway', 'upi-autopay', 'settlement'],
    links: [
      { label: 'Accept UPI payments on your website', href: '/blog/accept-upi-payments-website' },
      { label: 'Payments features', href: '/features/payments' },
    ],
  },
  {
    slug: 'upi-autopay',
    term: 'UPI AutoPay',
    aka: ['UPI mandate', 'recurring UPI'],
    category: 'Payments',
    definition:
      'UPI AutoPay is a UPI feature for recurring payments: the payer approves a mandate once in their UPI app, and later charges under that mandate are collected automatically within the limits they approved.',
    body: [
      'It is used for subscriptions, memberships and other repeat bills. The payer can see, pause or cancel the mandate from their UPI app, and is notified before charges as the rules require.',
      'For an online seller, recurring billing needs a gateway account that supports mandates, clear terms about how much and how often you will charge, and an easy way for customers to cancel.',
    ],
    related: ['upi', 'payment-gateway'],
    links: [
      { label: 'UPI AutoPay for subscriptions', href: '/blog/upi-autopay-subscription-ecommerce' },
    ],
  },
  {
    slug: 'cash-on-delivery',
    term: 'Cash on delivery (COD)',
    aka: ['COD', 'pay on delivery'],
    category: 'Payments',
    definition:
      'Cash on delivery (COD) is a payment option where the shopper pays the courier in cash (or sometimes by UPI) when the parcel arrives, instead of paying online at checkout.',
    body: [
      'COD lowers the barrier for first-time buyers who do not yet trust a new store, which is why it remains common in India. The cost is risk: some COD orders are refused at the door, and the seller pays shipping both ways on those returns.',
      'Sellers usually manage that risk by confirming COD orders before dispatch, limiting COD by order value or area, and nudging repeat customers towards prepaid payment.',
    ],
    inProduct:
      'Make E Shop can offer cash on delivery from Settings → Payments, with an optional email confirmation step that cancels unconfirmed COD orders after 12 hours. Under Settings → Shipping you can turn COD off for chosen PIN codes.',
    related: ['rto', 'ndr', 'cod-remittance', 'pin-code-serviceability'],
    links: [
      { label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
      { label: 'RTO cost calculator', href: '/tools/rto-cost-calculator' },
      { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
    ],
  },
  {
    slug: 'cod-remittance',
    term: 'COD remittance',
    category: 'Payments',
    definition:
      'COD remittance is the transfer of cash-on-delivery money from the courier or shipping aggregator to the seller, after the courier has collected it from shoppers.',
    body: [
      'Couriers collect COD cash at the door, then pay it to the seller on a schedule set in their contract, usually after deducting their charges. Until that transfer arrives, the money is not in your account even though the order is delivered.',
      'Reconcile each remittance against the delivered COD orders it covers, so missing or short payments are spotted early.',
    ],
    related: ['cash-on-delivery', 'settlement'],
    links: [
      {
        label: 'Payment reconciliation for an online store',
        href: '/blog/payment-reconciliation-online-store',
      },
    ],
  },
  {
    slug: 'settlement',
    term: 'Settlement',
    aka: ['payout'],
    category: 'Payments',
    definition:
      'Settlement is when a payment gateway transfers the money it collected for your orders into your bank account, minus its fees and any refunds or chargebacks.',
    body: [
      'A shopper’s payment is confirmed in seconds, but the money reaches the seller later, in batches, on the gateway’s settlement cycle. Each settlement report lists which payments it includes and what was deducted.',
      'Matching settlements to orders (reconciliation) is how you catch missing payments, unexpected fees and refunds that were paid out twice.',
    ],
    related: ['payment-gateway', 'chargeback', 'cod-remittance'],
    links: [
      {
        label: 'Payment reconciliation for an online store',
        href: '/blog/payment-reconciliation-online-store',
      },
    ],
  },
  {
    slug: 'chargeback',
    term: 'Chargeback',
    aka: ['payment dispute'],
    category: 'Payments',
    definition:
      'A chargeback is when a card holder disputes a payment with their bank and the bank reverses it, taking the money back from the seller unless the seller proves the order was genuine and delivered.',
    body: [
      'Common reasons are “I did not make this payment”, “I never received it” or “it was not as described”. The gateway tells you about the dispute and gives you a deadline to send evidence: the invoice, delivery proof with tracking, and any messages with the customer.',
      'Clear product pages, honest delivery times, tracking on every order and a fair refund policy prevent most disputes before they start.',
    ],
    related: ['payment-gateway', 'settlement', 'refund'],
    links: [
      { label: 'Returns and refunds policy', href: '/blog/returns-refunds-policy-ecommerce' },
    ],
  },
  {
    slug: 'refund',
    term: 'Refund',
    category: 'Payments',
    definition:
      'A refund returns some or all of a customer’s payment, normally to the same payment method they used, after a cancellation, return or problem with the order.',
    body: [
      'Online payments are refunded through the gateway, which sends the money back to the card, UPI account or wallet; the bank side can take several working days. COD orders have no online payment to reverse, so they are refunded by bank transfer or store credit.',
      'Your refund policy should say who pays return shipping, how long refunds take, and which items cannot be returned.',
    ],
    inProduct:
      'In Make E Shop you refund from the order page; returns can be approved or declined with a reason and items restocked.',
    related: ['chargeback', 'credit-note', 'fulfilment'],
    links: [
      { label: 'Fulfil, refund and handle returns (guide)', href: '/guides/fulfil-and-refund' },
      { label: 'Returns and refunds policy', href: '/blog/returns-refunds-policy-ecommerce' },
    ],
  },

  // Shipping and orders
  {
    slug: 'rto',
    term: 'RTO (Return to Origin)',
    aka: ['return to origin'],
    category: 'Shipping and orders',
    definition:
      'RTO (Return to Origin) is when a courier cannot deliver a parcel, for example because the buyer refused it or could not be reached, and sends it back to the seller.',
    body: [
      'RTO is most common on cash-on-delivery orders. The seller usually pays forward and return shipping, the product is out of stock while it travels, and packaging may need replacing, so a high RTO rate quietly eats margin.',
      'Confirming COD orders before dispatch, checking addresses and phone numbers, and following up quickly on failed delivery attempts are the usual ways to bring RTO down.',
    ],
    inProduct:
      'In Make E Shop you mark a shipment “Returned to origin (RTO)” on the order, filter the order list by it, and cancel the order to put its stock back.',
    related: ['cash-on-delivery', 'ndr', 'fulfilment', 'pin-code-serviceability'],
    links: [
      { label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
      { label: 'RTO cost calculator', href: '/tools/rto-cost-calculator' },
    ],
  },
  {
    slug: 'ndr',
    term: 'NDR (Non-Delivery Report)',
    category: 'Shipping and orders',
    definition:
      'An NDR (Non-Delivery Report) is the courier’s notice that a delivery attempt failed, with a reason such as customer unavailable, address incomplete or order refused.',
    body: [
      'Most couriers and shipping aggregators give the seller a short window to act on an NDR: contact the buyer, correct the address or request another attempt. Orders with no action often turn into RTO.',
      'Checking NDRs daily and calling or messaging the buyer the same day is one of the cheapest ways to save deliveries.',
    ],
    related: ['rto', 'cash-on-delivery'],
    links: [
      {
        label: 'Delivery partners for ecommerce in India',
        href: '/blog/delivery-partners-ecommerce-india',
      },
    ],
  },
  {
    slug: 'pin-code-serviceability',
    term: 'PIN code serviceability',
    aka: ['pincode serviceability', 'pincode check', 'delivery check'],
    category: 'Shipping and orders',
    definition:
      'PIN code serviceability is whether a seller (or its courier) can deliver to a given Indian PIN code, and on what terms, such as prepaid only or within how many days.',
    body: [
      'Couriers publish the PIN codes they serve, and coverage thins out beyond large cities. Sellers of perishable, fragile or heavy goods often limit themselves to an area they can serve well.',
      'Showing a PIN code check on the product page tells shoppers before they order whether delivery and cash on delivery are possible, which avoids cancelled orders and RTO from addresses the seller cannot reach.',
    ],
    inProduct:
      'In Make E Shop, Settings → Shipping → Delivery & PIN codes lists the PIN codes you deliver to (or exclude), PIN codes without cash on delivery and a delivery time. Product pages show a “Check delivery” box and checkout refuses addresses outside the list. Couriers are not checked automatically.',
    related: ['cash-on-delivery', 'rto', 'fulfilment'],
    links: [
      { label: 'Set up shipping and taxes (guide)', href: '/guides/shipping-and-taxes' },
      {
        label: 'Delivery partners for ecommerce in India',
        href: '/blog/delivery-partners-ecommerce-india',
      },
    ],
  },
  {
    slug: 'fulfilment',
    term: 'Order fulfilment',
    aka: ['fulfillment'],
    category: 'Shipping and orders',
    definition:
      'Order fulfilment is everything between a paid order and the customer receiving it: picking the items, packing them, labelling and handing the parcel to a courier, and sharing tracking.',
    body: [
      'A dependable fulfilment routine matters more than speed alone: the right item, safely packed, with tracking sent the same day. Returns and exchanges are the reverse half of the same process.',
      'Small stores usually pack in-house; larger ones may use a warehouse or third-party fulfilment partner.',
    ],
    inProduct:
      'In Make E Shop you print packing slips (one order or many at once), mark orders fulfilled with the courier and tracking number, and later mark them out for delivery or delivered; the customer is emailed at each step.',
    related: ['rto', 'draft-order', 'refund'],
    links: [
      { label: 'Fulfil, refund and handle returns (guide)', href: '/guides/fulfil-and-refund' },
      { label: 'The order fulfilment process', href: '/blog/order-fulfillment-process-ecommerce' },
    ],
  },
  {
    slug: 'draft-order',
    term: 'Draft order',
    category: 'Shipping and orders',
    definition:
      'A draft order is an order the seller creates on the customer’s behalf, for example for a phone or WhatsApp sale, and then sends the customer an invoice or payment link to complete.',
    body: [
      'Draft orders keep offline and chat sales in the same system as website orders, so stock, invoices and reports stay correct.',
    ],
    inProduct: 'In Make E Shop: Draft orders → Create order, then Send invoice.',
    related: ['fulfilment', 'tax-invoice'],
    links: [
      { label: 'Fulfil, refund and handle returns (guide)', href: '/guides/fulfil-and-refund' },
    ],
  },
  {
    slug: 'abandoned-checkout',
    term: 'Abandoned checkout',
    aka: ['abandoned cart'],
    category: 'Shipping and orders',
    definition:
      'An abandoned checkout is a checkout a shopper started, usually after entering an email or phone number, but left before paying.',
    body: [
      'Shoppers leave for many reasons: unexpected shipping costs, a payment that failed, a slow page or simply comparing prices. Each abandoned checkout is a lead who has already shown intent.',
      'Fixing the cause (clear shipping costs early, more payment options, a faster checkout) usually recovers more sales than reminder messages alone.',
    ],
    inProduct: 'Make E Shop lists abandoned checkouts in the admin so you can follow up.',
    related: ['conversion-rate', 'average-order-value'],
    links: [
      { label: 'Abandoned cart recovery guide', href: '/blog/abandoned-cart-recovery-guide' },
    ],
  },

  // Tax and GST
  {
    slug: 'gstin',
    term: 'GSTIN',
    aka: ['GST number', 'GST identification number'],
    category: 'Tax and GST',
    definition:
      'A GSTIN is the 15-character GST Identification Number given to a business registered under GST in India; it starts with the two-digit state code and contains the business’s PAN.',
    body: [
      'A registered business shows its GSTIN on tax invoices and uses it to file GST returns. Buyers who are registered can claim input tax credit only when the seller’s invoice carries a valid GSTIN.',
      'Whether you must register depends on things like your turnover, what you sell and whether you sell to other states. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop prints your GSTIN on tax invoices once you add it to your business details; without one, documents are issued as receipts.',
    related: ['tax-invoice', 'hsn-code', 'gstr-1', 'tcs-gst'],
    links: [
      {
        label: 'GST registration for online selling',
        href: '/blog/gst-registration-online-selling-india',
      },
      { label: 'Can you sell online without GST?', href: '/blog/sell-online-without-gst-india' },
    ],
  },
  {
    slug: 'hsn-code',
    term: 'HSN code',
    aka: ['HSN', 'SAC code'],
    category: 'Tax and GST',
    definition:
      'An HSN (Harmonised System of Nomenclature) code is the number that classifies a product for GST; it decides the tax rate and is shown on tax invoices. Services use a similar SAC code.',
    body: [
      'Each product in your catalog maps to an HSN code, and the GST rate follows from it. Using the wrong code can mean charging the wrong tax, so check the classification for anything unusual.',
      'How many HSN digits you must print depends on your turnover band. ' + TAX_NOTE,
      'Marketplaces such as Amazon and Flipkart also ask for the HSN code when you list a product, because they generate GST invoices for your sales. Use the same code there as on your own website so the tax on your returns matches.',
    ],
    related: ['gstin', 'tax-invoice', 'marketplace'],
    links: [
      { label: 'GST invoicing guide for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
    ],
  },
  {
    slug: 'tax-invoice',
    term: 'Tax invoice',
    aka: ['GST invoice'],
    category: 'Tax and GST',
    definition:
      'A tax invoice is the bill a GST-registered seller issues for a sale, showing the seller’s GSTIN, a unique invoice number, the items with HSN codes, taxable value and the GST charged.',
    body: [
      'Within one state, GST is split into CGST and SGST; for a buyer in another state it is charged as IGST. The place of supply on the invoice decides which applies.',
      'A seller without GST registration cannot charge GST and issues a plain bill or receipt instead. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop numbers invoices automatically, splits CGST/SGST or IGST, and gives each order a PDF invoice.',
    related: ['gstin', 'hsn-code', 'credit-note', 'gstr-1'],
    links: [
      { label: 'GST invoicing features', href: '/features/gst-invoicing' },
      { label: 'GST invoicing guide for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
    ],
  },
  {
    slug: 'credit-note',
    term: 'Credit note',
    category: 'Tax and GST',
    definition:
      'A credit note is the document a GST-registered seller issues to reduce or cancel an earlier tax invoice, for example after a return, refund or price correction.',
    body: [
      'Instead of editing or deleting an invoice, you issue a credit note that refers to it. The credit note reduces the tax you owe for the period and appears in your GST returns. ' +
        TAX_NOTE,
    ],
    inProduct: 'Make E Shop creates credit notes for refunds on invoiced orders.',
    related: ['tax-invoice', 'refund', 'gstr-1'],
    links: [
      { label: 'GST invoicing guide for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
    ],
  },
  {
    slug: 'gstr-1',
    term: 'GSTR-1',
    category: 'Tax and GST',
    definition:
      'GSTR-1 is the GST return in which a registered business reports its outward supplies (sales), invoice-wise for business buyers and in summary for consumers, for each month or quarter.',
    body: [
      'Sales, credit notes and the tax on them are reported in GSTR-1, and the figures flow to your buyers’ input tax credit. The tax itself is paid through GSTR-3B. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop prepares GSTR-1 figures from your store’s invoices and credit notes for you or your accountant to review; it does not file returns.',
    related: ['gstr-3b', 'tax-invoice', 'credit-note'],
    links: [{ label: 'Ecommerce tax filing in India', href: '/blog/ecommerce-tax-filing-india' }],
  },
  {
    slug: 'gstr-3b',
    term: 'GSTR-3B',
    aka: ['GST 3B', 'form 3B', '3B return'],
    category: 'Tax and GST',
    definition:
      'GSTR-3B is the summary GST return in which a registered business declares its total sales, tax payable and input tax credit for the period, and pays the net GST due.',
    body: [
      'GSTR-3B and GSTR-1 should agree; mismatches between them are a common cause of notices. ' +
        TAX_NOTE,
    ],
    inProduct:
      'Make E Shop prepares GSTR-3B summary figures from store records for review before filing; filing stays with you or your accountant.',
    related: ['gstr-1', 'tcs-gst'],
    links: [{ label: 'Ecommerce tax filing in India', href: '/blog/ecommerce-tax-filing-india' }],
  },
  {
    slug: 'tcs-gst',
    term: 'TCS under GST',
    aka: ['tax collected at source', 'GSTR-8'],
    category: 'Tax and GST',
    definition:
      'TCS (tax collected at source) under GST is a small percentage that an e-commerce operator, such as a marketplace that collects payment for sellers, must withhold from sellers’ sales and deposit with the government.',
    body: [
      'Marketplaces report it in GSTR-8, and sellers can claim it against their own GST liability. It applies when the operator collects the payment for the seller.',
      'A seller who runs their own website and collects payment through their own gateway is not selling through an e-commerce operator in that sense. ' +
        TAX_NOTE,
    ],
    related: ['gstin', 'gstr-3b', 'marketplace'],
    links: [
      { label: 'Marketplace vs your own store', href: '/blog/marketplace-vs-own-store-india' },
    ],
  },

  // Store and catalog
  {
    slug: 'sku',
    term: 'SKU (Stock Keeping Unit)',
    category: 'Store and catalog',
    definition:
      'A SKU is the seller’s own code for one exact sellable item, such as one size and colour of a shirt, used to track stock, pick orders and read sales reports.',
    body: [
      'Each variant gets its own SKU, so “Blue / M” and “Blue / L” are counted separately. Short, readable SKUs (for example KURTA-BLU-M) make packing and stock counts faster than long random codes.',
    ],
    related: ['variant', 'inventory', 'purchase-order'],
    links: [
      { label: 'Add products and collections (guide)', href: '/guides/add-products' },
      {
        label: 'Inventory management for a small online store',
        href: '/blog/inventory-management-small-online-store',
      },
    ],
  },
  {
    slug: 'variant',
    term: 'Product variant',
    category: 'Store and catalog',
    definition:
      'A product variant is one combination of a product’s options, such as size M in blue, with its own price, stock and SKU, shown under a single product page.',
    body: [
      'Options are the choices (size, colour, material); variants are the combinations. Keeping them on one product page gives shoppers one place to choose and keeps reviews and search ranking together.',
    ],
    related: ['sku', 'collection', 'inventory'],
    links: [{ label: 'Add products and collections (guide)', href: '/guides/add-products' }],
  },
  {
    slug: 'collection',
    term: 'Collection',
    aka: ['product category'],
    category: 'Store and catalog',
    definition:
      'A collection is a group of products shown together on its own page, such as “Silk sarees” or “Gifts under ₹999”, used for navigation and for search pages that rank for category searches.',
    body: [
      'Good collections match how shoppers search and browse. A collection page with a short, useful introduction often ranks better than individual product pages for broad searches.',
    ],
    related: ['variant', 'sku'],
    links: [
      { label: 'Add products and collections (guide)', href: '/guides/add-products' },
      {
        label: 'Collection page optimisation',
        href: '/blog/collection-page-optimization-ecommerce',
      },
    ],
  },
  {
    slug: 'inventory',
    term: 'Inventory management',
    aka: ['stock management'],
    category: 'Store and catalog',
    definition:
      'Inventory management is keeping an accurate count of how much of each item you have, where it is, and when to reorder, so you do not oversell or tie up cash in slow stock.',
    body: [
      'Online, stock should go down when an order is placed and back up when an order is cancelled or a return is restocked. Regular physical counts catch the differences that creep in.',
    ],
    inProduct:
      'Make E Shop tracks stock per variant and location, with purchase orders and suppliers for restocking.',
    related: ['sku', 'purchase-order', 'variant'],
    links: [
      { label: 'Inventory features', href: '/features/inventory' },
      {
        label: 'Inventory management for a small online store',
        href: '/blog/inventory-management-small-online-store',
      },
    ],
  },
  {
    slug: 'purchase-order',
    term: 'Purchase order (PO)',
    category: 'Store and catalog',
    definition:
      'A purchase order is the document a seller sends a supplier to order stock, listing items, quantities and agreed prices; when the goods arrive, they are received against it into inventory.',
    body: [
      'Receiving stock against a PO shows what was ordered versus what actually arrived, which makes short deliveries and price differences visible.',
    ],
    related: ['inventory', 'sku'],
    links: [
      {
        label: 'Purchase orders and stock management',
        href: '/blog/purchase-orders-stock-management',
      },
    ],
  },
  {
    slug: 'custom-domain',
    term: 'Custom domain',
    category: 'Store and catalog',
    definition:
      'A custom domain is your own web address, such as yourbrand.in, used for your online store instead of the platform’s default address.',
    body: [
      'You buy the domain from a registrar, then add DNS records that prove you own it and point it at your store. A custom domain makes the store easier to remember and builds trust, and your search ranking stays with a name you control.',
    ],
    inProduct:
      'Every Make E Shop store has an address on makeeshop.in; you can add your own domain under Settings → Domains with a TXT and a CNAME record, and HTTPS is set up for you.',
    related: ['dns-records', 'ssl-https'],
    links: [
      { label: 'Connect your own domain (guide)', href: '/guides/connect-a-domain' },
      {
        label: 'Domain vs hosting for an online store',
        href: '/blog/domain-vs-hosting-online-store',
      },
    ],
  },
  {
    slug: 'gift-card',
    term: 'Gift card',
    category: 'Store and catalog',
    definition:
      'A gift card is a code with a stored value that the holder can spend at a store, sold to customers as a present or issued by the seller as store credit.',
    body: [
      'Gift cards bring in cash before the goods are delivered and often bring new customers. Keep a clear record of balances, and state any expiry and terms where they are sold.',
    ],
    related: ['discount-code', 'refund'],
    links: [
      { label: 'Run a discount and issue gift cards (guide)', href: '/guides/run-a-discount' },
    ],
  },
  {
    slug: 'discount-code',
    term: 'Discount code',
    aka: ['coupon code', 'promo code'],
    category: 'Store and catalog',
    definition:
      'A discount code is a word or code a shopper enters at checkout to get a price reduction, such as a percentage off, a fixed amount off or free shipping.',
    body: [
      'Limits (minimum order value, one use per customer, end date) stop codes from being shared and overused. Track each code’s orders to see whether it brings new buyers or only discounts sales you would have made anyway.',
    ],
    related: ['gift-card', 'average-order-value', 'conversion-rate'],
    links: [
      { label: 'Run a discount and issue gift cards (guide)', href: '/guides/run-a-discount' },
    ],
  },

  // Growth and search
  {
    slug: 'd2c',
    term: 'D2C (direct to consumer)',
    aka: ['DTC'],
    category: 'Growth and search',
    definition:
      'D2C (direct to consumer) is a business model where a brand sells to customers directly, usually through its own website, instead of only through distributors, retailers or marketplaces.',
    body: [
      'Selling direct gives the brand its own customer relationship, pricing control and data, at the cost of having to bring in its own traffic. Many Indian brands combine D2C with marketplaces.',
    ],
    related: ['marketplace', 'conversion-rate'],
    links: [
      { label: 'D2C brand building in India', href: '/blog/d2c-brand-building-india' },
      { label: 'Marketplace vs your own store', href: '/blog/marketplace-vs-own-store-india' },
    ],
  },
  {
    slug: 'marketplace',
    term: 'Online marketplace',
    category: 'Growth and search',
    definition:
      'An online marketplace is a platform such as Amazon, Flipkart or Meesho where many sellers list products and the marketplace controls the storefront, the customer relationship and much of the pricing.',
    body: [
      'Marketplaces bring ready traffic, but charge commissions and fees, and the customer belongs to the marketplace. An own store is the opposite trade: you keep the relationship and the margin, and you bring the traffic.',
    ],
    related: ['d2c', 'tcs-gst'],
    links: [
      { label: 'Marketplace vs your own store', href: '/blog/marketplace-vs-own-store-india' },
      {
        label: 'Amazon seller vs your own website',
        href: '/blog/amazon-seller-vs-own-website-india',
      },
    ],
  },
  {
    slug: 'conversion-rate',
    term: 'Conversion rate',
    category: 'Growth and search',
    definition:
      'Conversion rate is the share of store visits that end in an order: orders divided by sessions, times 100.',
    body: [
      'It is most useful compared with itself over time, or by traffic source and device, rather than against other businesses: a gift store and an electronics store will never look alike.',
    ],
    related: ['average-order-value', 'abandoned-checkout'],
    links: [
      {
        label: 'Conversion rate optimisation for ecommerce',
        href: '/blog/conversion-rate-optimization-ecommerce',
      },
    ],
  },
  {
    slug: 'average-order-value',
    term: 'Average order value (AOV)',
    aka: ['AOV'],
    category: 'Growth and search',
    definition:
      'Average order value (AOV) is the average amount a customer spends per order: total sales divided by the number of orders over the same period.',
    body: [
      'Raising AOV, for example with bundles or a free-shipping threshold, spreads fixed costs like shipping and packaging over more revenue per parcel.',
    ],
    related: ['conversion-rate', 'discount-code'],
    links: [{ label: 'Profit margins in ecommerce', href: '/blog/profit-margins-ecommerce-india' }],
  },
  {
    slug: 'sitemap',
    term: 'XML sitemap',
    category: 'Growth and search',
    definition:
      'An XML sitemap is a file, usually at /sitemap.xml, that lists a website’s pages for search engines so they can find and recrawl them.',
    body: [
      'A sitemap helps discovery; it does not guarantee indexing or ranking. Submit it in Google Search Console and Bing Webmaster Tools, and keep it to pages you want in search.',
    ],
    inProduct:
      'Every Make E Shop store publishes its own sitemap.xml with products, collections, pages and posts.',
    related: ['structured-data', 'answer-engine-optimization'],
    links: [
      {
        label: 'Sitemaps and robots.txt for ecommerce SEO',
        href: '/blog/ecommerce-sitemap-robots-seo',
      },
    ],
  },
  {
    slug: 'structured-data',
    term: 'Structured data (schema markup)',
    aka: ['schema markup', 'JSON-LD'],
    category: 'Growth and search',
    definition:
      'Structured data is machine-readable information added to a page, usually as schema.org JSON-LD, that tells search engines exactly what the page describes, such as a product’s price and stock or an article’s author and date.',
    body: [
      'It can make a page eligible for rich results such as price, availability and breadcrumbs in search, and it helps answer engines read facts accurately. It must match what the page visibly shows.',
    ],
    related: ['answer-engine-optimization', 'sitemap'],
    links: [
      { label: 'Structured data for ecommerce', href: '/blog/structured-data-schema-ecommerce' },
    ],
  },
  {
    slug: 'answer-engine-optimization',
    term: 'Answer engine optimisation (AEO)',
    aka: ['AEO', 'GEO', 'generative engine optimisation'],
    category: 'Growth and search',
    definition:
      'Answer engine optimisation (AEO), also called generative engine optimisation (GEO), is making your pages easy for AI assistants and AI search (such as ChatGPT, Perplexity, Gemini and Google’s AI Overviews) to understand, trust and cite.',
    body: [
      'In practice it means answering real questions directly in the first sentences, keeping facts specific and consistent across pages, using plain crawlable HTML and structured data, and letting AI crawlers read the site.',
      'No technique guarantees that an assistant will cite you; clear, accurate, useful pages simply give it the best chance.',
    ],
    related: ['structured-data', 'sitemap'],
    links: [
      {
        label: 'Answer engine optimisation for ecommerce',
        href: '/blog/answer-engine-optimization-ecommerce',
      },
      { label: 'Ecommerce SEO checklist for India', href: '/blog/ecommerce-seo-checklist-india' },
    ],
  },

  // Technical
  {
    slug: 'dns-records',
    term: 'DNS records (TXT and CNAME)',
    aka: ['CNAME record', 'TXT record'],
    category: 'Technical',
    definition:
      'DNS records are entries at your domain provider that tell the internet where your domain points: a CNAME record points a name like shop.yourbrand.in at another host, and a TXT record holds text, often used to prove you own the domain.',
    body: [
      'Changes can take from minutes to a few hours to spread across the internet, so a domain that does not verify straight away usually just needs time.',
    ],
    related: ['custom-domain', 'ssl-https'],
    links: [
      { label: 'Connect your own domain (guide)', href: '/guides/connect-a-domain' },
      { label: 'Custom domain setup for ecommerce', href: '/blog/custom-domain-setup-ecommerce' },
    ],
  },
  {
    slug: 'ssl-https',
    term: 'SSL certificate (HTTPS)',
    aka: ['HTTPS', 'TLS'],
    category: 'Technical',
    definition:
      'An SSL (TLS) certificate lets a website load over HTTPS, encrypting what passes between the shopper’s browser and the store, and shows the padlock in the address bar.',
    body: [
      'Browsers warn shoppers away from checkout pages without HTTPS, and search engines prefer secure pages. Certificates expire, so they must be renewed automatically.',
    ],
    inProduct: 'Make E Shop sets up HTTPS for store addresses and for connected custom domains.',
    related: ['custom-domain', 'dns-records', 'two-factor-authentication'],
    links: [{ label: 'Ecommerce security and SSL', href: '/blog/ecommerce-security-ssl-guide' }],
  },
  {
    slug: 'webhook',
    term: 'Webhook',
    category: 'Technical',
    definition:
      'A webhook is an automatic message one system sends to a URL you choose when something happens, such as “order created” or “payment captured”, so another system can react straight away.',
    body: [
      'Payment gateways use webhooks to confirm payments to your store even if the shopper closes the browser. Stores use them to send orders to accounting, shipping or messaging tools. Webhooks should be signed so the receiver can check they are genuine.',
    ],
    inProduct:
      'Make E Shop sends signed webhooks for store events on the Pro plan, alongside API tokens.',
    related: ['api', 'payment-gateway'],
    links: [
      { label: 'Create API tokens and webhooks (guide)', href: '/guides/api-and-webhooks' },
      { label: 'Ecommerce APIs and webhooks', href: '/blog/ecommerce-api-webhooks-guide' },
    ],
  },
  {
    slug: 'api',
    term: 'API (application programming interface)',
    aka: ['API token'],
    category: 'Technical',
    definition:
      'An API is a defined way for software to read and change data in another system; an API token is the secret key that identifies the program and limits what it may do.',
    body: [
      'Store APIs let you connect your own tools, for example to sync stock with a warehouse system or pull orders into accounting. Give each token only the permissions it needs, and revoke tokens you no longer use.',
    ],
    inProduct: 'Make E Shop offers API tokens with scoped permissions on the Pro plan.',
    related: ['webhook'],
    links: [
      { label: 'Create API tokens and webhooks (guide)', href: '/guides/api-and-webhooks' },
      { label: 'Developer features', href: '/features/developers' },
    ],
  },
  {
    slug: 'two-factor-authentication',
    term: 'Two-factor authentication (2FA)',
    aka: ['2FA', 'two-step verification'],
    category: 'Technical',
    definition:
      'Two-factor authentication (2FA) is a sign-in that needs a second proof besides the password, usually a six-digit code from an authenticator app, so a stolen password alone cannot open the account.',
    body: [
      'For a store admin, where orders, customer data and payouts live, 2FA is one of the most effective protections available. Keep backup codes somewhere safe in case the phone is lost.',
    ],
    inProduct: 'Make E Shop supports authenticator-app 2FA for owner and staff accounts.',
    related: ['ssl-https', 'api'],
    links: [
      { label: 'Invite staff and turn on 2FA (guide)', href: '/guides/invite-staff' },
      { label: 'Security', href: '/security' },
    ],
  },
];

export const findGlossaryTerm = (slug: string) => GLOSSARY.find((t) => t.slug === slug);

/** The term as it reads mid-sentence: "payment gateway", "UPI", "RTO" (no expansion in brackets). */
export function termName(t: GlossaryTerm): string {
  const name = t.term.replace(/\s*\(.*\)$/, '');
  return /^[A-Z][a-z]/.test(name) ? name[0]!.toLowerCase() + name.slice(1) : name;
}

/** The question people search for: "What is a payment gateway?" style, without guessing articles. */
export const termQuestion = (t: GlossaryTerm) => `What is ${termName(t)}?`;
