import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-07T09:00:00+05:30';

export const GROWTH_GUIDES: MarketingArticle[] = [
  {
    slug: 'best-payment-gateway-ecommerce-india',
    title: 'Best Payment Gateways for Ecommerce in India: An Honest Comparison',
    description:
      'Compare Razorpay, PayU, Cashfree, PhonePe and Paytm for your Indian online store. Settlement speed, UPI support, charges and what actually matters for small businesses.',
    category: 'Payments',
    photo: 'card-payment',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Every Indian ecommerce store needs a way to collect money. The right payment gateway depends on your business type, expected order volume, settlement timing needs and the payment methods your customers use. This comparison covers the five most widely used options in India   --   Razorpay, PayU, Cashfree, PhonePe and Paytm   --   based on publicly available information. Verify current rates and terms directly with the provider before signing up.',
    takeaways: [
      'UPI is the dominant payment method for Indian online shoppers; confirm your gateway supports it before anything else.',
      'Settlement speed affects your cash flow more than the headline transaction rate at low volumes.',
      'You can connect multiple gateways as a backup, but keep checkout simple for customers.',
    ],
    sections: [
      {
        id: 'why-gateway-matters',
        title: 'Why your payment gateway choice matters more than you think',
        paragraphs: [
          'A payment gateway is the layer between your checkout page and your bank account. It handles authorization, fraud checks and routing of payments. A poor gateway experience   --   slow loading, failed UPI requests, confusing bank redirects   --   costs you completed orders, not just reputation. Indian shoppers abandon checkout faster than almost anywhere else when payment does not go smoothly.',
          'For small and new stores, two practical concerns dominate: how quickly money reaches your bank account and what happens when a payment fails. A gateway that settles in T+2 days (two days after the transaction) is meaningfully different from one that settles in T+7 when you need that cash to restock. Know your expected order volume, average order value and peak sale days before choosing.',
          "Integration support also matters. If you are using a hosted platform like Make E Shop, Razorpay, PayU, Cashfree, PhonePe and Paytm are all supported. You configure the gateway through the payments settings without writing code. If you are on a custom setup, check the gateway's SDK quality and how actively it is maintained.",
        ],
      },
      {
        id: 'gateway-comparison-table',
        title: 'Razorpay, PayU, Cashfree, PhonePe and Paytm compared',
        paragraphs: [
          'The table below summarizes key factors across the five major Indian payment gateways. Transaction rates and settlement timelines are estimates based on publicly available standard pricing as of late 2026. Negotiated rates, business category and volume can change these figures. Verify directly with each provider.',
          'Setup complexity reflects the typical experience for a first-time merchant creating a business account, completing KYC and going live. It is not a fixed measure   --   your experience will depend on how quickly your documents are accepted.',
          "Integration quality and developer documentation are most relevant if you are building a custom store. For hosted platforms like Make E Shop, the platform handles the technical integration; your job is completing the provider's merchant onboarding and account activation.",
        ],
        table: {
          caption:
            'Payment gateway comparison   --   India (estimates, verify current terms with provider)',
          columns: ['Provider', 'UPI Support', 'Setup Complexity', 'Settlement Speed', 'Best For'],
          rows: [
            [
              'Razorpay',
              'Yes   --   UPI, UPI Autopay',
              'Low   --   fast online KYC',
              'T+2 standard; T+1 with Razorpay X',
              'Most new stores; strong docs and dashboard',
            ],
            [
              'PayU',
              'Yes   --   UPI, UPI Intent',
              'Medium   --   slightly slower activation',
              'T+2 standard',
              'High-volume merchants; competitive rates at scale',
            ],
            [
              'Cashfree',
              'Yes   --   UPI, UPI Collect',
              'Low   --   good online process',
              'T+2 standard; instant payout product available',
              'Marketplaces; fast-settlement needs',
            ],
            [
              'PhonePe PG',
              'Yes   --   native UPI experience',
              'Medium   --   newer merchant product',
              'T+2 standard',
              'Stores targeting PhonePe-heavy user base',
            ],
            [
              'Paytm PG',
              'Yes   --   Paytm Wallet + UPI',
              'Medium   --   requires business registration',
              'T+2 standard',
              'Stores with Paytm wallet-heavy customers',
            ],
          ],
        },
      },
      {
        id: 'transaction-charges',
        title: 'Understanding payment gateway charges in India',
        paragraphs: [
          'Standard transaction rates for Indian domestic cards and UPI are often between 1.5% and 2.5% depending on the payment method and your business category. UPI transactions are frequently the cheapest; credit card transactions   --   especially premium cards   --   are often the most expensive. International cards attract higher rates, usually 3% or above, plus currency conversion.',
          'Beyond the transaction rate, watch for setup fees (most providers have dropped these for standard accounts), annual maintenance charges, chargeback handling fees and gateway integration fees for specific features. Some providers also charge for instant or same-day settlement as a premium feature. Add all of these to a realistic monthly order volume projection before comparing providers on rate alone.',
          'At low volumes   --   say, under 50 orders a month   --   the difference between 1.8% and 2.2% on a ₹500 average order value is roughly ₹2 per order. Settlement speed, support quality and reliability will affect your business more than that margin at the beginning. Renegotiate rates once you have volume data to show a provider.',
        ],
        checklist: [
          'Get the full rate card in writing before signing up, including international card rates.',
          'Confirm whether GST is included in the quoted rate or added on top.',
          'Understand the chargeback policy and dispute resolution process.',
          'Check the minimum monthly fee or volume commitments, if any.',
          'Test the checkout experience on UPI and a card before going live.',
        ],
      },
      {
        id: 'upi-importance',
        title: 'UPI is not optional for Indian ecommerce',
        paragraphs: [
          'UPI now accounts for the majority of digital payments in India by volume. For a consumer-facing online store, offering only cards without UPI will cost you completed orders. Most Indian shoppers have a UPI-linked payment app   --   PhonePe, Google Pay, Paytm or their bank app   --   and prefer it for small to medium purchases because it is instant, familiar and does not require card details.',
          'All five gateways in this comparison support UPI. The differences are in the specific UPI flow: some offer UPI Intent (opens the payment app directly), some offer UPI Collect (the customer enters a UPI ID and approves from their app) and some support both. Intent flows tend to have higher completion rates on mobile. If your customers are primarily on mobile   --   which most Indian shoppers are   --   confirm whether the gateway supports UPI Intent on the checkout you are using.',
          'UPI also supports recurring payments through UPI Autopay, which is relevant if you plan to offer subscriptions or EMI-style split payments. Not all gateways have fully launched UPI Autopay for all merchant categories. Check eligibility with the provider if recurring billing is part of your plan.',
        ],
      },
      {
        id: 'multiple-gateways',
        title: 'Should you use multiple payment gateways?',
        paragraphs: [
          'Using two gateways can protect you from downtime   --   if one gateway has an outage during a sale, you can switch to the backup. It can also allow A/B testing of checkout success rates or offering payment methods that one provider handles better than another. Make E Shop supports connecting multiple gateways, so you are not locked into a single provider.',
          'The practical downside is reconciliation complexity. Two settlement reports, two sets of refund workflows and two dashboards to monitor. For a store doing fewer than a hundred orders a month, this overhead often outweighs the resilience benefit. Set up a primary gateway, test it thoroughly and add a secondary only after you understand how the first one works under real order conditions.',
          'If your primary gateway goes down during a critical sale, having a secondary that you have never tested is worse than it sounds   --   the checkout configuration, test orders and refund process for the backup all need to work when you need them, not be discovered mid-crisis. Test any secondary gateway with real orders before relying on it.',
        ],
        links: [{ label: 'Set up payments in Make E Shop', href: '/guides/set-up-payments' }],
      },
    ],
    faqs: [
      {
        q: 'Which payment gateway is best for small online stores in India?',
        a: 'Razorpay and Cashfree are frequently the first choice for new stores because of their fast online onboarding, clear documentation and competitive standard rates. The best option depends on your business category, expected volume and settlement timing needs. Verify current pricing and terms directly with the provider.',
      },
      {
        q: 'What are payment gateway charges in India?',
        a: 'Standard domestic rates typically range from about 1.5% to 2.5% per transaction depending on the payment method and provider. UPI is usually the cheapest. Credit cards, especially premium cards, are higher. International cards typically attract 3% or above. These are estimates; get the full rate card from the provider before signing up.',
      },
      {
        q: 'Can I use multiple payment gateways on my online store?',
        a: 'Yes. Make E Shop supports connecting multiple payment gateways. This provides redundancy and flexibility. Test any secondary gateway with real orders before treating it as a reliable backup.',
      },
      {
        q: 'Is UPI mandatory for Indian ecommerce?',
        a: 'Not legally mandatory, but practically essential. UPI is the dominant payment method by volume in India. Stores that do not offer UPI will see higher checkout abandonment rates, particularly on mobile.',
      },
      {
        q: 'How long does payment settlement take for Indian ecommerce?',
        a: 'Most major gateways settle on a T+2 basis   --   the money reaches your bank account two working days after the transaction. Some providers offer faster settlement (T+1 or same-day) as a paid feature or for high-volume accounts. Confirm the settlement schedule with your provider as it directly affects cash flow.',
      },
    ],
    related: ['accept-upi-payments-website', 'online-store-cost-india', 'start-online-store-india'],
    cta: { label: 'Connect a payment gateway', href: '/guides/set-up-payments' },
  },
  {
    slug: 'gst-registration-online-selling-india',
    title: 'GST for Online Sellers in India: Registration, Invoicing and Filing Basics',
    description:
      'Understand GST registration thresholds, invoice requirements and filing basics for Indian ecommerce sellers. Covers what triggers registration and how to issue GST invoices.',
    category: 'Legal & tax',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Goods and Services Tax (GST) is the primary indirect tax framework in India. For online sellers, GST has specific registration triggers, invoice format requirements and return filing obligations that differ in important ways from offline retail. This article covers the basics. It is not legal or tax advice   --   consult a chartered accountant or tax professional for decisions specific to your business.',
    takeaways: [
      'Most sellers supplying goods interstate through an ecommerce platform must register for GST regardless of turnover.',
      'A GST invoice must include specific mandatory fields; a plain receipt is not sufficient.',
      'File returns on time   --   penalties and interest on late GST payments accumulate quickly.',
    ],
    sections: [
      {
        id: 'why-gst-matters-ecommerce',
        title: 'Why GST has specific rules for ecommerce sellers',
        paragraphs: [
          "India's GST framework includes special provisions for ecommerce operators (the platforms) and sellers using those platforms. The most important practical implication for sellers is the registration threshold: unlike offline businesses, which only need to register once their turnover exceeds ₹40 lakh (goods) or ₹20 lakh (services) in most states, an online seller making interstate sales must register for GST from the first rupee of interstate supply.",
          'This catches many small home-based businesses off guard. A person selling handmade candles from home exclusively to buyers in the same city might fall under the threshold. The same person selling on a national marketplace or shipping to another state via their own store almost certainly triggers mandatory registration. The nature of your supply, your business location state and where your customers are located all affect your obligation.',
          'Even if you are below the threshold, voluntary GST registration can be useful   --   it allows you to claim input tax credit on your business purchases and signals legitimacy to corporate or B2B buyers who need a GST invoice. Consider your circumstances with a professional rather than assuming registration is only a burden.',
        ],
      },
      {
        id: 'thresholds-and-categories',
        title: 'GST registration thresholds and applicable rates',
        paragraphs: [
          'The standard threshold for goods-selling businesses in most Indian states is ₹40 lakh annual aggregate turnover. For special category states (North-Eastern states and certain hill states), it is ₹20 lakh. For service-based businesses, the general threshold is ₹20 lakh. However, as noted above, interstate supply via ecommerce largely overrides these thresholds.',
          'GST rates vary by product category. The most common rates are 0% (exempt items like most fresh food), 5%, 12%, 18% and 28%. Fashion and clothing has a split: garments priced below ₹1,000 attract 5% GST; those above ₹1,000 attract 12%. Footwear, handicrafts, home décor and electronics all have their own applicable rates. The correct rate matters for your pricing, your invoices and your returns.',
        ],
        table: {
          caption:
            'GST rate examples by common ecommerce category (verify current rates with a CA)',
          columns: ['Category', 'Approximate GST Rate', 'Notes'],
          rows: [
            ['Clothing under ₹1,000 MRP', '5%', 'Per garment, not per order'],
            ['Clothing ₹1,000 and above MRP', '12%', 'Confirm HSN code for your specific product'],
            ['Footwear under ₹1,000 MRP', '5%', ''],
            ['Footwear ₹1,000 and above', '12%', ''],
            ['Handicrafts and artisan goods', '0% to 12%', 'Depends on specific item and HSN'],
            ['Home décor and furnishings', '12% to 18%', 'Wide range; confirm with CA'],
            ['Electronics and accessories', '18%', 'Common rate; exceptions exist'],
            ['Books and educational materials', '0% to 5%', 'Most books are exempt'],
            ['Processed food products', '5% to 18%', 'Depends on packaging and processing'],
          ],
        },
      },
      {
        id: 'registration-process',
        title: 'How to register for GST as an online seller',
        paragraphs: [
          'GST registration is done online through the GST portal at gstin.gov.in. The process requires a PAN card, Aadhaar, proof of business address, bank account details and photographs of the authorized signatory. For a sole proprietorship, the process is relatively straightforward. For a company or LLP, additional documents including incorporation certificates are required.',
          "Once registered, you receive a 15-digit GSTIN (GST Identification Number). This number must appear on all GST invoices you issue, on your store's terms and business pages and in your marketplace seller profiles. Each registration is state-specific   --   if you have a registered office in Maharashtra, your GSTIN begins with Maharashtra\'s state code (27). If you operate from multiple states with physical presence, you may need registration in each.",
          'Registration is typically processed within 3 to 7 working days if documents are complete. After receiving the GSTIN, verify it on the GST portal before using it on invoices. A typographic error in a GSTIN on hundreds of invoices creates reconciliation problems that are painful to fix.',
        ],
        checklist: [
          'Determine your registration obligation based on your business type, location and customer geography.',
          'Gather PAN, Aadhaar, business address proof and bank details before starting the application.',
          'Choose the correct business type and registration category on the GST portal.',
          'Note your GSTIN and verify it on the portal before adding it to invoices.',
          'Understand your GSTR-1, GSTR-3B and annual return filing schedule from day one.',
        ],
      },
      {
        id: 'gst-invoicing',
        title: 'GST invoices: mandatory fields and practical requirements',
        paragraphs: [
          "A valid GST invoice must contain specific mandatory fields. Missing any of them makes the invoice non-compliant and prevents your buyer from claiming input tax credit. The required fields include: supplier's name, address and GSTIN; invoice number and date; buyer\'s name and address (and GSTIN if B2B); HSN or SAC code for each item; description, quantity and unit of each item; taxable value; applicable GST rate; amount of CGST/SGST (for intrastate) or IGST (for interstate); total amount; and place of supply.",
          'Make E Shop includes GST invoicing tools that generate invoices with the standard required fields. When configuring the platform, enter your GSTIN, legal business name and registered address accurately in the billing settings. The platform uses these details on every invoice it generates. Check one or two sample invoices carefully after setup to confirm all fields are populated correctly and match your GST registration certificate.',
          'For B2C sales (selling to end consumers without a GST invoice request), you can issue a simplified invoice or bill of supply depending on your registration type. If a customer   --   particularly a business buyer   --   requests a full GST invoice, they will usually provide their GSTIN, which you need to add to the invoice and report in your GSTR-1. Keep a consistent process for handling such requests.',
        ],
        links: [
          { label: 'Configure GST invoicing in Make E Shop', href: '/features/gst-invoicing' },
        ],
      },
      {
        id: 'filing-returns',
        title: 'GST return filing: what online sellers need to file',
        paragraphs: [
          'Regular GST-registered businesses primarily file GSTR-1 (outward supply details, usually monthly or quarterly), GSTR-3B (summary return with tax payment, monthly) and GSTR-9 (annual return). The frequency depends on your turnover and the scheme you are registered under. The QRMP (Quarterly Return Monthly Payment) scheme allows quarterly filing for smaller businesses.',
          'Online sellers using an ecommerce operator (a marketplace) also interact with TCS   --   Tax Collected at Source   --   which the marketplace deducts at 1% (0.5% CGST + 0.5% SGST or 1% IGST) on your net sales. This TCS amount appears in your GSTR-2B and can be credited against your GST liability. If you sell through your own direct store rather than a marketplace, TCS typically does not apply.',
          'Late filing attracts interest and a late fee. Even a nil return must be filed on time if you are registered. Set calendar reminders for your due dates rather than relying on memory. Many sellers use a CA or GST filing service, which costs ₹500 to ₹2,000 per month for routine compliance and is usually worth the cost compared to the time and risk of managing it yourself.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need GST registration to sell online in India?',
        a: 'If you make interstate sales through your own store or an ecommerce marketplace, GST registration is mandatory regardless of your turnover. For intrastate-only sales, the standard threshold (₹40 lakh for goods in most states) applies. Consult a CA to confirm your specific obligation.',
      },
      {
        q: 'What GST rate applies to clothing?',
        a: 'Garments with an MRP below ₹1,000 attract 5% GST. Garments priced at ₹1,000 and above attract 12% GST. The rate applies per garment, not per order. Verify the HSN code and current rates for your specific product category with a tax professional.',
      },
      {
        q: 'How do I issue GST invoices from my online store?',
        a: 'Make E Shop includes GST invoicing tools. Enter your GSTIN, registered business name and address in the billing settings. The platform generates invoices with the required fields for each order. Check a sample invoice after setup to confirm all details are correct.',
      },
      {
        q: 'Can I sell online without GST registration?',
        a: "You can sell within your state below the turnover threshold without registering, subject to the rules above. However, most ecommerce marketplaces require a GSTIN to onboard sellers, and buyers expecting a tax invoice won't be able to claim input credit without one. For any interstate sales, registration is required.",
      },
      {
        q: 'What is the penalty for not registering for GST?',
        a: 'Selling without required GST registration attracts a penalty of ₹10,000 or the tax amount due, whichever is higher, plus interest. The penalties compound with time. Register before you begin selling if your business triggers the obligation.',
      },
    ],
    related: [
      'online-store-cost-india',
      'start-online-store-india',
      'ecommerce-business-plan-india',
    ],
    cta: { label: 'Explore GST invoicing tools', href: '/features/gst-invoicing' },
  },
  {
    slug: 'sell-homemade-products-online-india',
    title: 'How to Sell Homemade Products Online in India: From Kitchen Table to Online Store',
    description:
      'Start selling homemade products online in India. Covers legal requirements, product photography, pricing, packaging and finding your first customers.',
    category: 'Industry guides',
    photo: 'market-stall',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Selling homemade products online in India is genuinely achievable from a small space and a limited budget. The practical barriers are mostly information gaps   --   understanding which licenses apply to what you make, how to price handmade goods sustainably, and how to present products clearly enough that a stranger will buy without seeing them in person. This guide covers the core steps for home-based sellers starting from scratch.',
    takeaways: [
      'FSSAI registration or licensing is required for any food product, including home-baked goods, pickles and beverages.',
      'Price handmade goods to cover all your time and materials, not just the obvious ingredient cost.',
      'Your first ten customers matter more than your first hundred   --   focus on getting the product and experience right for them.',
    ],
    sections: [
      {
        id: 'legal-requirements',
        title: 'Legal requirements before you start selling',
        paragraphs: [
          'The legal requirements for selling homemade products in India depend on what you make. Food products   --   including baked goods, pickles, jams, spices, homemade chocolates and beverages   --   require FSSAI (Food Safety and Standards Authority of India) registration or licensing before you sell a single item. FSSAI registration is for small businesses with an annual turnover below ₹12 lakh; a State or Central license is required above that. Apply through the FoSCoS portal (foscos.fssai.gov.in).',
          'Non-food products like candles, soaps, cosmetics and skincare have their own requirements. Handmade cosmetics and skincare products sold commercially require registration under the Drugs and Cosmetics Act. The regulations were tightened in recent years and now extend to home manufacturers selling online. Candles sold as home décor have fewer regulatory requirements, but any claim of therapeutic benefit would bring the product under a stricter framework.',
          'GST registration is required for interstate sales regardless of turnover (see the GST guide linked at the end of this article). Business registration   --   sole proprietorship, LLP or private limited   --   is not legally mandatory to start selling, but it simplifies banking, GST compliance and professional credibility. A current account in your business name is easier to reconcile than a personal savings account used for business receipts.',
        ],
        checklist: [
          'Identify the regulatory body covering your product type (FSSAI for food, drugs and cosmetics rules for skincare/cosmetics).',
          'Apply for FSSAI registration before selling any food product, including gifting or free samples.',
          'Get a GST registration if you plan to sell interstate.',
          'Open a dedicated business bank account to keep personal and business money separate.',
          'Label all products with the required information   --   name, ingredients, net weight, batch number, manufactured date and your name and address at minimum.',
        ],
      },
      {
        id: 'labeling-and-packaging',
        title: 'Labeling and packaging: what must appear on the product',
        paragraphs: [
          'FSSAI-registered food products must carry specific label information: product name, list of ingredients in descending order by weight, net quantity, name and address of the manufacturer, FSSAI license number, best before or expiry date, batch number and country of origin. If your product makes a nutritional claim (high protein, low sugar), additional rules apply. Keep a printed checklist from the official FSSAI guidelines rather than relying on templates found elsewhere   --   requirements have been updated several times.',
          'Packaging protects the product and shapes the first impression. For food, it must also preserve safety   --   an airtight, food-grade container is a compliance requirement, not just a presentational choice. For non-food products, packaging conveys the quality and care that your customer cannot assess before buying. Many home-based sellers underinvest here and then wonder why conversion rates are low. A well-labeled, cleanly packaged product communicates professionalism before the customer opens it.',
          'Consider the unboxing experience for products sold online. The customer has not seen the product in person; the moment they open the parcel is when their impression of your brand forms. A simple tissue wrap, a printed card and a sticker seal cost very little and dramatically improve how a ₹400 handmade candle feels compared to arriving in a plain plastic bag.',
        ],
      },
      {
        id: 'product-photography',
        title: 'Photographing handmade products at home',
        paragraphs: [
          "Handmade products need photography that shows what makes them handmade. Texture, variation, the maker's care in finishing   --   these are reasons buyers choose handmade over mass-produced. A flat, overexposed image on a white backdrop erases exactly what makes the product distinctive. Find a background that complements your product: a wooden surface, a linen cloth or a contextual setting. Avoid busy backgrounds that compete with the product.",
          'Natural light from a window remains the most reliable starting point for a home shoot. Use it in the morning when it is soft and consistent. Take a lead image that is immediately recognizable in a small thumbnail   --   this appears in collection grids and social media posts. Then take a close-up showing texture or finish, an in-use or styled shot and a packaging shot showing what will arrive.',
          'Consistency across your product range matters as much as quality for any single image. If your soap bars look photographed in four different environments with four different lighting conditions, the store looks like a clearinghouse rather than a considered brand. Pick a simple setup and use it for every product, even if it is not elaborate.',
        ],
        links: [
          {
            label: 'Phone product photography checklist',
            href: '/blog/product-photography-phone',
          },
        ],
      },
      {
        id: 'pricing-handmade-goods',
        title: 'Pricing handmade products sustainably',
        paragraphs: [
          'The most common mistake home-based sellers make is underpricing. The usual cause is accounting only for materials while treating labor as free. If you spend two hours making a batch of twelve candles, that time has a cost even if you are making them in your kitchen. A simple starting formula: (material cost + packaging + your hourly rate × hours) × markup factor = wholesale price. Retail price is typically 2× to 2.5× the wholesale price if you plan to ever sell through any other channel.',
          'Your markup needs to cover the costs that are not in the per-unit calculation: your FSSAI registration fee, photography, your website, payment gateway charges (1.8% to 2.5% per transaction), shipping materials and returns. If your store is on Make E Shop, include the subscription cost in your monthly fixed cost calculation. Calculate a break-even order volume for your first month before setting prices   --   it shows whether the business is viable at the market price, not just satisfying to make.',
          "Handmade pricing often reflects exclusivity, craft skill and ingredients that mass-produced alternatives do not use. Communicating this matters as much as the number itself. If a customer compares your ₹650 beeswax candle to a ₹120 paraffin candle from a supermarket, the description, photo and labeling need to do enough work to justify that difference. Don't apologize for your price in the description; explain the value instead.",
        ],
      },
      {
        id: 'finding-first-customers',
        title: 'Finding your first customers: practical starting points',
        paragraphs: [
          'Your first ten customers should come from people who already know you or your work: friends, family, existing social media followers, local WhatsApp groups and community networks. This is not a limitation   --   these customers will give you honest feedback, repeat orders and referrals that cold strangers will not. A well-served first customer who shares a photo of your product is worth far more than a paid ad to someone who has never heard of you.',
          'Instagram and WhatsApp Business are the most effective organic channels for home-based product sellers in India. Instagram lets you build a visual catalogue of your products over time; WhatsApp Business lets you manage inquiries, share catalogues and confirm orders without a full website for the first weeks. Use both. Post consistently, even when early engagement is low. Reels showing your making process consistently outperform flat product photos in reach.',
          'Once you have confirmed that people want your product and you can fulfill it reliably, invest in a proper online store. A full store gives you a shareable link, automated payment collection, order tracking and professional invoicing that WhatsApp-based selling cannot match. It also lets you run discount campaigns, collect email addresses and build a customer list that you own   --   unlike your social follower count, which a platform can restrict at any time.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need a license to sell homemade products online in India?',
        a: 'It depends on what you make. Food products require FSSAI registration before you sell. Homemade cosmetics and skincare sold commercially require registration under the Drugs and Cosmetics Act. Non-food, non-cosmetic products (candles, art, crafts) have fewer requirements, but GST registration is needed for interstate sales.',
      },
      {
        q: 'How do I price handmade products?',
        a: 'Start by calculating all costs: materials, packaging, your time at a reasonable hourly rate, platform and gateway fees, and a share of fixed monthly costs. Apply a markup that leaves margin for discounts, returns and profit. A common retail price formula is (materials + packaging + labor) × 3 to 4× for small home-based sellers. Research comparable products to test whether your price is market-viable.',
      },
      {
        q: 'Can I sell homemade food online in India?',
        a: 'Yes, but FSSAI registration is required before you sell. Apply through the FoSCoS portal. Food labels must include the FSSAI license number, ingredient list, best-before date and your name and address. Cloud kitchen and home bakery operations typically register under the basic registration tier if turnover is below ₹12 lakh annually.',
      },
      {
        q: 'What is the minimum investment to start selling homemade products online?',
        a: 'You can start for under ₹5,000: FSSAI registration (₹100 for basic), a simple website subscription, basic packaging materials and a few hundred rupees for photography props. The bigger investment is time   --   in making, photographing, writing product descriptions and responding to customers. Keep costs low until you have confirmed demand.',
      },
    ],
    related: ['start-online-store-india', 'product-photography-phone', 'online-store-cost-india'],
    cta: { label: 'Start your homemade store', href: '/templates' },
  },
  {
    slug: 'instagram-selling-guide-online-store',
    title: 'How to Sell on Instagram in India: Connect Social Followers to Your Online Store',
    description:
      'Use Instagram to drive sales to your online store in India. Covers Instagram shopping setup, content strategy, Reels for products and measuring what works.',
    category: 'Marketing',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Instagram is where many Indian product businesses first find their audience   --   but social reach does not automatically convert to revenue. Turning followers into customers requires a consistent content approach, a smooth link from Instagram to your store and a checkout experience that does not lose people once they click. This guide covers the practical steps for Indian sellers connecting Instagram to their online store.',
    takeaways: [
      'Instagram drives discovery; your online store handles the actual transaction reliably and at scale.',
      'Reels consistently outperform static posts for organic reach   --   build making-of and product-use content into your routine.',
      "Don't rely on a single platform for all your customer relationships; build an email or WhatsApp list that you own.",
    ],
    sections: [
      {
        id: 'instagram-shop-setup',
        title: 'Setting up Instagram Shopping in India',
        paragraphs: [
          "Instagram Shopping allows you to tag products in posts and stories, creating a browsable product catalogue within the Instagram app. To use it in India, you need a business or creator account, a Facebook Page connected to that account, and a product catalogue connected through Facebook's Commerce Manager. Product tagging in posts was available for Indian sellers as of late 2026, though the full in-app checkout (Meta Pay) is not available in India   --   tagged products link out to your website to complete the purchase.",
          'Setting up the catalogue through Commerce Manager can be done by manually adding products or by connecting a supported ecommerce platform. If your store is on Make E Shop, check the current integrations available through Commerce Manager. Once your catalogue is approved (approval typically takes 24 to 72 hours), you can tag up to five products per post image and tag products in Stories.',
          "Instagram Shopping eligibility requires that your account complies with Instagram's commerce policies and merchant agreement. Some product categories are restricted. Homemade food, supplements, and certain health-related products may face additional scrutiny during review. If your catalogue is rejected, the rejection notice usually specifies the policy violated; address it specifically rather than resubmitting an unchanged catalogue.",
        ],
        checklist: [
          'Switch to an Instagram business or creator account.',
          'Connect a Facebook Page to your Instagram account.',
          'Create a product catalogue in Commerce Manager and connect your store.',
          'Submit for Instagram Shopping review and wait for approval.',
          'Tag products in posts and stories once approved.',
          'Check tagged product links from a separate device to confirm they reach the correct product page.',
        ],
      },
      {
        id: 'link-instagram-to-store',
        title: 'Linking Instagram to your online store effectively',
        paragraphs: [
          'The link in your Instagram bio is valuable real estate. For most sellers, this should point to your online store homepage or a curated collection page, not a link aggregator with ten competing destinations. If you are running a campaign or promoting a specific product, change the link temporarily and reference it explicitly in posts ("link in bio   --   the new arrivals collection").',
          'Product tags in posts and stories, once Instagram Shopping is approved, link directly to individual product pages. This reduces friction compared to asking followers to navigate from a homepage. Keep the product page they land on consistent with the content that brought them there   --   if you post a Reel featuring a specific earring, the tag should take them to that exact product, not a broad jewellery collection.',
          'Stories with link stickers (available to all accounts) can go directly to any URL. Use these for time-sensitive promotions, new launches or restocked items. Create a brief, visual story that explains the offer, then place the link sticker prominently. Stories disappear after 24 hours, so they are suited to limited-time messages. Save high-performing stories as Highlights if the offer is ongoing.',
        ],
      },
      {
        id: 'content-strategy',
        title: 'Content strategy for product sellers on Instagram',
        paragraphs: [
          'The Instagram content that drives product discovery and trust falls into a few consistent categories: product photography (what it looks like), making or process content (how it is made), in-use or customer context (how it fits into real life), and social proof (what customers say about it). Most small brands under-invest in the last two and wonder why follower counts do not translate to sales.',
          'Post frequency matters less than consistency. Three well-thought-out posts a week, published consistently for three months, will outperform a burst of daily posts for two weeks followed by silence. Use a simple content calendar   --   even a note in your phone. Rotate across your content categories so you are not posting only product shots with no personality or only process content with no clear call to buy.',
          'Indian audiences on Instagram respond well to content in Hindi or the regional language, prices displayed openly, before-and-after comparisons and direct comparisons with familiar alternatives. Authenticity resonates more than production value for most product categories. A shaky phone video of you packing orders, explaining what you are including and why, often outperforms a polished lifestyle shoot.',
        ],
      },
      {
        id: 'reels-for-products',
        title: 'Using Reels to reach new audiences',
        paragraphs: [
          "Reels are Instagram's highest-reach format for accounts without large existing audiences. The algorithm surfaces Reels to users who do not follow you, making them the primary organic discovery mechanism for new sellers. A Reel does not need to be elaborate   --   a 15 to 30 second video showing the product, the making process, or the unboxing experience can reach tens of thousands of people if it holds attention in the first three seconds.",
          'Use text overlays and captions on every Reel   --   many viewers watch without sound. The first frame and first three seconds determine whether someone watches or scrolls. Lead with the most interesting visual: the finished product, an unexpected transformation or a satisfying process step. Add product tags to Reels once your Instagram Shopping is approved so viewers can tap to buy without leaving the app.',
          'Ideas for product Reels that consistently perform well for Indian sellers: "What\'s in your package today" unboxing-style videos, the making process sped up with satisfying cuts, before-and-after styling or use demonstrations, and direct "here is the product, here is the price, here is how to order" videos. The last style feels obvious but works extremely well   --   many potential buyers appreciate directness.',
        ],
      },
      {
        id: 'measuring-instagram-results',
        title: 'Measuring what actually works',
        paragraphs: [
          'Instagram Insights (available on business accounts) shows reach, impressions, profile visits and link taps for each post. The metric that matters most for sales is not likes or saves   --   it is link taps and profile visits that result in website sessions. Connect your store analytics to Instagram referral traffic to close the loop: how many sessions came from Instagram, how many converted to orders and what was the average order value.',
          "Make E Shop's analytics shows the traffic source for your store sessions and orders. Check this weekly rather than relying on Instagram\'s in-app metrics alone. Instagram will show you impressions; your store analytics shows you revenue. The gap between the two   --   high Instagram reach but low store conversion   --   usually means the product page experience is the problem, not the content.",
          'Review your content performance monthly and double down on the formats and topics that generate link taps and store sessions, not the ones that generate the most likes. Likes are a vanity metric for product sellers. A post with 300 likes and 80 link taps is more valuable than a post with 2,000 likes and 5 link taps. Set a simple monthly benchmark: at minimum 1-2% of your post reach should result in a profile visit.',
        ],
        links: [{ label: 'View your store analytics', href: '/features/analytics' }],
      },
    ],
    faqs: [
      {
        q: 'Can I sell directly on Instagram in India?',
        a: 'Instagram Shopping (product tagging and catalogue browsing) is available in India. However, in-app checkout (completing the purchase without leaving Instagram) is not available in India as of late 2026. Tagged products link to your external online store to complete the purchase.',
      },
      {
        q: 'How do I link Instagram to my online store?',
        a: 'Connect your Instagram business account to a Facebook Page and set up a product catalogue in Meta Commerce Manager. Once Instagram Shopping is approved, you can tag products in posts and stories. For the bio link, add your store URL directly in your Instagram profile settings.',
      },
      {
        q: 'What products sell best on Instagram?',
        a: 'Visually distinctive products with a clear identity perform best   --   fashion, jewellery, homemade food, candles, skincare, home décor and handicrafts are consistently strong. Products that benefit from lifestyle context (how they are used, worn or displayed) convert better from Instagram than commodity products where price comparison dominates.',
      },
      {
        q: 'How many Instagram followers do I need before starting an online store?',
        a: 'You do not need a minimum follower count. Many successful stores are launched before the Instagram account has significant reach, and the store itself generates credibility that helps grow the social following. Start the store when you have product ready to sell, not when you hit an arbitrary follower milestone.',
      },
      {
        q: 'Should I use Instagram DMs to take orders instead of a website?',
        a: 'DMs work for the very first few orders but do not scale. You cannot track inventory, automate payment collection or send tracking information reliably through DMs. Use a proper online store for orders and use Instagram and DMs for discovery, relationship-building and directing people to that store.',
      },
    ],
    related: [
      'product-photography-phone',
      'sell-clothes-online-india',
      'first-100-customers-online-store',
    ],
    cta: { label: 'Build your online store', href: '/templates' },
  },
  {
    slug: 'ecommerce-shipping-strategy-india',
    title: 'Ecommerce Shipping in India: Costs, Partners and Delivery Strategy',
    description:
      'Choose the right shipping approach for your Indian online store. Compare self-ship, aggregators and direct courier contracts. Covers packaging, COD, returns and RTO.',
    category: 'Operations',
    photo: 'shipping-boxes',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Shipping is one of the highest-cost and highest-impact parts of running an online store in India. Poor delivery experience generates returns, negative reviews and RTO (Return to Origin) losses that can wipe out the margin on a product category. This guide covers how to choose a shipping approach, what to look for in courier partners and how to set a delivery strategy that your business can actually execute.',
    takeaways: [
      'RTO (Return to Origin) is a major cost driver in Indian ecommerce   --   reduce it before scaling order volume.',
      'Aggregators give you rate access and a single dashboard; direct contracts are better once you have volume data.',
      'Free shipping is a pricing decision, not a marketing one   --   build the cost into your product price before offering it.',
    ],
    sections: [
      {
        id: 'shipping-approaches',
        title: 'Three ways to handle shipping: a comparison',
        paragraphs: [
          "Indian ecommerce sellers typically choose between three approaches: self-ship (using a single courier directly), shipping aggregators (a software layer that provides access to multiple couriers) or direct contracts with multiple couriers. The right choice depends on your order volume, the serviceability you need, your team's bandwidth and how much rate optimization matters to you now versus in six months.",
          'At the launch stage, simplicity matters more than rate optimization. The fewer moving parts in your fulfillment workflow, the easier it is to diagnose problems and train your team. Many sellers start with one trusted courier and add options once they understand their actual delivery performance data: which zones have the highest RTO, which weight brackets they ship most often and which courier performs reliably in their primary delivery areas.',
          "Shipping aggregators like Shiprocket, Shyplite and Pickrr (and their competitors) provide a single dashboard for booking, tracking and billing across multiple couriers. They negotiate rates with couriers based on combined volume across their platform, which typically gives small merchants better per-shipment rates than they could negotiate individually. The tradeoff is that the aggregator's support layer is between you and the courier when something goes wrong.",
        ],
        table: {
          caption: 'Shipping approach comparison for Indian ecommerce sellers',
          columns: ['Approach', 'Best For', 'Key Advantage', 'Key Limitation'],
          rows: [
            [
              'Direct with one courier',
              'Under 50 orders/month',
              'Simple, predictable, easy to track',
              'Limited serviceability; no rate leverage',
            ],
            [
              'Shipping aggregator',
              '50 to 500 orders/month',
              'Multi-courier access, one dashboard, better rates',
              'Support via aggregator, not direct with courier',
            ],
            [
              'Direct multi-courier contracts',
              '500+ orders/month',
              'Negotiated rates, direct relationship, flexibility',
              'High operational overhead; requires volume leverage',
            ],
          ],
        },
      },
      {
        id: 'choosing-courier-partners',
        title: 'What to look for when choosing courier partners',
        paragraphs: [
          'Serviceability is the first filter: does the courier deliver to the pincodes your customers order from? In India, the top 50 to 100 pincodes by ecommerce volume are covered by almost every major courier. Beyond that, coverage varies significantly. Download a serviceability report from any courier you are evaluating and cross-reference it against your historical order addresses or the states you plan to target.',
          'Delivery performance data   --   first-attempt delivery rate, average transit time and RTO rate by zone   --   is the most important information you can gather, and the hardest to get reliably before you have orders. Ask the courier for their published performance data for the zones you care about. After your first 50 to 100 shipments, calculate your own RTO rate by zone and courier and use that data to make decisions.',
          'COD (Cash on Delivery) remittance schedule matters for cash flow. Most couriers remit COD collections on a weekly cycle, some on a faster schedule for high-volume sellers. If a large share of your orders are COD   --   which is common in many Indian product categories   --   waiting 7 to 14 days for cash that customers have already paid significantly affects your ability to restock.',
        ],
        checklist: [
          'Download and cross-reference serviceability reports against your target pincodes.',
          'Ask for performance data: first-attempt delivery rate and RTO rate by zone.',
          'Confirm the COD remittance cycle and minimum remittance threshold.',
          'Understand the claims process for lost or damaged shipments before you need it.',
          'Test the booking, label printing and tracking experience before committing.',
          'Check whether the courier integrates with your shipping platform or store.',
        ],
      },
      {
        id: 'packaging-and-labels',
        title: 'Packaging: protection, cost and customer experience',
        paragraphs: [
          'Packaging has two jobs: protecting the product in transit and presenting your brand. For transit protection, choose packaging that handles the specific risks of your product category   --   fragile items need void fill, liquid items need sealed pouches or cushioning, and soft goods need protection from moisture. Indian domestic courier handling can be rough; test your packaging by dropping the sealed box from waist height before scaling.',
          'Packaging is a significant per-order cost that many new sellers underestimate. A ₹30 box, ₹10 of bubble wrap, ₹5 for packing tape and ₹8 for the printed label adds ₹53 to your per-order cost before the courier charge. For a ₹300 product, that is 17% of revenue on packaging alone. Source in bulk, standardize to two or three box sizes where possible and track packaging cost per order alongside your shipping rate.',
          'The unboxing experience matters most for repeat purchases and social sharing. A cleanly packed parcel with your brand visible   --   even just a branded tape or a simple printed card   --   reinforces that the customer made a good purchase. This is not about expensive packaging; it is about intention. A handwritten thank-you note costs almost nothing and is remembered.',
        ],
      },
      {
        id: 'cod-and-rto',
        title: 'Managing COD orders and reducing RTO',
        paragraphs: [
          'RTO   --   parcels that cannot be delivered and return to your warehouse   --   is one of the most expensive outcomes in Indian ecommerce. You pay the outbound shipping, the return shipping and lose the revenue from the failed sale. RTO rates above 20% to 25% on a category can make the business unprofitable even at reasonable unit economics. COD orders have significantly higher RTO rates than prepaid orders because the commitment cost to the buyer is zero at the time of purchase.',
          'Reduce RTO with pre-dispatch confirmation: call or WhatsApp the customer to confirm the order before dispatching, particularly for high-value or new customers. This adds a small operational cost but meaningfully reduces RTO. Fake addresses and incorrect pincodes are caught early. Ambivalent customers cancel before dispatch rather than refusing delivery. Some sellers use a WhatsApp Business message with the parcel details and an explicit confirmation link; a non-response triggers a manual review before dispatch.',
          'On Make E Shop, you can configure COD as a payment option alongside prepaid methods. Consider adding a small COD handling charge (₹20 to ₹50) to your COD orders   --   this reduces impulse COD orders from customers who have no intention of paying, while remaining acceptable to customers who genuinely prefer COD. Offer a small prepaid incentive (5% discount or free shipping on prepaid) to shift the mix toward lower-RTO orders.',
        ],
        links: [
          {
            label: 'COD operations and RTO reduction checklist',
            href: '/blog/cod-orders-rto-checklist',
          },
        ],
      },
      {
        id: 'free-shipping-strategy',
        title: 'Free shipping: when to offer it and how to price it',
        paragraphs: [
          'Free shipping is a pricing decision before it is a marketing decision. The shipping cost does not disappear when you offer it for free   --   it moves from the checkout line into your product price or your margin. The question is not whether to offer free shipping but whether the price elasticity of your products supports absorbing the cost and whether the conversion uplift justifies it.',
          'A common and practical approach is a free shipping threshold: free shipping on orders above ₹500 or ₹999. This encourages customers to add more items to reach the threshold (increasing average order value) while ensuring that the smallest orders, where shipping as a percentage of order value is highest, still contribute to delivery costs. Test your threshold against your actual order value distribution   --   set it just above your median order value.',
          'If you offer flat-rate shipping rather than free shipping, set the rate to cover your average shipping cost across all zones rather than your cheapest zone. Undercharging on remote pincode deliveries because your flat rate is calibrated for metro orders creates a margin leak that is easy to miss until you review the numbers. Use Make E Shop shipping zones to set different rates for different delivery regions so the charge more accurately reflects the actual cost.',
        ],
        links: [
          { label: 'Configure shipping zones and rates', href: '/guides/shipping-and-taxes' },
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the cheapest shipping option for ecommerce in India?',
        a: 'For low order volumes, shipping aggregators (Shiprocket, Shyplite and similar) typically offer the most competitive rates without requiring a minimum volume commitment. Rates vary by weight, dimensions and delivery zone. As volume grows, direct courier contracts often become cheaper but require negotiation leverage. Compare rates for your specific weight brackets and zones rather than relying on headline per-kg rates.',
      },
      {
        q: 'How do I handle shipping for COD orders?',
        a: 'Book COD shipments through your courier or aggregator with the COD amount declared. The courier collects cash at delivery and remits it to you on a scheduled cycle (usually weekly). Confirm the remittance schedule and minimum threshold before choosing a COD courier. Add a pre-dispatch confirmation step to reduce RTO, which is significantly higher for COD than prepaid orders.',
      },
      {
        q: 'Should I offer free shipping?',
        a: 'Only if the economics work. Calculate whether your average order value supports absorbing the shipping cost into your margin, or whether you can raise prices enough to cover it without reducing conversion. A free shipping threshold (e.g., free shipping above ₹799) is usually more sustainable than blanket free shipping, as it filters out the smallest orders where shipping cost is a highest percentage of revenue.',
      },
      {
        q: 'What is RTO in ecommerce and how do I reduce it?',
        a: 'RTO (Return to Origin) is a parcel that cannot be delivered and is returned to you. You pay both outbound and return shipping. High RTO rates are often caused by COD orders from low-intent customers, incorrect addresses and unreachable customers. Reduce RTO by confirming COD orders before dispatch, adding a COD handling fee and offering prepaid incentives.',
      },
      {
        q: 'How do I choose between shipping aggregators and direct courier contracts?',
        a: 'Start with an aggregator if you are under 200 to 300 orders per month   --   the multi-courier access, single dashboard and negotiated rates are hard to match individually. Move to direct contracts once you have three to six months of delivery performance data showing which couriers work best for your zones and you have enough volume to negotiate meaningfully.',
      },
    ],
    related: ['cod-orders-rto-checklist', 'online-store-cost-india', 'start-online-store-india'],
    cta: { label: 'Configure shipping zones', href: '/guides/shipping-and-taxes' },
  },
];
