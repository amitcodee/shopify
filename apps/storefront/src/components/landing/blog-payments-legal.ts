import type { MarketingArticle } from './blog-data';

const RELEASE_DATE = '2026-12-07T09:00:00+05:30';

export const PAYMENTS_LEGAL_ARTICLES: MarketingArticle[] = [
  {
    slug: 'upi-autopay-subscription-ecommerce',
    title: 'UPI AutoPay for Ecommerce Subscriptions in India',
    description:
      'Set up UPI AutoPay for recurring payments on your Indian online store. Covers how it works, customer experience and integration options.',
    category: 'Payments',
    photo: 'card-payment',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'UPI AutoPay lets customers authorize recurring payments through UPI apps. This guide covers how it works, its limitations and how Indian ecommerce stores can use it for subscriptions.',
    takeaways: [
      'UPI AutoPay allows recurring charges up to Rs 1 lakh per transaction with customer-set limits.',
      'Customers must approve the mandate through their UPI app  --  this protects against unauthorized charges.',
      'Subscription boxes, replenishment products and membership plans are ideal use cases.',
    ],
    sections: [
      {
        id: 'how-it-works',
        title: 'How UPI AutoPay works',
        paragraphs: [
          'UPI AutoPay (also called UPI Mandate) lets a customer authorize a merchant to debit a specified amount at regular intervals. The customer sets up the mandate through their UPI app (Google Pay, PhonePe, Paytm, BHIM), approving the merchant, amount, frequency and duration. The merchant can then charge the customer automatically on the scheduled dates.',
          'For amounts under Rs 15,000, the debit happens automatically without requiring the customer to approve each transaction. For amounts above Rs 15,000 (up to Rs 1 lakh), the customer receives a notification and must approve each debit. This two-tier system balances convenience with security.',
        ],
      },
      {
        id: 'ecommerce-use-cases',
        title: 'Use cases for Indian ecommerce',
        paragraphs: [
          'Subscription boxes (monthly curated products), replenishment products (coffee, pet food, supplements), membership plans (premium access, free shipping clubs) and installment payments for high-value products all benefit from UPI AutoPay. The key advantage: Indian customers are comfortable with UPI and already have UPI apps installed.',
          'Compared to card-based recurring payments, UPI AutoPay has higher setup success rates in India because more customers have UPI than credit cards. The mandate creation process is familiar and trust is higher since the customer controls the mandate through their own UPI app.',
        ],
      },
      {
        id: 'integration',
        title: 'Setting up UPI AutoPay for your store',
        paragraphs: [
          'UPI AutoPay is available through payment gateways like Razorpay, Cashfree and PayU. You need a subscription or recurring payment module in your gateway account. The gateway handles mandate creation, scheduling and payment collection  --  your store triggers the subscription and receives webhooks for each payment.',
          'Display the UPI AutoPay option clearly during subscription checkout. Explain how the mandate works: "You will approve a monthly charge of Rs X through your UPI app. You can cancel anytime from your UPI app." Transparency about the process increases mandate approval rates.',
        ],
      },
      {
        id: 'managing-failures',
        title: 'Handling payment failures and cancellations',
        paragraphs: [
          'UPI AutoPay mandates can fail due to insufficient balance, expired mandates or customer revocation. Set up automatic retry logic: retry once after 24 hours, then after 48 hours. If all retries fail, notify the customer via WhatsApp and email with a link to update their payment method.',
          'Make cancellation easy and transparent. Customers should be able to cancel subscriptions from their account page. Difficult cancellation processes damage trust and can lead to payment disputes. Indian consumer protection rules require clear cancellation mechanisms for subscription services.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the maximum amount for UPI AutoPay?',
        a: 'Up to Rs 1 lakh per transaction. Amounts under Rs 15,000 are debited automatically. Above Rs 15,000, the customer must approve each debit via their UPI app.',
      },
      {
        q: 'Can customers cancel UPI AutoPay mandates?',
        a: 'Yes. Customers can cancel mandates directly from their UPI app at any time. Your store should also provide a cancellation option. Cancelled mandates stop future debits immediately.',
      },
      {
        q: 'Which payment gateways support UPI AutoPay?',
        a: "Razorpay, Cashfree and PayU support UPI AutoPay mandates. Each has different pricing and integration complexity. Check your gateway's recurring payment documentation for setup instructions.",
      },
    ],
    related: [
      'accept-upi-payments-website',
      'best-payment-gateway-ecommerce-india',
      'checkout-optimization-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'gst-invoicing-ecommerce-guide',
    title: 'GST Invoicing for Indian Online Stores: A Complete Guide',
    description:
      'Create GST-compliant invoices for your online store. Covers mandatory fields, HSN codes, e-invoicing thresholds and credit note handling.',
    category: 'Finance',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'GST invoicing is mandatory for every online sale in India above the threshold. This guide covers invoice formats, mandatory fields, HSN codes and filing preparation.',
    takeaways: [
      'Every online sale needs a GST-compliant invoice with 16 mandatory fields.',
      'Use correct HSN/SAC codes  --  wrong codes cause input tax credit rejection for B2B buyers.',
      'E-invoicing is mandatory for businesses with turnover above Rs 5 crore.',
    ],
    sections: [
      {
        id: 'mandatory-fields',
        title: 'Mandatory fields on a GST invoice',
        paragraphs: [
          'A GST tax invoice must contain: invoice number (sequential, unique per financial year), invoice date, supplier name and GSTIN, recipient name and GSTIN (for B2B), place of supply, HSN/SAC code, description of goods, quantity and unit, taxable value, GST rate and amount (CGST+SGST for intra-state, IGST for inter-state), total value and signature or digital signature.',
          "For B2C sales (most ecommerce), the buyer's GSTIN is not required, but all other fields are mandatory. For B2B sales, both GSTINs must appear. If you sell to customers in a different state, charge IGST; if same state, charge CGST+SGST at equal rates. Your store should handle this automatically based on the delivery address.",
        ],
      },
      {
        id: 'hsn-codes',
        title: 'Getting HSN and SAC codes right',
        paragraphs: [
          'HSN (Harmonised System of Nomenclature) codes classify your products for GST purposes. Using the wrong HSN code can result in incorrect tax rates and rejection of input tax credit claims by your B2B buyers. Look up HSN codes on the CBIC website or GST portal.',
          "Common ecommerce HSN codes: 6109 (t-shirts and vests), 6204 (women's suits and dresses), 7117 (imitation jewellery), 7113 (articles of jewellery of precious metal), 0409 (honey), 2101 (coffee and tea extracts). Configure these in your store's product settings so invoices generate with correct codes automatically.",
        ],
      },
      {
        id: 'credit-notes',
        title: 'Handling returns and credit notes',
        paragraphs: [
          'When a customer returns a product, issue a credit note linked to the original invoice. The credit note must reference the original invoice number, state the reason for the credit, and show the GST reversal. This adjustment appears in your GSTR-1 filing and reduces your tax liability for that period.',
          'Process credit notes promptly  --  there is a time limit for issuing credit notes under GST (earlier of September 30 of the next financial year or the date of annual return filing). Delayed credit notes cannot be adjusted, resulting in excess tax payment.',
        ],
      },
      {
        id: 'filing-preparation',
        title: 'Preparing invoices for GST filing',
        paragraphs: [
          'Your store generates invoices for each order. At month-end or quarter-end, compile these for GSTR-1 (outward supplies). Categorize by: B2B (invoices with buyer GSTIN), B2C large (inter-state sales above Rs 2.5 lakh), B2C small (all other B2C sales), and credit notes/debit notes.',
          "Make E Shop's GST invoicing feature generates compliant invoices automatically with proper categorization for GSTR-1 preparation. Review the compilation with your accountant before filing. Ensure your bank statements reconcile with your invoice totals  --  discrepancies from payment gateway fees, refunds and chargebacks need proper accounting entries.",
        ],
      },
    ],
    faqs: [
      {
        q: 'Is GST invoicing mandatory for online sales in India?',
        a: 'Yes, if your turnover exceeds Rs 20 lakh (Rs 10 lakh for special category states). Below this threshold, you can operate without GST registration, but most ecommerce platforms and payment gateways require GST registration regardless.',
      },
      {
        q: 'What is the difference between CGST, SGST and IGST?',
        a: 'For sales within the same state: charge CGST (Central) + SGST (State) at equal rates (e.g., 9% + 9% = 18%). For inter-state sales: charge IGST at the combined rate (e.g., 18%). The delivery address determines which applies.',
      },
      {
        q: 'Do I need e-invoicing for my online store?',
        a: 'E-invoicing is mandatory for businesses with annual turnover above Rs 5 crore. If your turnover is below this, standard GST invoicing is sufficient. The threshold has been progressively lowered, so check the current requirement.',
      },
    ],
    related: [
      'gst-registration-online-selling-india',
      'ecommerce-accounting-india-basics',
      'ecommerce-tax-filing-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'ecommerce-legal-requirements-india',
    title: 'Legal Requirements for Selling Online in India: What You Must Know',
    description:
      'Understand the legal requirements for starting and running an online store in India. Covers business registration, ecommerce rules, consumer protection and data privacy.',
    category: 'Legal',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Indian law requires specific registrations, disclosures and protections for online sellers. This guide covers the legal essentials every ecommerce business in India must comply with.',
    takeaways: [
      'GST registration, business entity registration and IT Act compliance are the baseline legal requirements.',
      'The Consumer Protection (E-Commerce) Rules 2020 mandate specific disclosures on your store.',
      'Display seller information, return policy, grievance officer details and pricing inclusivity clearly.',
    ],
    sections: [
      {
        id: 'business-registration',
        title: 'Business registration options',
        paragraphs: [
          'Register your business before selling online. Options: Sole Proprietorship (simplest, no separate legal entity), Partnership, LLP (Limited Liability Partnership  --  protects personal assets, relatively simple compliance), or Private Limited Company (best for raising investment, most compliance requirements).',
          'Most small ecommerce businesses start as sole proprietorship or LLP. Register your business name, obtain PAN for the entity, and open a business bank account. If you plan to raise external funding, start as a private limited company from the beginning  --  converting later is expensive and time-consuming.',
        ],
      },
      {
        id: 'ecommerce-rules',
        title: 'Consumer Protection (E-Commerce) Rules 2020',
        paragraphs: [
          'These rules mandate that every ecommerce entity must display: legal name of the business, registered address, contact details (phone, email), seller information for each product (if marketplace model), total price inclusive of all charges, return/refund/exchange policy, payment methods available, grievance officer name and contact details, and estimated delivery timelines.',
          'You must not manipulate prices to show fake discounts ("original price Rs 2000, now Rs 500" when the product was never sold at Rs 2000). Product descriptions must be accurate and not misleading. Consumers have the right to cancel orders and receive refunds within a reasonable time.',
        ],
      },
      {
        id: 'data-privacy',
        title: 'Data protection and privacy',
        paragraphs: [
          'The Digital Personal Data Protection Act 2023 (DPDPA) requires you to: obtain consent before collecting personal data, use data only for stated purposes, provide customers the right to access and delete their data, implement reasonable security measures, and report data breaches to the Data Protection Board.',
          'Create a privacy policy that clearly states what data you collect, why, how you store it, who you share it with and how customers can exercise their rights. Display this policy on your store and obtain consent at checkout. Email marketing requires explicit opt-in under Indian law.',
        ],
      },
      {
        id: 'ongoing-compliance',
        title: 'Ongoing compliance requirements',
        paragraphs: [
          'File GST returns monthly or quarterly. File income tax returns annually. Maintain books of accounts for 6 years. If registered as a company or LLP, file annual returns with the MCA (Ministry of Corporate Affairs). Renew FSSAI license before expiry if selling food products.',
          'Appoint a grievance officer (can be yourself for small businesses) and display their name and contact on your store. Respond to consumer grievances within 48 hours as per the E-Commerce Rules. Keep records of all customer communications related to complaints for at least one year.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What registrations do I need to sell online in India?',
        a: 'At minimum: business registration (sole proprietorship, LLP or company), GST registration (if turnover exceeds threshold), PAN, and business bank account. Depending on your products: FSSAI (food), Drug License (cosmetics/medicines), BIS (electronics), Import-Export Code (international trade).',
      },
      {
        q: 'Do I need a company to sell online in India?',
        a: 'No. You can start as a sole proprietorship with just a PAN and GST registration. An LLP offers liability protection with moderate compliance. A private limited company is recommended only if you plan to raise investment or scale significantly.',
      },
      {
        q: 'What are the penalties for non-compliance with ecommerce rules?',
        a: 'Penalties under the Consumer Protection Act can go up to Rs 10 lakh for first offense and Rs 50 lakh for subsequent offenses. Non-compliance with GST can result in penalties of Rs 10,000 or the tax amount, whichever is higher. DPDPA violations can result in penalties up to Rs 250 crore.',
      },
    ],
    related: [
      'gst-registration-online-selling-india',
      'consumer-protection-ecommerce-india',
      'terms-conditions-privacy-policy-store',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'pricing-strategy-ecommerce-india',
    title: 'Pricing Strategy for Indian Online Stores: Beyond Cost-Plus',
    description:
      'Set prices that maximize profit and competitiveness. Covers pricing models, psychological pricing, discounting strategy and Indian market considerations.',
    category: 'Finance',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Pricing is the most powerful profit lever in ecommerce. This guide covers pricing strategies beyond simple cost-plus markup for Indian online stores.',
    takeaways: [
      'Pricing should be based on perceived value, not just cost  --  identical products at different prices sell differently.',
      'Psychological pricing (Rs 999 vs Rs 1000) consistently increases conversion rates by 5-15%.',
      'Discounting without strategy erodes margins and trains customers to wait for sales.',
    ],
    sections: [
      {
        id: 'pricing-models',
        title: 'Pricing models for ecommerce',
        paragraphs: [
          'Cost-plus pricing (cost + fixed margin) is the simplest but often leaves money on the table. If your product costs Rs 200 and you add 50% margin, you sell at Rs 300. But if customers perceive the value at Rs 500, you are giving away Rs 200 of potential profit.',
          'Value-based pricing sets prices based on perceived customer value. A handmade product, a premium brand or a unique design can command prices well above cost-plus markup. Competitive pricing matches or undercuts similar products  --  useful for commodity products where differentiation is hard. Most stores should use a mix: value-based for unique products, competitive for common ones.',
        ],
      },
      {
        id: 'psychological-pricing',
        title: 'Psychological pricing tactics',
        paragraphs: [
          'Charm pricing (Rs 999 vs Rs 1000, Rs 1499 vs Rs 1500) consistently increases sales. The left digit effect makes Rs 999 feel significantly cheaper than Rs 1000. Use charm pricing for products where price sensitivity is high.',
          'Anchor pricing shows the original or MRP price alongside your selling price: "MRP Rs 2000 | Our Price Rs 1299." The higher anchor makes the selling price feel like a deal. Bundle pricing ("2 for Rs 999" when individual price is Rs 599) increases average order value. Free shipping thresholds act as price anchors that increase order size.',
        ],
      },
      {
        id: 'discounting-strategy',
        title: 'Smart discounting without margin erosion',
        paragraphs: [
          'Never discount without a reason and an end date. "Flat 20% off everything" with no context trains customers to wait for the next sale. Instead, use targeted discounts: first-purchase discount to acquire customers, bundle discounts to increase order value, festive discounts tied to specific occasions.',
          'If you must run a sale, limit it to specific products, categories or time periods. Use discount caps (up to Rs 300 off) rather than unlimited percentages. Track discount impact: if a 20% discount increases volume by less than 25%, it is reducing total profit. Some products are better left at full price with added value (free shipping, gift wrapping) instead.',
        ],
      },
      {
        id: 'indian-market',
        title: 'Pricing considerations for the Indian market',
        paragraphs: [
          'Indian shoppers are extremely price-aware and compare across platforms. Ensure your pricing includes all taxes and delivery charges  --  hidden fees cause 55% of checkout abandonments. Display "inclusive of all taxes" prominently.',
          'Consider regional purchasing power: a product priced for Mumbai consumers may be expensive for tier 3 city buyers. Offer different sizes or quantities at different price points to serve various budgets. The Rs 99-199, Rs 299-499, Rs 499-999 and Rs 999-1999 price bands each have distinct buyer psychology in Indian ecommerce.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How do I decide the right price for my products?',
        a: 'Start with your costs (product, packaging, shipping, gateway fees) to find your floor price. Research competitor pricing for similar products. Then adjust based on your perceived value: brand strength, product uniqueness, quality and customer experience. Test different price points and measure conversion rates.',
      },
      {
        q: 'Should I match Amazon and Flipkart prices?',
        a: 'Not necessarily. Marketplaces compete on price; independent stores compete on experience, curation and brand. If your product is unique, price based on value. If it is a commodity also sold on marketplaces, you need to either match prices or offer compelling added value (better service, faster delivery, better packaging).',
      },
      {
        q: 'Is free shipping better than lower product prices?',
        a: 'Generally yes. "Rs 599 + Free Shipping" converts better than "Rs 499 + Rs 100 Shipping" even though the total is the same. Free shipping removes a known friction point. Use a minimum order threshold for free shipping to increase average order value.',
      },
    ],
    related: [
      'online-store-cost-india',
      'profit-margins-ecommerce-india',
      'checkout-optimization-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'profit-margins-ecommerce-india',
    title: 'Understanding and Improving Profit Margins for Indian Online Stores',
    description:
      'Calculate, track and improve your ecommerce profit margins. Covers gross margin, net margin, hidden costs and optimization strategies for Indian stores.',
    category: 'Finance',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Revenue is vanity, profit is sanity. This guide helps Indian ecommerce store owners understand their true margins and identify opportunities to improve profitability.',
    takeaways: [
      'Most Indian ecommerce stores overestimate their margins by ignoring returns, gateway fees and marketing costs.',
      'Healthy ecommerce net margins are 10-20%  --  if yours is below 10%, identify and fix the leaks.',
      'Improving margins by 5% has a bigger profit impact than increasing revenue by 20% at current margins.',
    ],
    sections: [
      {
        id: 'understanding-margins',
        title: 'Gross margin vs net margin explained',
        paragraphs: [
          'Gross margin = (Revenue - Cost of Goods Sold) / Revenue. COGS includes product cost, packaging and shipping. If you sell a product for Rs 1000 that costs Rs 400 (product) + Rs 30 (packaging) + Rs 70 (shipping), your gross margin is 50%.',
          'Net margin = (Revenue - All Costs) / Revenue. All costs include COGS plus: payment gateway fees (2-3%), platform subscription, marketing spend, software tools, rent, salaries, returns processing, and taxes. That 50% gross margin often becomes 15-25% net margin after all costs. Many store owners are shocked when they calculate true net margins for the first time.',
        ],
      },
      {
        id: 'hidden-costs',
        title: 'Hidden costs that eat your margins',
        paragraphs: [
          'Payment gateway fees: 2-3% of every transaction adds up. On Rs 10 lakh monthly revenue, that is Rs 20,000-30,000. COD handling costs (Rs 20-40 per order) plus RTO costs (forward + return shipping for undelivered orders) for COD returns. Returns processing: forward shipping, return shipping, inspection labor, restocking or write-off.',
          'Marketing costs that are not tracked per order: Rs 50,000 monthly ad spend on 500 orders means Rs 100 marketing cost per order. Packaging upgrades, free gifts, discounts applied, and customer service time per order all reduce actual margins. Build a detailed per-order cost model to see your true margins.',
        ],
      },
      {
        id: 'improving-margins',
        title: 'Strategies to improve margins',
        paragraphs: [
          'Increase average order value: bundles, cross-sells, free shipping thresholds. A customer buying 2 items in one order has lower per-order costs (single shipping, single packing, single gateway transaction) than two separate orders.',
          'Reduce COGS through better supplier negotiation at higher volumes. Reduce shipping costs by negotiating with couriers or using aggregators. Reduce return rates through better product descriptions, photos and size guides. Reduce COD percentage by offering incentives for prepaid orders (extra 5% discount for online payment).',
          'Raise prices strategically: test a 5-10% price increase on products with strong demand. If conversion rate drops less than 5-10%, the price increase improves profitability. Many Indian stores underprice because they fear competition, but the right audience pays for quality and experience.',
        ],
      },
      {
        id: 'tracking-margins',
        title: 'Tracking margins consistently',
        paragraphs: [
          'Calculate gross and net margins monthly. Break down by product category to identify which products actually make money. Some of your bestsellers might have the worst margins. Some slow sellers might be your most profitable.',
          'Create a simple dashboard tracking: revenue, COGS, gross margin, marketing spend, gateway fees, shipping costs, return costs, overhead and net margin. Review monthly with trends. If net margin is declining while revenue grows, you are scaling an unprofitable model.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is a good profit margin for Indian ecommerce?',
        a: 'Gross margins of 40-60% and net margins of 10-20% are healthy for most Indian ecommerce categories. Fashion typically has higher gross margins (50-70%) but also higher return rates. Electronics have lower margins (15-30%) but lower return rates.',
      },
      {
        q: 'Why am I making sales but not profit?',
        a: 'Common reasons: underpricing (not accounting for all costs), high return rates eating into margins, excessive discounting, high marketing spend per order, COD RTO costs, and overhead growing faster than revenue. Calculate your true per-order cost to find the specific leak.',
      },
      {
        q: 'How do I reduce payment gateway fees?',
        a: 'Negotiate rates at higher volumes (most gateways offer reduced rates above Rs 5 lakh monthly). Encourage UPI payments which have lower fees than card payments. Consider using COD strategically for price-sensitive segments despite its own costs.',
      },
    ],
    related: [
      'ecommerce-accounting-india-basics',
      'pricing-strategy-ecommerce-india',
      'online-store-cost-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'payment-reconciliation-online-store',
    title: 'Payment Reconciliation for Indian Online Stores',
    description:
      'Reconcile payments from multiple gateways, COD and refunds. A practical guide for Indian ecommerce store owners.',
    category: 'Finance',
    photo: 'card-payment',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Money in does not always match money expected. This guide covers payment reconciliation for Indian ecommerce stores handling multiple payment methods.',
    takeaways: [
      'Reconcile payment gateway settlements with order data weekly  --  not monthly.',
      'Track COD remittances separately from online payments. Courier delays in remittance are common.',
      'Every rupee difference needs investigation  --  small discrepancies compound into serious problems.',
    ],
    sections: [
      {
        id: 'why-reconcile',
        title: 'Why payment reconciliation matters',
        paragraphs: [
          'Your order management shows Rs 5,00,000 in sales this month. Your bank account received Rs 4,65,000. Where did Rs 35,000 go? Payment gateway fees, refunds, chargebacks, COD remittance delays and settlement timing differences all create gaps between expected and received amounts.',
          'Without regular reconciliation, these gaps become invisible losses. A refund you processed but that the gateway did not return, a COD shipment delivered but the courier did not remit payment, a chargeback you did not dispute  --  these add up to significant revenue leaks.',
        ],
      },
      {
        id: 'online-payments',
        title: 'Reconciling online payment settlements',
        paragraphs: [
          'Payment gateways settle net amounts: order amount minus gateway fee. A Rs 1000 order with 2% gateway fee settles as Rs 980. Download settlement reports from your gateway dashboard and match each settlement to your orders. Flag: orders with no corresponding settlement, settlements with wrong amounts, and duplicate settlements.',
          'Most gateways settle in T+2 to T+3 business days. Settlements on weekends and bank holidays get pushed to the next business day. This timing difference means your monthly bank statement will not match your monthly order data exactly  --  the last 2-3 days of each month settle in the next month.',
        ],
      },
      {
        id: 'cod-reconciliation',
        title: 'Reconciling COD remittances',
        paragraphs: [
          'COD reconciliation is more complex. The courier collects cash from the customer, holds it for the remittance cycle (T+2 to T+7 depending on courier), deducts shipping charges and COD fees, and remits the net amount. Track each COD shipment through: dispatch, delivery confirmation, remittance initiation and bank credit.',
          'Common COD issues: delivered but not remitted (courier delay or error), remitted wrong amount (incorrect deductions), and "delivered" but customer claims non-delivery (dispute). Reconcile COD weekly and raise discrepancies with courier partners within their dispute window (usually 7-15 days).',
        ],
      },
      {
        id: 'refunds-chargebacks',
        title: 'Tracking refunds and chargebacks',
        paragraphs: [
          'Maintain a refund register: order number, refund amount, refund date initiated, expected processing time, and date refund was confirmed by the gateway. Follow up on refunds that have not processed within the expected timeline (3-7 business days for most gateways).',
          'Chargebacks are payment disputes initiated by the customer through their bank. You receive a chargeback notification with a response window (usually 7-15 days). Respond with order confirmation, delivery proof and communication records. Uncontested chargebacks are automatic losses.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How often should I reconcile payments?',
        a: 'Weekly for online payment settlements and COD remittances. Daily if you process more than 50 orders per day. Monthly reconciliation is too infrequent  --  by the time you discover discrepancies, dispute windows may have closed.',
      },
      {
        q: 'What tools can I use for payment reconciliation?',
        a: "Your store's order data plus payment gateway settlement reports are the primary inputs. Use a spreadsheet to match settlements to orders. For higher volumes, tools like Zoho Books, ClearTax or dedicated reconciliation software automate the matching process.",
      },
      {
        q: 'What do I do if a COD remittance is missing?',
        a: "Check the courier tracking to confirm delivery. Cross-reference with the courier's COD remittance report. If delivery is confirmed but remittance is missing, raise a ticket with the courier partner within their dispute window. Keep delivery confirmation screenshots as evidence.",
      },
    ],
    related: [
      'best-payment-gateway-ecommerce-india',
      'ecommerce-accounting-india-basics',
      'cod-orders-rto-checklist',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'ecommerce-tax-filing-india',
    title: 'Tax Filing Guide for Indian Online Store Owners',
    description:
      'Navigate GST returns and income tax filing for your Indian ecommerce business. Covers GSTR-1, GSTR-3B, ITR and common mistakes to avoid.',
    category: 'Finance',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Tax compliance is non-negotiable for Indian online businesses. This guide covers the tax filing calendar, return types and common mistakes for ecommerce store owners.',
    takeaways: [
      'File GSTR-1 (sales) by the 11th and GSTR-3B (summary) by the 20th of each month.',
      'Claim input tax credit on all business purchases  --  packaging, shipping, software, marketing.',
      'Work with a CA who understands ecommerce  --  the nuances of gateway fees, returns and multi-state selling require specialized knowledge.',
    ],
    sections: [
      {
        id: 'gst-filing',
        title: 'GST return filing calendar',
        paragraphs: [
          'Monthly filers: GSTR-1 (outward supplies details) by the 11th of the following month. GSTR-3B (summary return with tax payment) by the 20th. QRMP scheme (quarterly filing for turnover under Rs 5 crore): GSTR-1 quarterly by the 13th of the month following the quarter, with monthly invoice furnishing (IFF) for B2B invoices.',
          'Annual return GSTR-9 is due by December 31 of the following year. If turnover exceeds Rs 2 crore, GSTR-9C (reconciliation statement) is also required. Late filing penalties are Rs 50 per day (Rs 20 for nil returns) up to a maximum of 0.25% of turnover.',
        ],
      },
      {
        id: 'income-tax',
        title: 'Income tax for ecommerce businesses',
        paragraphs: [
          'Sole proprietors file ITR-3 or ITR-4 (presumptive taxation). Partnerships and LLPs file ITR-5. Companies file ITR-6. Due dates: July 31 for non-audit cases, October 31 for audit cases (companies and businesses with turnover above Rs 1 crore).',
          'If your ecommerce turnover exceeds Rs 1 crore (Rs 10 crore if 95% of transactions are digital), tax audit under Section 44AB is required. This is relevant for growing stores. Plan for it  --  a tax audit costs Rs 15,000-50,000 but non-compliance penalties are higher.',
        ],
      },
      {
        id: 'input-tax-credit',
        title: 'Claiming input tax credit',
        paragraphs: [
          'Claim GST input tax credit on all business purchases: inventory, packaging materials, shipping charges, software subscriptions, office rent, professional services and marketing expenses. The GST you paid on these purchases reduces the GST you owe on your sales.',
          'Requirements: you need a valid GST tax invoice, the supplier must have filed their return, and the goods/services must be used for business purposes. Maintain organized records of all purchase invoices. Missing ITC claims is essentially leaving money on the table.',
        ],
      },
      {
        id: 'common-mistakes',
        title: 'Common tax filing mistakes to avoid',
        paragraphs: [
          'Mixing personal and business expenses  --  this causes both tax underreporting (missing deductible expenses) and over-claiming (personal expenses claimed as business). Use a dedicated business bank account.',
          'Not accounting for inter-state supply correctly  --  if you ship to customers in other states, IGST applies rather than CGST+SGST. Getting this wrong causes reconciliation issues in GST returns. Not filing nil returns when there are no transactions  --  nil returns are still required; non-filing attracts penalties.',
        ],
      },
    ],
    faqs: [
      {
        q: 'When are GST returns due for online sellers?',
        a: 'GSTR-1 by the 11th and GSTR-3B by the 20th of each month for monthly filers. Quarterly filers under QRMP scheme file GSTR-1 by the 13th after the quarter ends. Late filing attracts Rs 50/day penalty (Rs 20 for nil returns).',
      },
      {
        q: 'Do I need a tax audit for my online store?',
        a: 'If turnover exceeds Rs 1 crore (Rs 10 crore if 95% digital transactions), yes. Most small-to-medium ecommerce stores fall below this threshold initially. Plan for audit compliance as you approach the threshold.',
      },
      {
        q: 'Should I hire a CA for my ecommerce business?',
        a: 'Yes, at least for GST filing and annual tax returns. A CA costs Rs 5,000-20,000 per year for a small ecommerce business. The cost is far less than penalties for incorrect filing or missed deductions. Choose a CA with ecommerce clients for specialized knowledge.',
      },
    ],
    related: [
      'gst-registration-online-selling-india',
      'gst-invoicing-ecommerce-guide',
      'ecommerce-accounting-india-basics',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'consumer-protection-ecommerce-india',
    title: 'Consumer Protection Rules for Indian Online Sellers',
    description:
      'Understand your obligations under Indian consumer protection law. Covers the 2020 E-Commerce Rules, mandatory disclosures and complaint handling.',
    category: 'Legal',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Indian consumer protection law gives online buyers specific rights and imposes specific obligations on sellers. This guide covers what you must do to comply and avoid penalties.',
    takeaways: [
      'Display grievance officer name, contact and response timeline on your store  --  it is legally mandatory.',
      'Fake discounts, misleading descriptions and hidden charges are explicitly prohibited.',
      'Respond to consumer complaints within 48 hours and resolve within 30 days.',
    ],
    sections: [
      {
        id: 'key-rules',
        title: 'Key rules for online sellers',
        paragraphs: [
          'The Consumer Protection (E-Commerce) Rules 2020 require: clear display of seller details (name, address, contact), total price inclusive of all charges, return/refund/exchange policy before purchase, complaint and grievance redressal mechanism, and delivery timeline estimates.',
          'You cannot: refuse to take back defective products, make misleading claims about product origin or quality, charge differently from the displayed price, or use manipulative design patterns (dark patterns) to trick customers into purchases they did not intend.',
        ],
      },
      {
        id: 'grievance-mechanism',
        title: 'Setting up grievance redressal',
        paragraphs: [
          'Appoint a grievance officer (you, for small businesses) and display their name, email and phone number on your store. Acknowledge complaints within 48 hours. Resolve within 30 days (or as per your stated policy, whichever is shorter). Maintain a complaint register with resolution details.',
          'If a consumer escalates to the Consumer Commission and you do not have proper grievance mechanisms in place, the penalty is significantly worse. Proactive grievance handling prevents most escalations. A customer who feels heard and receives a timely response rarely takes further action.',
        ],
      },
      {
        id: 'pricing-transparency',
        title: 'Pricing and discount compliance',
        paragraphs: [
          'All prices must include taxes and mandatory charges. Shipping costs must be clearly stated before checkout. Discount claims must be genuine  --  the "original price" must be a real price at which the product was previously sold for a reasonable period.',
          'The CCPA (Central Consumer Protection Authority) has taken action against ecommerce companies for fake MRP inflation and misleading discount claims. Ensure your discounts reference genuine previous prices. If you have never sold a product at Rs 2000, you cannot show it as "MRP Rs 2000, Our Price Rs 999."',
        ],
      },
      {
        id: 'data-obligations',
        title: 'Data handling obligations',
        paragraphs: [
          'Obtain consent before collecting customer data. Use data only for the stated purpose. Delete data when it is no longer needed. Provide customers access to their data upon request. Report breaches to the Data Protection Board within 72 hours.',
          'Do not share customer data with third parties without consent. If you use marketing tools, analytics or delivery partners that process customer data, ensure they also comply with data protection requirements. Your privacy policy must accurately describe all data processing activities.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What disclosures are mandatory for Indian online stores?',
        a: 'Business name and address, GSTIN, product details and total price (inclusive), return/refund policy, grievance officer details, delivery estimates, payment methods, and seller information. These must be clearly visible before purchase.',
      },
      {
        q: 'What happens if I do not comply with ecommerce rules?',
        a: 'Penalties under the Consumer Protection Act: up to Rs 10 lakh for first offense, Rs 50 lakh for subsequent offenses. The CCPA can order product recalls, refunds and injunctions. Non-compliance also damages customer trust and leads to negative reviews.',
      },
      {
        q: 'Do I need a grievance officer for my small online store?',
        a: 'Yes, it is legally mandatory regardless of size. For small stores, you (the owner) can be the grievance officer. Display your name, email and phone number. Respond to complaints within 48 hours.',
      },
    ],
    related: [
      'ecommerce-legal-requirements-india',
      'returns-refunds-policy-ecommerce',
      'terms-conditions-privacy-policy-store',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'terms-conditions-privacy-policy-store',
    title: 'Creating Terms & Conditions and Privacy Policy for Your Online Store',
    description:
      'Write legally compliant terms of service and privacy policy for your Indian online store. Covers what to include and common mistakes.',
    category: 'Legal',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Legal pages protect your business and are required by Indian law for ecommerce stores. This guide covers what to include in your terms of service and privacy policy.',
    takeaways: [
      'Terms of service define the rules of using your store  --  they protect you in disputes.',
      'Privacy policy is legally mandatory under Indian data protection law  --  missing it invites penalties.',
      'Write in plain language. Legal pages that nobody can understand protect nobody.',
    ],
    sections: [
      {
        id: 'terms-of-service',
        title: 'What your Terms of Service should cover',
        paragraphs: [
          'Scope of service (what your store offers and does not offer), user eligibility (minimum age, geographic restrictions), account responsibilities, ordering and payment process, shipping and delivery terms, return and refund policy, intellectual property rights, limitation of liability and dispute resolution.',
          'Key clauses for Indian ecommerce: pricing may change without notice, product availability is not guaranteed until order confirmation, delivery timelines are estimates not guarantees, and disputes are subject to Indian courts (specify jurisdiction). Keep language clear  --  a terms page written in impenetrable legal jargon does not hold up better in court than one written plainly.',
        ],
      },
      {
        id: 'privacy-policy',
        title: 'Privacy policy requirements',
        paragraphs: [
          'Under DPDPA 2023, your privacy policy must state: what personal data you collect (name, email, phone, address, payment info), why you collect it (order processing, marketing, analytics), how you store and protect it, who you share it with (payment gateways, couriers, marketing tools), how long you retain it and how customers can access, correct or delete their data.',
          'Obtain explicit consent for data collection  --  a checkbox at checkout that is not pre-checked. For email marketing, use double opt-in. Never sell customer data to third parties. If you use cookies, disclose it and provide opt-out mechanisms.',
        ],
      },
      {
        id: 'other-policies',
        title: 'Additional policies your store needs',
        paragraphs: [
          'Shipping policy: delivery timelines by region, shipping costs, tracking information, handling of delivery failures. Return and refund policy: return window, eligible products, refund processing timeline, exchange process. These can be separate pages or sections within your terms.',
          'Cookie policy if you use tracking cookies. Acceptable use policy if you have user-generated content (reviews, comments). Pricing policy if you need to clarify tax inclusion, currency and price change handling.',
        ],
      },
      {
        id: 'implementation',
        title: 'Implementing and maintaining legal pages',
        paragraphs: [
          'Link legal pages from your footer, checkout page and registration page. Require acceptance of terms at checkout. Display the privacy policy link near data collection forms. Update policies when you change business practices  --  an outdated policy is worse than none because it creates false expectations.',
          'Review all legal pages annually with a legal professional. Laws change (DPDPA 2023 is recent), business practices evolve and new features may require policy updates. Keep a version history with dates so you can reference which version was active at any point.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I copy terms and privacy policy from another store?',
        a: 'No. Every store has different practices, products and processes. Copying creates inaccurate legal documents that do not protect you. Use templates as a starting point and customize them for your specific business. For important protections, have a lawyer review the final version.',
      },
      {
        q: 'Is a privacy policy legally required for Indian online stores?',
        a: 'Yes. The Digital Personal Data Protection Act 2023 and IT Act 2000 require all websites that collect personal data to have a privacy policy. Non-compliance can result in significant penalties. Even before DPDPA, the IT (Reasonable Security Practices) Rules 2011 required privacy policies.',
      },
      {
        q: 'How often should I update my store policies?',
        a: 'Review annually at minimum. Update whenever you change business practices (new payment methods, changed return window, new data processing tools). Notify existing customers of significant policy changes via email.',
      },
    ],
    related: [
      'ecommerce-legal-requirements-india',
      'consumer-protection-ecommerce-india',
      'about-page-contact-page-ecommerce',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'international-selling-from-india',
    title: 'Selling Internationally from India: A Guide for Online Store Owners',
    description:
      'Expand your Indian online store to international markets. Covers export regulations, shipping, payments, duties and market selection.',
    category: 'Growth',
    photo: 'shipping-boxes',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Indian products have strong demand globally. This guide covers the practical steps to sell internationally from your Indian online store, from regulations to logistics.',
    takeaways: [
      'Get an Import Export Code (IEC) from DGFT  --  it is free and mandatory for exporting goods.',
      'Start with 1-2 target countries where Indian products have proven demand before going global.',
      'International shipping costs and delivery times are the biggest practical challenges.',
    ],
    sections: [
      {
        id: 'getting-started',
        title: 'Prerequisites for international selling',
        paragraphs: [
          'Obtain an Import Export Code (IEC) from the Directorate General of Foreign Trade (DGFT). It is free and can be applied for online. You also need an FIRC (Foreign Inward Remittance Certificate) compliant bank account to receive international payments. AD (Authorized Dealer) category bank accounts handle foreign currency receipt.',
          'GST on exports is zero-rated  --  you charge 0% GST on exported goods but can claim input tax credit on your business purchases. This makes exporting tax-efficient. File a Letter of Undertaking (LUT) with GST authorities to export without paying IGST upfront.',
        ],
      },
      {
        id: 'market-selection',
        title: 'Choosing target international markets',
        paragraphs: [
          'Start with markets that already buy Indian products online: USA, UK, UAE, Australia, Canada and Singapore have large Indian diaspora populations and established demand for Indian goods. Categories with strong export demand: handicrafts, textiles, jewelry, spices, Ayurvedic products, ethnic wear and specialty tea/coffee.',
          "Research import regulations for your products in target countries. Some products face restrictions: food items require specific certifications, cosmetics need ingredient compliance, electronics need safety certifications. Check the destination country's customs website for applicable duties and import rules.",
        ],
      },
      {
        id: 'logistics',
        title: 'International shipping logistics',
        paragraphs: [
          'International shipping from India costs Rs 500-3000 for a 500g package depending on destination and speed. India Post is cheapest for small packages; DHL, FedEx and Aramex offer faster but more expensive options. Courier aggregators like Ship Rocket and EasyParcel offer discounted international rates.',
          'Delivery times: 7-15 business days for standard shipping, 3-5 days for express. Customs clearance adds 1-5 days. Provide tracking for all international shipments  --  customers spending more expect visibility. Package securely as international shipments undergo rougher handling than domestic.',
        ],
      },
      {
        id: 'payments-currency',
        title: 'Receiving international payments',
        paragraphs: [
          "Accept international payments through Razorpay, PayPal or Stripe. Display prices in the buyer's currency (USD, GBP, AED) or allow currency selection. Payment settlement happens in INR after conversion  --  the gateway handles currency conversion and deposits rupees to your Indian bank account.",
          'PayPal is the most trusted payment method for international ecommerce. Stripe is gaining adoption. Keep in mind: international payment gateway fees are higher (3-4%) than domestic. Factor this into your international pricing. FEMA regulations govern foreign exchange receipt  --  ensure your bank account and processes comply.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need a license to sell internationally from India?',
        a: "You need an IEC (Import Export Code) from DGFT  --  it is free. No separate export license is needed for most products. Some products (food, chemicals, restricted goods) may need additional clearances. Check DGFT's export policy for your product category.",
      },
      {
        q: 'Is GST applicable on international sales?',
        a: 'Exports are zero-rated under GST. You charge 0% GST to international buyers. You can claim input tax credit on domestic purchases. File a Letter of Undertaking (LUT) to export without paying IGST upfront.',
      },
      {
        q: 'How do I handle returns for international orders?',
        a: 'International returns are expensive and complex. Offer refunds without requiring return for low-value items. For high-value items, provide a return shipping label or partial refund. Set clear international return policies and display them before checkout.',
      },
    ],
    related: [
      'ecommerce-business-plan-india',
      'sell-handicrafts-online-india',
      'ecommerce-shipping-strategy-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
];
