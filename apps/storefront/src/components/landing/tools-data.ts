/**
 * Free calculators for online sellers (`/tools`). Content is answer-first: what the tool does,
 * the formula it uses, a worked example and short FAQs. Rates and fees are inputs the seller
 * can change; defaults are labelled as examples, never as anyone's actual rate.
 */

export type ToolSlug =
  | 'gst-calculator'
  | 'profit-margin-calculator'
  | 'volumetric-weight-calculator'
  | 'discount-calculator';

export interface Tool {
  slug: ToolSlug;
  /** Short name for cards and breadcrumbs. */
  name: string;
  /** Page heading. */
  heading: string;
  /** <title> (the site name is added after it). */
  seoTitle: string;
  /** Meta description (up to ~158 characters). */
  description: string;
  /** One-paragraph answer shown above the calculator. */
  answer: string;
  formula: { label: string; value: string }[];
  example: string;
  steps: string[];
  faqs: { q: string; a: string }[];
  links: { label: string; href: string }[];
}

export const TOOLS: Tool[] = [
  {
    slug: 'gst-calculator',
    name: 'GST calculator',
    heading: 'GST calculator: add or remove GST',
    seoTitle: 'GST Calculator India: Add or Remove GST (5%, 18%, 40%)',
    description:
      'Free GST calculator for India. Add GST to a price or find the GST inside an inclusive price, with the CGST, SGST and IGST split. Works for any rate.',
    answer:
      'Enter a price and a GST rate. “Add GST” treats the price as before tax and adds GST on top; “Remove GST” treats it as the final price and works out the GST already inside it. Within your state the GST splits equally into CGST and SGST; to another state it is all IGST.',
    formula: [
      { label: 'Add GST', value: 'GST = price × rate ÷ 100; total = price + GST' },
      {
        label: 'Remove GST',
        value: 'price before GST = total × 100 ÷ (100 + rate); GST = total − price before GST',
      },
      { label: 'Split', value: 'same state: CGST = SGST = GST ÷ 2; other state: IGST = GST' },
    ],
    example:
      'A kurti sold for ₹1,180 including 5% GST: price before GST = 1,180 × 100 ÷ 105 = ₹1,123.81, so GST is ₹56.19 (₹28.10 CGST + ₹28.10 SGST inside your state, or ₹56.19 IGST to another state).',
    steps: [
      'Choose “Add GST” if your price is before tax, or “Remove GST” if it already includes tax.',
      'Enter the price and pick the rate for your product’s HSN code.',
      'Choose whether the buyer is in your state (CGST + SGST) or another state (IGST).',
    ],
    faqs: [
      {
        q: 'What are the GST rates in India now?',
        a: 'Since 22 September 2025 most goods are taxed at 5% or 18%, with a 40% rate for a short list of luxury and sin goods; some items are exempt (0%), and gold and jewellery stay at 3%. The rate depends on the HSN code, so check yours on the CBIC rate finder or with your accountant.',
      },
      {
        q: 'Should my online store show prices with or without GST?',
        a: 'Shoppers in India expect the final price including GST (like an MRP). Use “Remove GST” to see how much of that price is tax; the rest is your revenue.',
      },
      {
        q: 'When do I charge IGST instead of CGST and SGST?',
        a: 'When the delivery address is in a different state from your registered place of business. For buyers in your own state you charge CGST and SGST, half each.',
      },
      {
        q: 'Does this calculator file my GST?',
        a: 'No. It only does the arithmetic. Filing GSTR-1 and GSTR-3B is done on the GST portal, usually with your accountant.',
      },
    ],
    links: [
      { label: 'What is an HSN code?', href: '/glossary/hsn-code' },
      { label: 'What is a GSTIN?', href: '/glossary/gstin' },
      { label: 'GST invoicing for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
      { label: 'Set up shipping and taxes in your store', href: '/guides/shipping-and-taxes' },
    ],
  },
  {
    slug: 'profit-margin-calculator',
    name: 'Profit margin calculator',
    heading: 'Profit margin and selling price calculator',
    seoTitle: 'Profit Margin Calculator for Online Sellers (with GST & Fees)',
    description:
      'Work out your real profit per order after GST, payment gateway fees, shipping and packaging, or find the selling price that gives the margin you want.',
    answer:
      'Online orders cost more than the product: GST comes out of the price, the payment gateway takes a fee (plus 18% GST on that fee), and shipping and packaging add up. Enter your numbers to see the profit left on one order, or set a target margin to get the price to charge.',
    formula: [
      { label: 'Revenue after GST', value: 'price × 100 ÷ (100 + GST rate)' },
      { label: 'Gateway cost', value: 'price × fee % × 1.18 (the fee plus 18% GST on it)' },
      {
        label: 'Profit',
        value: 'revenue after GST − product cost − shipping − packaging − gateway cost',
      },
      { label: 'Margin', value: 'profit ÷ revenue after GST × 100' },
    ],
    example:
      'Price ₹999 with 5% GST, product cost ₹400, shipping ₹70, packaging ₹20 and a 2% gateway fee: revenue after GST is ₹951.43, gateway cost ₹23.58, so profit is ₹437.85, a 46% margin.',
    steps: [
      'Enter what you pay for the product, and your shipping and packaging cost per order.',
      'Enter your payment gateway’s fee (use 0 for cash on delivery) and the product’s GST rate.',
      'Enter your selling price to see the profit, or switch to “Find my price” and enter the margin you want.',
    ],
    faqs: [
      {
        q: 'What is a good profit margin for an online store?',
        a: 'It depends on the category, but many direct-to-consumer brands aim for 40–60% gross margin so there is room for ads, returns and discounts. Below about 25% it is hard to pay for marketing.',
      },
      {
        q: 'Is margin the same as markup?',
        a: 'No. Margin is profit as a share of the selling price; markup is profit as a share of cost. Buying at ₹500 and selling at ₹1,000 is a 100% markup but a 50% margin (before GST and fees).',
      },
      {
        q: 'Why is the GST on the gateway fee counted as a cost?',
        a: 'Gateways charge 18% GST on their fee. If you are GST-registered you can usually claim it back as input tax credit; if so, set the fee a little lower or treat the result as a conservative estimate.',
      },
      {
        q: 'Does it include returns (RTO)?',
        a: 'Not directly. If, say, 1 in 10 cash-on-delivery orders comes back, add about a tenth of your two-way shipping cost to the shipping field.',
      },
    ],
    links: [
      { label: 'Profit margins in Indian ecommerce', href: '/blog/profit-margins-ecommerce-india' },
      {
        label: 'Pricing strategy for online stores',
        href: '/blog/pricing-strategy-ecommerce-india',
      },
      { label: 'What is RTO?', href: '/glossary/rto' },
      { label: 'What is a payment gateway?', href: '/glossary/payment-gateway' },
    ],
  },
  {
    slug: 'volumetric-weight-calculator',
    name: 'Volumetric weight calculator',
    heading: 'Volumetric weight calculator for courier shipping',
    seoTitle: 'Volumetric Weight Calculator (cm, kg) for Courier Shipping',
    description:
      'Find the volumetric (dimensional) weight of a parcel and the weight your courier will charge for. Enter length, width and height in cm and the actual weight.',
    answer:
      'Couriers charge for whichever is more: the parcel’s actual weight or its volumetric weight, which is length × width × height in centimetres divided by a number your courier sets (often 5,000 for express or air). A light but bulky box can cost as much as a heavy one, so smaller packaging saves money.',
    formula: [
      { label: 'Volumetric weight (kg)', value: 'length × width × height (cm) ÷ divisor' },
      { label: 'Chargeable weight', value: 'the higher of actual weight and volumetric weight' },
      { label: 'Billing slabs', value: 'many couriers round up to the next 0.5 kg' },
    ],
    example:
      'A 30 × 25 × 10 cm box weighing 0.8 kg: 7,500 ÷ 5,000 = 1.5 kg volumetric, so you pay for 1.5 kg, not 0.8 kg. A 30 × 20 × 8 cm box (0.96 kg volumetric) would be billed at 1 kg.',
    steps: [
      'Measure the packed parcel (not the product) in centimetres.',
      'Enter the actual weight in kg and pick your courier’s divisor (check their rate card).',
      'Read the chargeable weight and the slab you will be billed for.',
    ],
    faqs: [
      {
        q: 'Which divisor should I use?',
        a: 'Use the one on your courier’s rate card. 5,000 is common for express and air services; some surface services use a different number, which changes the result.',
      },
      {
        q: 'How do I lower my shipping cost?',
        a: 'Pack in the smallest box that protects the product, use poly mailers for soft goods like clothing, and avoid empty space. Every centimetre counts because the three sides are multiplied.',
      },
      {
        q: 'Do I measure the product or the box?',
        a: 'The packed box or mailer, at its longest points, rounded up to the next centimetre.',
      },
    ],
    links: [
      {
        label: 'Ecommerce shipping strategy in India',
        href: '/blog/ecommerce-shipping-strategy-india',
      },
      { label: 'Set up shipping rates in your store', href: '/guides/shipping-and-taxes' },
      { label: 'What is fulfilment?', href: '/glossary/fulfilment' },
    ],
  },
  {
    slug: 'discount-calculator',
    name: 'Discount calculator',
    heading: 'Discount calculator: sale price and percent off',
    seoTitle: 'Discount Calculator: Sale Price, Savings and % Off',
    description:
      'Find the sale price after a percentage discount, or the percent off between an original and a sale price. Free and instant, for shoppers and sellers.',
    answer:
      'Enter the original price and the discount percentage to get the sale price and how much is saved, or enter the original and sale prices to get the percent off. Two discounts in a row (say 20% then 10%) are not 30%: the second applies to the already reduced price.',
    formula: [
      { label: 'Sale price', value: 'original × (100 − discount %) ÷ 100' },
      { label: 'Percent off', value: '(original − sale) ÷ original × 100' },
      { label: 'Two discounts', value: 'original × (1 − d1 ÷ 100) × (1 − d2 ÷ 100)' },
    ],
    example:
      '₹2,499 at 30% off is ₹1,749.30 (you save ₹749.70). An extra 10% on top brings it to ₹1,574.37: 37% off in total, not 40%.',
    steps: [
      'Enter the original price (MRP).',
      'Enter the discount, and an extra discount if there is one, to see the sale price.',
      'Or switch modes and enter the sale price to find the percent off.',
    ],
    faqs: [
      {
        q: 'How do I calculate 20% off?',
        a: 'Multiply the price by 0.8. For ₹1,500 that is ₹1,200, a saving of ₹300.',
      },
      {
        q: 'Is a discount before or after GST?',
        a: 'In India the discount shown on the invoice is taken off before GST is worked out, so GST is charged on the lower price. A “flat ₹100 off” on a GST-inclusive price reduces the tax too.',
      },
      {
        q: 'How much discount can my store afford?',
        a: 'Check it against your margin: a 20% discount on a product with a 40% margin halves your profit. Use the profit margin calculator with the sale price to see what is left.',
      },
    ],
    links: [
      { label: 'Run a discount in your store', href: '/guides/run-a-discount' },
      { label: 'What is a discount code?', href: '/glossary/discount-code' },
      { label: 'Profit margin calculator', href: '/tools/profit-margin-calculator' },
    ],
  },
];

export const findTool = (slug: string): Tool | undefined => TOOLS.find((t) => t.slug === slug);
