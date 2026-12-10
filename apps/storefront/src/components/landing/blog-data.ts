import type { PhotoName } from './photos';
import { ALTERNATIVES_ARTICLES } from './blog-alternatives';
import { COMPARISON_ARTICLES } from './blog-comparisons';
import { GROWTH_GUIDES } from './blog-growth-guides';
import { GROWTH_SCALE_ARTICLES } from './blog-growth-scale';
import { INDUSTRY_ARTICLES } from './blog-industries';
import { MARKETING_ARTICLES_BATCH } from './blog-marketing';
import { MORE_NICHE_ARTICLES } from './blog-niches-more';
import { NICHE_GUIDES } from './blog-niche-guides';
import { OPERATIONS_ARTICLES } from './blog-operations';
import { PAYMENTS_LEGAL_ARTICLES } from './blog-payments-legal';
import { SELLING_GUIDES } from './blog-selling-guides';
import { START_ONLINE_ARTICLES } from './blog-start-online';
import { STORE_SETUP_ARTICLES } from './blog-store-setup';
import { TECHNICAL_ARTICLES } from './blog-technical';
import { livePlanText } from './plan-facts';

export interface ArticleSection {
  id: string;
  title: string;
  paragraphs: string[];
  checklist?: string[];
  table?: { caption: string; columns: string[]; rows: string[][] };
  links?: { label: string; href: string }[];
}

export interface MarketingArticle {
  slug: string;
  title: string;
  description: string;
  category: string;
  photo: PhotoName;
  publishedAt: string;
  updatedAt: string;
  summary: string;
  takeaways: string[];
  sections: ArticleSection[];
  faqs: { q: string; a: string }[];
  related: string[];
  cta: { label: string; href: string };
}

// These are editorial release dates, never request-time timestamps. Change updatedAt only
// after a substantive edit. Product instructions are checked against the shipped application.
const RELEASE_DATE = '2026-12-05T09:00:00+05:30';

export const MARKETING_ARTICLES: MarketingArticle[] = [
  ...SELLING_GUIDES,
  ...GROWTH_GUIDES,
  ...NICHE_GUIDES,
  ...MARKETING_ARTICLES_BATCH,
  ...OPERATIONS_ARTICLES,
  ...INDUSTRY_ARTICLES,
  ...STORE_SETUP_ARTICLES,
  ...PAYMENTS_LEGAL_ARTICLES,
  ...GROWTH_SCALE_ARTICLES,
  ...TECHNICAL_ARTICLES,
  ...COMPARISON_ARTICLES,
  ...START_ONLINE_ARTICLES,
  ...ALTERNATIVES_ARTICLES,
  ...MORE_NICHE_ARTICLES,
  {
    slug: 'start-online-store-india',
    title: 'How to Start an Online Store in India: A Practical Launch Plan',
    description:
      'Plan your first online store in India: prepare products, choose a design, connect payments, set delivery rules and test orders before launching.',
    category: 'Getting started',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Start with a small, complete catalog and a checkout you have tested. Your first launch should prove that a customer can understand the product, pay, receive the order and get help. Make E Shop brings the storefront and order tools together; you still need to prepare the product information and operating rules.',
    takeaways: [
      'Choose a focused first collection instead of uploading an unfinished catalog.',
      'Decide payment, dispatch and return workflows before buying traffic.',
      'Complete a test purchase on a phone and check the order in your admin.',
    ],
    sections: [
      {
        id: 'define-first-collection',
        title: '1. Define what your first store will sell',
        paragraphs: [
          'Write down who the store serves, what they need to buy and why they would choose your products. A home bakery selling local celebration boxes has different delivery needs from a clothing brand shipping across India. That decision affects your catalog, payment options and shipping rules before it affects your homepage design.',
          'Pick a manageable first collection. For each item, gather a name, price, stock quantity, SKU, photos, dimensions or size information, and care or use instructions. If you sell variants, record which sizes and colors actually exist. A small catalog with dependable information is easier to check than a large collection of placeholder listings.',
        ],
        checklist: [
          'Choose the first customer group and delivery area.',
          'Record stock and variants in one working product list.',
          'Write a clear reason to buy each product without unsupported claims.',
        ],
      },
      {
        id: 'build-storefront',
        title: '2. Build a storefront around buying decisions',
        paragraphs: [
          'Choose a template that suits the shape of your catalog. A store with many repeat purchases needs clear collections and quick browsing. A small brand selling considered purchases may need larger photos and more explanation. Test a design with your own product names and images; a polished demo cannot show whether your longest title fits.',
          'In Make E Shop, start from a storefront template and adjust your colors, layout and wording. Create the essential pages: who you are, how to contact you, delivery information and your return process. Put these where a first-time shopper can find them. Keep the menu focused on products and useful answers.',
        ],
        links: [
          { label: 'Browse Make E Shop templates', href: '/templates' },
          { label: 'Follow the store creation guide', href: '/guides/create-your-store' },
        ],
      },
      {
        id: 'payments-delivery',
        title: '3. Connect payments and make delivery promises you can keep',
        paragraphs: [
          "Choose a supported gateway and complete the provider's account requirements. Check which payment methods are enabled for your business, how charges work and how you will reconcile settlements. If you offer cash on delivery, decide who reviews those orders and how you will respond when a buyer cannot be reached.",
          'Separate dispatch time from delivery time. Dispatch is the time you need to prepare a parcel; delivery depends on the shipping service and destination. Set the shipping zones and charges for the places you can serve. Explain exclusions before checkout rather than cancelling orders after payment.',
          "Business registration and tax requirements depend on what you sell and how your business operates. Get advice for your circumstances, then configure the relevant business and product tax details. A store builder's invoice tools do not decide your registration obligations.",
        ],
        links: [
          { label: 'Set up payments', href: '/guides/set-up-payments' },
          { label: 'Configure shipping and taxes', href: '/guides/shipping-and-taxes' },
        ],
      },
      {
        id: 'test-launch',
        title: '4. Run a launch rehearsal on a real phone',
        paragraphs: [
          "Ask someone who has not built the site to find a product and explain its size, price and delivery terms. Watch where they pause. Then test a complete order using your gateway's supported test process. Check the admin order, stock movement, email and invoice details instead of stopping when the checkout displays success.",
          'Try an unavailable item, a wrong discount code and a delivery address outside your service area. Your store should explain what the shopper can do next. Keep a short issue list with an owner for each fix. Recheck the final version after connecting your domain, because a working preview is not the same as a checked launch.',
        ],
        checklist: [
          'Read every product page on a phone.',
          'Test payment success, cancellation and supported failure scenarios.',
          'Check order notifications, stock and fulfillment steps.',
          'Verify contact, delivery and policy links from the footer.',
        ],
      },
      {
        id: 'first-week',
        title: '5. Use the first week to improve the store',
        paragraphs: [
          'Start with a small audience you can support. Record the questions customers ask before ordering and the reasons an order needs manual attention. Repeated size questions belong on the product page; repeated delivery confusion belongs beside your shipping information.',
          'Track completed orders and fulfilled orders separately. A busy checkout is not a useful outcome if stock is wrong or parcels miss the promised dispatch window. Improve the buying and delivery process before expanding the catalog or increasing promotion. Link your launch plan to a budget so growth does not hide rising costs.',
        ],
        links: [
          { label: 'Work out your online store budget', href: '/blog/online-store-cost-india' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need coding skills to launch with Make E Shop?',
        a: 'You can choose a template and change store settings without writing code. You still need product information, images, payment setup and a plan for fulfilling orders.',
      },
      {
        q: 'Should I launch every product at once?',
        a: 'Start with the products you can describe, stock and deliver reliably. Add more once the first collection and order workflow have been checked.',
      },
    ],
    related: ['what-is-make-e-shop', 'online-store-cost-india', 'domain-vs-hosting-online-store'],
    cta: { label: 'Choose your store template', href: '/templates' },
  },
  {
    slug: 'online-store-cost-india',
    title: 'Online Store Costs in India: Build a Budget Beyond the Plan Price',
    description:
      'Build an online store budget in INR. Separate subscription, setup, payment, packing, delivery and return costs with a worked illustrative example.',
    category: 'Planning & costs',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'An online store budget has three parts: one-time setup costs, recurring fixed costs and costs that rise with orders. Compare all three. The example below is a planning exercise using invented amounts, not a Make E Shop quotation or a prediction of your profit.',
    takeaways: [
      'Compare renewal prices as well as introductory offers.',
      'Keep payment-provider charges separate from platform transaction fees.',
      'Calculate contribution per delivered order before planning advertising spend.',
    ],
    sections: [
      {
        id: 'cost-buckets',
        title: 'Separate setup, recurring and order costs',
        paragraphs: [
          'Setup costs can include photography, preparing the catalog, writing product information and choosing a paid design. Even if you do the work yourself, record the time involved. A subscription with many included features can still require substantial preparation before the first sale.',
          'Recurring fixed costs may include the store subscription, domain renewal and services you choose to add. Variable costs include product cost, packing, shipping, payment processing and the effects of returns. Keep these categories separate so you can see whether spending changes because the store is running or because more orders are being placed.',
        ],
        table: {
          caption: 'A working budget structure',
          columns: ['Cost type', 'Examples', 'What to check'],
          rows: [
            [
              'Setup',
              'Photos, product entry, optional premium design',
              'One-time price and the work included',
            ],
            [
              'Recurring',
              'Subscription, domain, optional services',
              'Renewal amount and billing frequency',
            ],
            [
              'Per order',
              'Stock, packing, shipping, provider fees',
              'Charge basis, minimums and return treatment',
            ],
          ],
        },
      },
      {
        id: 'plan-comparison',
        title: 'Read the whole plan, not just the headline number',
        paragraphs: [
          'Write down the trial period, introductory price, regular price, billing cycle and limits that matter to you. A yearly payment may reduce the monthly equivalent but requires more cash upfront. Check the actual invoice amount and cancellation terms instead of comparing monthly labels alone.',
          "Make E Shop publishes current plans in INR on its pricing page. Your own supported gateway and cash on delivery do not carry a platform transaction fee; built-in payment charges depend on the plan. Your gateway's processing charges remain separate. Confirm the current terms for the payment route you will actually use.",
          'When comparing a Shopify alternative, list the functions you would otherwise pay for separately. Count only features you need. A long feature list does not help your budget if a missing integration creates manual work every day.',
        ],
        links: [
          { label: 'Current Make E Shop pricing and terms', href: '/pricing' },
          { label: 'Compare Make E Shop and Shopify', href: '/shopify-alternative-india' },
        ],
      },
      {
        id: 'worked-example',
        title: 'Work through an illustrative order',
        paragraphs: [
          'Suppose a store uses the following invented figures for a planning exercise. Treat revenue and costs on the same tax basis. The payment-cost line is an assumed amount, not a provider rate. Replace every figure with your own records before using the calculation for a decision.',
          'The remaining ₹320 is contribution toward fixed costs and any other expenses, not net profit. It excludes items such as salaries, discounts, advertising and unexpected losses. If a promotion reduces the realized revenue, redo the calculation rather than assuming the same margin survives.',
        ],
        table: {
          caption: 'Illustrative economics for one delivered order  --  not a quote',
          columns: ['Item', 'Assumed amount'],
          rows: [
            ['Revenue on a consistent tax basis', '₹1,000'],
            ['Product cost', '−₹500'],
            ['Packing', '−₹30'],
            ['Shipping', '−₹80'],
            ['Payment charges', '−₹20'],
            ['Allowance for returns and losses', '−₹50'],
            ['Contribution before fixed costs and other expenses', '₹320'],
          ],
        },
      },
      {
        id: 'volume-and-cash',
        title: 'Separate break-even arithmetic from cash flow',
        paragraphs: [
          'Using that example, ₹3,200 of monthly fixed costs divided by ₹320 contribution gives 10 delivered orders to cover those fixed costs. This is a simplified illustration, not a forecast. Add any omitted costs first. A lower contribution or a larger share of returned orders changes the result quickly.',
          'Cash flow is a different question. You may pay for stock and shipping before a payment settlement arrives. COD collections and refunds have their own timing. Make a calendar of expected payouts and bills, and keep enough operating room for delays rather than treating every placed order as money already available.',
        ],
        links: [{ label: 'Plan a manageable COD process', href: '/blog/cod-orders-rto-checklist' }],
      },
      {
        id: 'monthly-review',
        title: 'Review your real costs after launch',
        paragraphs: [
          'At the end of the first month, compare the assumptions with completed orders, provider statements, shipping bills and refunds. Use a consistent period and distinguish dispatched, delivered and returned orders. Averaging across a mix of statuses can hide where costs are increasing.',
          'Review the largest differences first. If packaging costs more than expected, check the parcel sizes. If manual order handling consumes hours, improve product information or delivery checks. A useful budget becomes more accurate with real records; it is not a single number chosen before launch.',
        ],
        checklist: [
          'Replace estimates with actual bills and order records.',
          'Check introductory offers against upcoming renewal charges.',
          'Recalculate after changes to shipping, pricing or payment methods.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is the subscription the full cost of an online store?',
        a: 'No. Include any domain, design and service costs you choose, plus product, packing, delivery, gateway and return costs. The exact mix depends on your business.',
      },
      {
        q: 'Does a zero platform transaction fee mean payment processing is free?',
        a: 'No. A platform fee and a gateway processing charge are different costs. Check the provider terms for your payment account.',
      },
    ],
    related: [
      'start-online-store-india',
      'accept-upi-payments-website',
      'cod-orders-rto-checklist',
    ],
    cta: { label: 'Review current plans and fees', href: '/pricing' },
  },
  {
    slug: 'accept-upi-payments-website',
    title: 'How to Accept UPI Payments on Your Online Store',
    description:
      'Set up UPI through a supported gateway on Make E Shop. Check account readiness, payment status, test scenarios, refunds and settlement records.',
    category: 'Payments',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      "To offer UPI on a Make E Shop store, connect a supported Indian gateway and confirm UPI is enabled for your account. Check the entire order and payment workflow, including cancelled and pending attempts. A customer's screenshot is not a substitute for the confirmed payment status in your systems.",
    takeaways: [
      'Gateway account approval and method availability are provider-specific.',
      "Check the admin order as well as the buyer's checkout result.",
      'Reconcile paid orders with provider settlements; they are different events.',
    ],
    sections: [
      {
        id: 'account-readiness',
        title: 'Start with the gateway account',
        paragraphs: [
          'Make E Shop supports connections to Indian gateways including Razorpay, PayU, Cashfree, PhonePe and Paytm. Decide which provider fits your business and confirm its onboarding requirements, supported methods, charges and settlement terms. The presence of a gateway integration does not guarantee that every account can use every payment method.',
          "Use the business account intended for your store. Keep access to the gateway dashboard with an authorized owner, and decide who can handle refunds or change payment settings. Record where to find the provider's support channel before you need help with a live order.",
        ],
        links: [{ label: 'Make E Shop payment options', href: '/features/payments' }],
      },
      {
        id: 'connect-gateway',
        title: 'Connect the provider in your store admin',
        paragraphs: [
          'Open your payment settings and follow the connection flow for the selected provider. Use the credentials for the intended test or live mode. Keep secret keys in the settings fields designed for them; do not put them in page content, public screenshots or messages to customers.',
          "For supported integrations, Make E Shop manages the connection between checkout and its order system. If a provider asks you to configure additional account settings, follow the provider's current instructions. Gateway products can use different checkout flows, so avoid copying steps from an unrelated integration tutorial.",
          "Razorpay's integration documentation distinguishes the checkout result from server-side payment verification. That distinction matters operationally even when a hosted platform handles the technical work: your fulfillment decision should use the confirmed order state, not simply the fact that someone reached a success screen.",
        ],
        links: [
          { label: 'Make E Shop payment setup guide', href: '/guides/set-up-payments' },
          {
            label: 'Razorpay: checkout integration and verification',
            href: 'https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps',
          },
        ],
      },
      {
        id: 'payment-test-plan',
        title: 'Test more than a successful checkout',
        paragraphs: [
          "Use the provider's supported test process before opening checkout to customers. Test-mode behavior may differ from a live UPI experience. Follow the current provider instructions for any live verification you perform, and keep it limited to your own authorized account and order.",
          'Write down what should happen in the store for each outcome. Check that the correct amount and currency appear, an unpaid order is not treated as paid, and returning to checkout does not create confusion. If a test fails, save the order and payment references so support can investigate the same transaction.',
        ],
        table: {
          caption: 'A payment acceptance test checklist',
          columns: ['Scenario', 'What to verify'],
          rows: [
            ['Successful payment', 'Correct order, amount and paid state'],
            ['Customer cancellation', 'No false paid confirmation'],
            ['Pending or interrupted attempt', 'Status can be checked before another attempt'],
            ['Refund', 'Order record and provider record can be reconciled'],
          ],
        },
      },
      {
        id: 'status-and-support',
        title: 'Give customers a clear way to resolve payment questions',
        paragraphs: [
          'A buyer may leave the checkout, switch applications or return before the store has received the final status. Ask for the order reference and check both the admin and provider dashboard. Avoid asking the buyer to pay again until you have checked the first attempt.',
          'Publish a support contact and explain what information helps: order reference, approximate time and the issue they saw. Never ask for a UPI PIN or a banking password. A useful reply explains whether the order is paid, pending or awaiting investigation, and what will happen next.',
        ],
      },
      {
        id: 'settlements',
        title: 'Reconcile orders, settlements and refunds',
        paragraphs: [
          "A paid order and a bank settlement are separate records. Match the order to the provider transaction, then match settlements to your bank records according to the provider's schedule. Track processing charges and refunds separately so the net amount does not look like an unexplained short payment.",
          "Make E Shop's platform fee depends on the payment route and plan; using your own supported gateway does not remove that gateway's processing charges. Review current pricing alongside the provider agreement. Keep a small reconciliation routine as orders grow rather than waiting until an accounting deadline.",
        ],
        links: [
          { label: 'Understand the full store budget', href: '/blog/online-store-cost-india' },
          { label: 'Review Make E Shop pricing', href: '/pricing' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Does connecting a gateway automatically enable every UPI option?',
        a: 'No. Available methods depend on your provider account, approval and current provider configuration. Confirm availability in the gateway dashboard.',
      },
      {
        q: 'Should I ship an order based on a payment screenshot?',
        a: 'Use the confirmed order and provider payment records. If those records disagree, investigate the transaction before fulfilling or requesting another payment.',
      },
    ],
    related: ['start-online-store-india', 'online-store-cost-india', 'cod-orders-rto-checklist'],
    cta: { label: 'Set up your payment gateway', href: '/guides/set-up-payments' },
  },
  {
    slug: 'cod-orders-rto-checklist',
    title: 'Cash on Delivery Orders: A Practical RTO Checklist for Indian Stores',
    description:
      'Manage cash on delivery orders with clearer expectations, address checks, dispatch steps and consistent RTO measurement. Includes a worked example.',
    category: 'Orders & delivery',
    photo: 'packing-orders',
    publishedAt: RELEASE_DATE,
    updatedAt: '2026-12-10T09:00:00+05:30',
    summary:
      'A COD process should make it easy for a genuine customer to receive the right parcel and pay the expected amount. Track why parcels return, improve the steps you control and measure the result consistently. No checkout setting can guarantee that return-to-origin deliveries disappear.',
    takeaways: [
      'Separate cancellation, return to origin and post-delivery return.',
      'Review delivery information and the payable total before dispatch.',
      "Measure settled delivery outcomes, not yesterday's unfinished shipments.",
    ],
    sections: [
      {
        id: 'define-outcomes',
        title: 'Use clear definitions before changing the process',
        paragraphs: [
          'For your working report, define return to origin, or RTO, as a dispatched parcel that returns without being delivered to the customer. Keep it separate from an order cancelled before dispatch and a return requested after successful delivery. These outcomes create different work and should not be treated as one problem.',
          'Record a reason where you have reliable evidence: incomplete address, customer unavailable, refusal, serviceability problem or another confirmed issue. Leave the reason unknown when the evidence is missing. Guessing at motives can lead you to restrict good customers while leaving an operational problem unfixed.',
        ],
      },
      {
        id: 'before-dispatch',
        title: 'Check the order before spending on dispatch',
        paragraphs: [
          'Show the final payable amount, delivery charges and expected dispatch timing before the shopper confirms. Product photos, size information and what is included should match the parcel you will send. Surprises at the doorstep often begin with unclear expectations on the website.',
          'Make E Shop offers COD order limits and an optional email-confirmation flow. These controls can help organize order handling, but their value depends on your audience and operations. If customers rarely check email, consider how a confirmation requirement affects completed purchases as well as unwanted orders. Do not claim a reduction until your own records support it.',
          'You can also list the PIN codes you deliver to and the ones where cash on delivery is off. Shoppers check their PIN code on the product page before ordering, and checkout refuses addresses you cannot serve. Base those lists on your own delivery records, not on guesses about an area: turning COD off for a whole PIN code also turns away good customers there. The lists are yours to keep up to date; they are not read from a courier.',
        ],
        checklist: [
          'Confirm that the destination is serviceable (a PIN code list does this at checkout).',
          'Check incomplete addresses using a respectful support process.',
          'Verify stock and pack the ordered variant.',
          'Make the amount due and dispatch expectations easy to find.',
        ],
        links: [
          { label: 'Explore checkout and COD controls', href: '/features/checkout' },
          { label: 'What is PIN code serviceability?', href: '/glossary/pin-code-serviceability' },
        ],
      },
      {
        id: 'delivery-follow-up',
        title: 'Make delivery follow-up useful',
        paragraphs: [
          "Add the shipment tracking information when you fulfill the order. Tell the customer how to get help if delivery details need attention. Use the carrier's actual tracking events rather than promising an exact arrival time you cannot control.",
          'When a carrier reports a failed attempt, check the available reason promptly and use your normal support process to resolve an address or availability issue. Keep a record of the outcome. Repeated calls without useful information can frustrate customers; a clear message with the order reference and next step is easier to act on.',
          'In Make E Shop you record the outcome on the order yourself: out for delivery, delivered or returned to origin (RTO). The customer sees the step on their order page, and you can filter the order list by delivery status and by COD or prepaid. That filter gives you the counts for the review sheet below without a separate spreadsheet.',
        ],
        links: [{ label: 'Fulfillment and refund guide', href: '/guides/fulfil-and-refund' }],
      },
      {
        id: 'measure-rto',
        title: 'Measure RTO with a consistent denominator',
        paragraphs: [
          'Choose a shipment cohort, such as COD parcels dispatched during one week, and wait until those parcels have reached a final outcome. Divide the number returned to origin by the number dispatched in that cohort. Document the definition and use it every time. Do not compare a finished month with a week whose parcels are still travelling.',
          'For an invented example, 12 RTO parcels from 100 dispatched COD parcels gives a 12% RTO rate for that cohort. If 20 parcels are still in transit, the outcome is not complete and the final rate may change. This example explains arithmetic; it is not an industry benchmark or a result achieved by Make E Shop.',
          'To put a rupee figure on the rate, add forward and return shipping, packaging and the share of returned stock you cannot resell. The same number tells you how large a prepaid discount you can afford before it costs more than the RTO it avoids.',
        ],
        links: [
          { label: 'Work it out with the RTO cost calculator', href: '/tools/rto-cost-calculator' },
        ],
        table: {
          caption: 'A simple COD review sheet',
          columns: ['Measure', 'Why keep it'],
          rows: [
            ['COD orders placed', 'Demand before checks and cancellations'],
            ['COD parcels dispatched', 'Base for shipment outcomes'],
            ['Delivered and RTO counts', 'Final results for the same cohort'],
            ['Forward and return charges', 'Actual delivery cost'],
            ['Confirmed reason', 'A specific process to investigate'],
          ],
        },
      },
      {
        id: 'improve-one-step',
        title: 'Change one part of the workflow at a time',
        paragraphs: [
          'If a review shows repeated size misunderstandings, improve the size guide before changing COD eligibility. If failures cluster around address quality, improve the information you collect and verify. If delivery attempts are the problem, work through the carrier process. Different causes need different fixes.',
          'Compare both successful deliveries and the effort required after a change. A rule that reduces dispatched orders can make one percentage look better while losing sales. Review customer experience, total delivered orders and contribution together, and keep the policy understandable to the people buying from you.',
        ],
        links: [
          {
            label: 'Improve the information on product pages',
            href: '/blog/product-page-seo-checklist',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is RTO the same as a customer return?',
        a: 'In this checklist, RTO means a parcel returns without successful delivery. A post-delivery return is a separate outcome and should be recorded separately.',
      },
      {
        q: 'Can COD confirmation eliminate RTO?',
        a: 'No. Confirmation is one process control. Address quality, product expectations, delivery operations and customer availability can still affect the outcome.',
      },
      {
        q: 'Should I turn off COD for some PIN codes?',
        a: 'Only where your own records show repeated refusals or failed deliveries there. A PIN code list is a blunt tool: it also turns away genuine buyers in that area, so review it every few months.',
      },
    ],
    related: [
      'accept-upi-payments-website',
      'online-store-cost-india',
      'product-page-seo-checklist',
    ],
    cta: { label: 'Explore order management', href: '/features/orders' },
  },
  {
    slug: 'product-page-seo-checklist',
    title: 'Product Page SEO Checklist for Indian Online Stores',
    description:
      'Improve product titles, descriptions, images, buying information and internal links. Use this practical checklist before promoting your online store.',
    category: 'Search & content',
    photo: 'product-photography',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A useful product page answers the buying question clearly and keeps the visible product information accurate. Start with the name, specifications, photos, price, stock and delivery details. Then check the search title, internal links and structured data. More repeated keywords do not make an incomplete product page more helpful.',
    takeaways: [
      'Use specific product facts instead of generic superlatives.',
      'Match visible price and availability with any structured product data.',
      'Review search performance alongside the questions customers still ask.',
    ],
    sections: [
      {
        id: 'product-title',
        title: 'Give every product a specific, readable name',
        paragraphs: [
          'A title should help a shopper recognize the item without opening several pages. Include the product type and the attributes that distinguish it. "Cotton tote bag, zip closure, natural" tells the buyer more than "Amazing premium bag best price India." Only include material, origin or performance claims you can support.',
          'Treat the page heading and the search title as related pieces of information. Keep them consistent about what is being sold, but use the search title to summarize the item clearly in limited space. Avoid adding the same string of locations and keywords to every product. If the item has genuine variants, describe the selected option accurately.',
        ],
      },
      {
        id: 'buying-information',
        title: 'Write the details a buyer would otherwise ask you',
        paragraphs: [
          'Begin with what the product is and who it suits. Then provide the specific dimensions, materials, contents, compatibility or care information relevant to that item. A familiar category does not remove the need for detail: "standard size" means little to someone comparing two shops.',
          'For the tote example, an original description could explain the measured dimensions, closure, strap length, care method and whether a laptop of a stated size fits. Use your actual measurements. Do not present a made-up example as a specification. Put delivery and return information close enough that a shopper can find it before deciding.',
        ],
        checklist: [
          'What exactly arrives in the parcel?',
          'Which measurements or compatibility details matter?',
          'What is excluded or unsuitable?',
          'Where can the shopper find delivery and return terms?',
        ],
      },
      {
        id: 'photos',
        title: 'Use photos to resolve uncertainty',
        paragraphs: [
          'Show the item from the angles needed to understand it, including relevant detail or scale. Keep the selected color and pictured product consistent. A small set of clear images is often easier to use than a large gallery with near-identical views.',
          'Write alternative text that describes the useful content of the image. For a close-up, mention the detail actually shown rather than repeating the full sales pitch. Check the product on a phone: important information should remain readable, and large images should not push the buying controls far away without adding value.',
        ],
      },
      {
        id: 'technical-basics',
        title: 'Check the information search engines can read',
        paragraphs: [
          "Google's product-data guidance explains that product structured data and Merchant Center feeds are ways to communicate details such as price and availability. They should describe the actual product and agree with what visitors see. Structured data is not a reason to invent ratings or publish an offer that is no longer available.",
          "Make E Shop product pages include product structured data. After changing a price or stock state, inspect a representative page and check the output as well as the visible page. Google's Rich Results Test and URL Inspection can help identify eligibility or crawling issues; they do not promise that a particular appearance or ranking will be shown.",
          'Keep internal links pointed at the preferred product URL. Google recommends consistent ecommerce URLs to reduce confusion from alternate versions. Before changing a live product handle, plan how visitors and links to the old address will reach the new page. Confirm redirect support for your setup first.',
        ],
        links: [
          {
            label: 'Google: sharing ecommerce product data',
            href: 'https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google',
          },
          {
            label: 'Google: ecommerce URL structure',
            href: 'https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites',
          },
        ],
      },
      {
        id: 'content-paths',
        title: 'Connect products to relevant collections and advice',
        paragraphs: [
          'A collection should make browsing easier. Group items by a meaningful buying task, such as size, use or product family, rather than making many nearly identical collections. A guide about choosing a bag can link to the relevant collection and explain the differences between products.',
          'After launch, use real customer questions to improve descriptions. Review search impressions and clicks where you have Search Console access, then compare them with orders and support questions. Pages with impressions but weak clicks may need clearer titles; pages attracting the wrong visitors may need a more precise description of what you sell.',
          'Make a small, documented change and allow time to observe the outcome. Avoid rewriting every page repeatedly without recording what changed. The goal is a catalog people can discover and understand, not a page that only looks optimized to its author.',
        ],
        links: [{ label: 'Create products and collections', href: '/guides/add-products' }],
      },
    ],
    faqs: [
      {
        q: 'Should every product description contain "buy online in India"?',
        a: "No. Write for the item and the customer's decision. Include location or delivery information where it is useful and accurate, rather than repeating the same phrase across the catalog.",
      },
      {
        q: 'Does product structured data guarantee higher rankings?',
        a: 'No. It helps communicate product information and can support eligibility for certain search appearances. Search engines decide whether to show those appearances.',
      },
    ],
    related: [
      'product-photography-phone',
      'sell-clothes-online-india',
      'shopify-product-csv-migration',
    ],
    cta: { label: 'Improve your product catalog', href: '/guides/add-products' },
  },
  {
    slug: 'shopify-product-csv-migration',
    title: 'Move Shopify Products to Make E Shop: A CSV Migration Checklist',
    description:
      'Plan a Shopify product CSV migration to Make E Shop. Check variants, images, existing handles, import limits and the data that needs separate migration.',
    category: 'Migration',
    photo: 'shipping-boxes',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      "Move a small sample first, check the results, then import the rest in manageable batches. Make E Shop's product CSV importer creates new products and supports image URLs, but it skips existing handles. It is not a complete migration of your theme, customer accounts, order history or apps.",
    takeaways: [
      'Keep an untouched source export and edit a working copy.',
      'Preserve variant grouping and check imported image results.',
      'Existing product handles are skipped; reimporting is not an update workflow.',
    ],
    sections: [
      {
        id: 'backup',
        title: 'Export and preserve the source catalog',
        paragraphs: [
          "Export the products you intend to move from Shopify and keep the original file unchanged. Shopify's export guide explains the available export selections and warns that sorting a CSV can separate related variant or image rows. Work on a copy and keep rows for the same product together.",
          'Save your images and a list of important product URLs as well. A CSV may point to images hosted elsewhere; an image address is not the same as a permanent backup. Keep the source media available while the destination imports it. Separately export or preserve the business records you need for ongoing operations.',
        ],
        links: [
          {
            label: 'Shopify: export product data',
            href: 'https://help.shopify.com/en/manual/products/import-export/export-products',
          },
        ],
      },
      {
        id: 'map-fields',
        title: 'Check the fields before importing',
        paragraphs: [
          'Make E Shop uses Shopify-style product CSV columns. Review the current format rather than assuming every field from another platform has an equivalent. Check handles, titles, descriptions, option names and values, SKUs, prices and stock quantities. Products can have up to three option groups, so review unusual catalogs before a full import.',
          'Keep text identifiers such as SKUs and barcodes as text when editing in a spreadsheet. Otherwise, leading zeros or long values may be changed. Prices must use the expected currency and format for your store. A successful upload is not evidence that every value means what you intended.',
        ],
        table: {
          caption: 'Fields worth checking in a sample import',
          columns: ['CSV field', 'Check after import'],
          rows: [
            ['Handle and Title', 'Correct product identity and URL'],
            ['Option names and values', 'Expected size and color combinations'],
            ['Variant SKU and Price', 'Identifiers and displayed selling price'],
            ['Variant Inventory Qty', 'Stock matches the source record'],
            ['Image Src, Position and Alt Text', 'Images imported in the expected order'],
            ['SEO Title and SEO Description', 'Search text still matches the product'],
          ],
        },
      },
      {
        id: 'sample-import',
        title: 'Test a representative sample and read the result',
        paragraphs: [
          'Choose a simple product, a product with several variants and one with multiple images. Import that sample, then open the resulting products in the admin and storefront. Check the product count and variant count separately. Inspect the actual images, descriptions and prices rather than relying only on a success message.',
          "The current Make E Shop importer accepts files up to 4 MB and caps the parsed CSV at 5,000 rows. Image downloads have a separate budget of 100 attempts per import. Split larger catalogs thoughtfully, keeping a product's related rows together. Check current limits again if the import screen or release changes.",
          'The result reports created products, skipped products and errors. An image download can fail while the product itself is still created. Fix missing images on those created products or use the available image tools; simply importing the same handle again will not update it.',
        ],
      },
      {
        id: 'existing-handles',
        title: 'Understand how existing handles behave',
        paragraphs: [
          'Make E Shop skips a product when its handle already exists. This helps avoid silently overwriting a catalog, but it also means the importer is not a bulk-update tool. If a sample product needs corrections, update it in the product editor and plan the remaining import around what has already been created.',
          'Do not delete working products merely to make a repeat import succeed. Check stock, images and any live references before deciding how to correct a problem. Keep a simple migration log showing the batch, source file, created handles and issues still to resolve. That record is useful when several people are preparing the store.',
        ],
      },
      {
        id: 'beyond-products',
        title: 'Finish the work a product CSV does not do',
        paragraphs: [
          'Recreate the storefront design, pages, navigation and any needed collections. Configure payment, shipping and tax settings. Customer accounts, historical orders and app workflows need their own migration plan; the product importer does not bring them across. Confirm specialist requirements before closing your source store.',
          'Map your important old URLs to the destination URLs and verify how redirects will be handled. Test checkout, notifications and fulfillment with representative products. Only change your domain after the new store has passed those checks. Keep access to the source records for the period your business requires.',
          'If you are still choosing a platform, first compare the capabilities and costs you need. A migration is easier to evaluate when success means a working buying and order process, rather than only a matching product count.',
        ],
        links: [
          { label: 'Full store migration checklist', href: '/switch' },
          { label: 'Compare Make E Shop with Shopify', href: '/shopify-alternative-india' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can product images be imported from CSV?',
        a: 'Yes. Make E Shop supports public image URLs in Image Src, with image position and alternative text. Download failures are reported, and the product may still be created. Check the import result and gallery.',
      },
      {
        q: 'Will importing the same handle update an existing product?',
        a: 'No. Existing handles are skipped. Use the product editor for corrections and inspect the reported results before importing another batch.',
      },
    ],
    related: [
      'product-page-seo-checklist',
      'start-online-store-india',
      'accept-upi-payments-website',
    ],
    cta: { label: 'Plan your complete store migration', href: '/switch' },
  },
  {
    slug: 'ecommerce-seo-checklist-india',
    title: 'Ecommerce SEO Checklist for Indian Online Stores',
    description:
      'A practical ecommerce SEO checklist for Indian stores: useful category and product pages, crawlable URLs, accurate metadata, internal links and measurement.',
    category: 'Search & content',
    photo: 'product-photography',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Ecommerce SEO starts with pages people can find, understand and use. Build a clear route from category to product, keep important information in crawlable page content, and measure search visits alongside orders and customer questions. No checklist can guarantee a ranking.',
    takeaways: [
      'Give each category and product page a distinct purpose and accurate details.',
      'Check indexability, canonical URLs, mobile usability and internal links before publishing.',
      'Use Search Console and store analytics to prioritize evidence-based improvements.',
    ],
    sections: [
      {
        id: 'search-intent',
        title: "Start with the shopper's question",
        paragraphs: [
          'List the questions customers ask before choosing your products: what the item is, which size or variant fits, what it costs, how it is delivered and what happens if it does not work for them. Group related products into collections that make those choices easier. A page for every keyword variation usually adds clutter rather than useful information.',
          'Use the language your customers use, but do not force the same phrase into every heading. A specific product name and complete product details help people decide whether a page matches their need. Include location or delivery coverage only where it is accurate and useful.',
        ],
        links: [{ label: 'Product page SEO checklist', href: '/blog/product-page-seo-checklist' }],
      },
      {
        id: 'page-content',
        title: 'Make category and product pages genuinely distinct',
        paragraphs: [
          'A category page should explain what belongs in the collection and help visitors compare relevant items. Product pages should describe the exact item, available variants, price, stock and practical details such as dimensions or care. Reusing the same short paragraph across many products leaves shoppers with unanswered questions.',
          'Write page titles and descriptions that summarize the page honestly. Keep the visible heading consistent with the search snippet, and avoid unsupported claims, repeated city lists or keyword strings. If a product changes, review its price, availability and description together.',
        ],
        checklist: [
          'Use one clear main heading.',
          'Describe the actual product or collection.',
          'Add original, useful images with descriptive alternative text.',
          'Link to relevant collections, guides and related products.',
        ],
      },
      {
        id: 'technical-checks',
        title: 'Check crawlability and URL consistency',
        paragraphs: [
          'Open important pages while signed out and confirm that their main content is available without an account or a client-side action. Check that the preferred URL is stable, the canonical points to that URL and internal links use it consistently. Plan redirects before changing a product handle that already has visitors or external links.',
          'Review robots rules and the XML sitemap after publishing. A sitemap can help search engines discover canonical pages, but it does not require them to index every URL. Keep search pages, carts and private customer pages out of the index while ensuring public products and collections are accessible.',
          'Use Google Search Console URL Inspection to check what Google can access and how it interprets a representative page. A successful test is evidence about that URL at that time, not a guarantee of ranking or inclusion.',
        ],
        links: [
          {
            label: 'Google Search Central: ecommerce SEO',
            href: 'https://developers.google.com/search/docs/specialty/ecommerce',
          },
        ],
      },
      {
        id: 'structured-data',
        title: 'Keep product data aligned with the visible page',
        paragraphs: [
          'Product structured data can help search engines interpret details such as price and availability. It should reflect the current product a visitor can see. Never add ratings, reviews, discounts or stock claims that you cannot verify, and do not expect structured data alone to improve a position.',
          'After a meaningful catalog change, inspect a sample product page, its canonical and its structured data. Check a product with variants as well as a simple product. Correct mismatches between the page and its machine-readable data before expanding the same change to the catalog.',
        ],
        links: [
          {
            label: 'Google: product data guidance',
            href: 'https://developers.google.com/search/docs/specialty/ecommerce/share-your-product-data-with-google',
          },
        ],
      },
      {
        id: 'measure-and-improve',
        title: 'Measure useful outcomes and improve one issue at a time',
        paragraphs: [
          'In Search Console, review impressions, clicks, queries and landing pages over a consistent period. Compare the search query with what the page actually offers. In store analytics, follow visits through product views, cart activity and completed orders, while respecting your privacy and consent requirements.',
          'Choose one change supported by evidence: clarify a title, complete missing product details, improve an internal link or resolve a crawl issue. Record the date and what changed, then allow enough time for search systems and customer behavior to be observed. Rankings vary and no provider can promise a fixed position.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How long does ecommerce SEO take to work?',
        a: 'There is no reliable fixed timeline. Crawling, competition, site history and the changes made all affect what happens. Track discovery and relevant visits over time instead of relying on a guaranteed date.',
      },
      {
        q: 'Should I create a separate page for every keyword?',
        a: 'No. Create a page when it serves a distinct shopper need and offers useful information. Near-duplicate pages can make navigation harder and do not guarantee additional visibility.',
      },
    ],
    related: [
      'product-page-seo-checklist',
      'answer-engine-optimization-ecommerce',
      'ecommerce-sxo-checklist-store-experience',
    ],
    cta: { label: 'Improve your product catalog', href: '/guides/add-products' },
  },
  {
    slug: 'answer-engine-optimization-ecommerce',
    title: 'AEO, GEO and AI Search for Ecommerce: A Useful Content Guide',
    description:
      'Make ecommerce content easier to understand in search and AI answers with clear explanations, verifiable product facts, crawlable pages and useful citations.',
    category: 'Search & content',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Answer engine optimization (AEO), generative engine optimization (GEO) and AI search optimization all begin with clear, trustworthy information on accessible pages. Explain products directly, support claims with evidence and keep facts consistent. There is no special markup or prompt that guarantees an AI citation.',
    takeaways: [
      'Answer real customer questions in concise, visible page content.',
      'Use original, verifiable product and business facts consistently across the site.',
      'Treat crawl access, structured data and llms.txt as supporting details, not ranking switches.',
    ],
    sections: [
      {
        id: 'what-aeo-means',
        title: 'AEO and GEO are content practices, not ranking guarantees',
        paragraphs: [
          'AEO usually refers to making a page useful for direct-answer experiences; GEO describes improving the chance that generative systems can understand and use a source. The terms overlap, and platforms do not share one universal ranking formula. Treat them as a reminder to make your content clear, factual and easy to verify.',
          'Search and AI systems decide what to crawl, summarize, cite or display. No schema type, AI file or agency can guarantee that your store appears in a particular answer. Focus on content that helps customers even when no answer engine sends a visit.',
        ],
      },
      {
        id: 'answer-first',
        title: 'Put a direct answer next to the question',
        paragraphs: [
          'Collect real questions from support conversations, product reviews you are allowed to use, and search queries. Write a short answer first, then explain the conditions, exceptions and steps that make it accurate. For example, a payment guide should distinguish gateway approval, a confirmed payment and a later bank settlement.',
          'Use descriptive headings, short paragraphs and lists where they make a process easier to follow. Keep important answers in the rendered page, not only inside an image, a script that requires an interaction or a private admin. A clean markdown copy can be a helpful alternate format, but the canonical page remains the source.',
        ],
        links: [
          { label: 'Read the UPI payment setup guide', href: '/blog/accept-upi-payments-website' },
        ],
      },
      {
        id: 'evidence-and-consistency',
        title: 'Make facts specific, attributable and consistent',
        paragraphs: [
          'Separate a product fact from an opinion or a promise. State measurable details such as dimensions, material, compatibility, price and delivery limits only when they have been checked. If a claim depends on a provider, plan or location, name that condition and link to a current source where appropriate.',
          'Keep information consistent across the product page, structured data, feeds and support documentation. Do not invent customer stories, ratings, certifications, market statistics or expert authors to make a page sound authoritative. Correct outdated content when product behavior changes and show an updated date only after a substantive review.',
        ],
      },
      {
        id: 'technical-access',
        title: 'Keep public information accessible to crawlers',
        paragraphs: [
          'Check that public pages return successfully, use a stable canonical URL and are not accidentally blocked by robots rules or a password wall. Link important guides from relevant product, collection and navigation pages. An XML sitemap helps discovery, while an RSS feed can help readers follow new articles.',
          'A llms.txt file is an optional navigation summary for AI tools; it is not an indexing requirement. Structured data should describe visible, accurate content. Neither one substitutes for good pages, internal links or normal search verification.',
        ],
        links: [
          {
            label: 'Google: AI features and your website',
            href: 'https://developers.google.com/search/docs/appearance/ai-features',
          },
        ],
      },
      {
        id: 'evaluate-results',
        title: 'Evaluate visibility without chasing invented metrics',
        paragraphs: [
          'Monitor search impressions, clicks, queries and landing pages in the tools available to your business. If AI referrals or citations matter to you, record what you can actually observe and identify the source. A manually repeated prompt is not a stable measure of market share because answers can vary by query, person, location and time.',
          'Use customer outcomes too: did the guide reduce repeated questions, help a shopper choose the right variant or explain a checkout issue? Improve content when evidence shows a real need. Do not rewrite pages just to add fashionable acronyms or claim "AI optimized" status.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need separate content for AEO, GEO and SEO?',
        a: 'Usually not. One accurate, accessible page that answers a specific question can support people and multiple discovery systems. Make a separate page only when the audience need is meaningfully different.',
      },
      {
        q: 'Will llms.txt make AI systems cite my store?',
        a: 'No. It is an optional navigation aid, not a citation or indexing guarantee. Keep essential information available in crawlable pages and use normal search tools to review discovery.',
      },
    ],
    related: [
      'ecommerce-seo-checklist-india',
      'product-page-seo-checklist',
      'ecommerce-sxo-checklist-store-experience',
    ],
    cta: { label: 'Explore Make E Shop guides', href: '/guides' },
  },
  {
    slug: 'ecommerce-sxo-checklist-store-experience',
    title: 'Ecommerce SXO: A Store Experience Checklist That Helps People Buy',
    description:
      'Improve search experience optimization for ecommerce with clear navigation, useful product information, mobile-friendly pages and a checkout customers can understand.',
    category: 'Store experience',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Search experience optimization (SXO) connects discovery with the experience after a visitor lands. Help people confirm they are in the right place, compare products, understand delivery and complete a purchase without avoidable friction. A better experience supports customers; it does not guarantee a search position.',
    takeaways: [
      'Make the page match the promise in its search title and description.',
      'Prioritize mobile reading, product clarity, navigation and checkout feedback.',
      'Measure task completion and customer questions, not just page views.',
    ],
    sections: [
      {
        id: 'match-the-visit',
        title: 'Match the landing page to the reason for the visit',
        paragraphs: [
          'A visitor who searched for a particular product should arrive at that product, not a generic homepage. Keep the page title, heading, product details and imagery consistent with the search result and any campaign that linked to it. Remove outdated offers and unavailable choices from prominent messaging.',
          'Give each page one clear next step. Category pages should help people browse; product pages should help them decide; guides should explain a task and link to the next relevant action. Internal links are most useful when their destination is clear from the link text.',
        ],
      },
      {
        id: 'mobile-and-reading',
        title: 'Make key information easy to read on a phone',
        paragraphs: [
          'Check the page at a narrow viewport and with a real device when possible. Confirm that text is readable without zooming, controls are not obscured, images show the product accurately and the page does not scroll sideways unexpectedly. Test the longest product name and the largest option set in your catalog.',
          'Use performance data from real visitors when available. Large images, third-party scripts and custom fonts can affect loading and interaction, but a local preview is not a field performance score. Optimize the largest useful content first and avoid removing features customers rely on without testing the trade-off.',
        ],
      },
      {
        id: 'product-decision',
        title: 'Answer buying questions before checkout',
        paragraphs: [
          'Show the price, available variants, stock state and the information needed to choose the right item. Explain dimensions, contents, compatibility, care or ingredients as relevant. Put delivery expectations, charges and return terms where a shopper can find them before confirming an order.',
          'Use customer support questions to find gaps. If people repeatedly ask whether an item fits, add precise measurements. If they ask when it will arrive, explain dispatch time separately from carrier delivery estimates. Avoid vague assurance badges or claims that you cannot substantiate.',
        ],
        links: [{ label: 'Product page SEO checklist', href: '/blog/product-page-seo-checklist' }],
      },
      {
        id: 'checkout-feedback',
        title: 'Make checkout states and errors understandable',
        paragraphs: [
          'Review the complete purchase flow on mobile, including a successful payment, a cancelled attempt and an invalid address or discount. The interface should explain what happened and what the customer can do next. Never tell a shopper to pay again before checking whether an earlier attempt is still pending.',
          'Keep payment choices, total charges and required fields clear. If cash on delivery is available only in certain areas or under certain conditions, explain the rule before the customer reaches the final step. Test order confirmation and support links as part of the same journey.',
        ],
        links: [{ label: 'Explore checkout features', href: '/features/checkout' }],
      },
      {
        id: 'measure-experience',
        title: 'Measure whether the experience improved',
        paragraphs: [
          'Choose a task to measure: finding a product, selecting a variant, understanding delivery or completing checkout. Compare completion and abandonment over a consistent period, and look at support contacts or customer feedback for context. A higher conversion rate is not useful if refunds, failed deliveries or customer confusion also rise.',
          'Change one major friction point at a time and note what changed. Check results on different devices and for the relevant customer group. Keep the page fast and accessible while preserving the information shoppers need to make an informed decision.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is SXO a separate replacement for SEO?',
        a: 'No. SXO describes connecting search discovery with a useful on-site experience. Technical accessibility and relevant content still matter, as do the needs of visitors after they arrive.',
      },
      {
        q: 'Does a better store experience guarantee higher rankings?',
        a: 'No. Search rankings depend on many systems and competing pages. A clearer experience is valuable for visitors, but it cannot promise a particular position or conversion rate.',
      },
    ],
    related: [
      'ecommerce-seo-checklist-india',
      'answer-engine-optimization-ecommerce',
      'start-online-store-india',
    ],
    cta: { label: 'Browse Make E Shop templates', href: '/templates' },
  },
];

export function findMarketingArticle(slug: string): MarketingArticle | undefined {
  return MARKETING_ARTICLES.find((article) => article.slug === slug);
}

/** Shared between the visible reading estimate and structured article data. */
export function articleWordCount(article: MarketingArticle): number {
  const text = [
    article.summary,
    ...article.takeaways,
    ...article.sections.flatMap((section) => [
      section.title,
      ...section.paragraphs,
      ...(section.checklist ?? []),
      ...(section.table
        ? [section.table.caption, ...section.table.columns, ...section.table.rows.flat()]
        : []),
    ]),
    ...article.faqs.flatMap((faq) => [faq.q, faq.a]),
  ].join(' ');
  return text.trim().split(/\s+/).length;
}

export function articleReadingMinutes(article: MarketingArticle): number {
  return Math.max(1, Math.ceil(articleWordCount(article) / 220));
}

// Plan numbers ({{trial}}, {{std.price}}, …) follow the live plans; see plan-facts.ts.
livePlanText(MARKETING_ARTICLES);
