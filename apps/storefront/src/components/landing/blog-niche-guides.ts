import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-07T09:00:00+05:30';

export const NICHE_GUIDES: MarketingArticle[] = [
  {
    slug: 'ecommerce-business-plan-india',
    title: 'How to Write an Ecommerce Business Plan in India: A Working Template',
    description:
      'Build a practical ecommerce business plan for India: market research, unit economics, funding estimates, realistic projections and common mistakes to avoid.',
    category: 'Planning & costs',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A business plan for an online store in India does not need to be a lengthy formal document. It needs to answer six questions clearly: who the customer is, what you will sell, how you will operate, how much it will cost to start and run, where the money comes from, and what success looks like after six and twelve months. Writing those answers down  --  even in a simple spreadsheet  --  forces decisions that most sellers delay until they cause operational problems.',
    takeaways: [
      'Start with unit economics before estimating total revenue. Know the cost of one sale before projecting thousands.',
      'Separate fixed monthly costs from per-order costs so you can calculate break-even at different order volumes.',
      'Review your plan against reality every month in the first year; a plan that is never updated offers no guidance.',
    ],
    sections: [
      {
        id: 'why-write-a-plan',
        title: 'Why write a business plan for a small online store?',
        paragraphs: [
          'Many small sellers skip a business plan because it feels like a corporate formality. The practical reason to write one has nothing to do with investors or bank loans. A written plan forces you to find the gaps in your assumptions before they appear as cash-flow problems or fulfillment failures. If you cannot write down how you will reach customers, you do not yet have a marketing plan. If you cannot estimate the cost of one shipped order, you do not yet know whether your pricing is viable.',
          'An Indian ecommerce business also involves regulatory steps that benefit from early planning: GST registration, payment gateway onboarding and, depending on the product, specific compliance requirements such as FSSAI for food or BIS for certain goods. These take time and affect your launch date. A plan that includes a realistic compliance timeline is more useful than one that assumes approvals happen instantly.',
          'The plan does not need to be long. A focused two-page document that you will actually read and update is more valuable than a thorough fifty-page document that sits in a folder. Use the simplest format that makes the important numbers visible.',
        ],
      },
      {
        id: 'business-plan-sections',
        title: 'The five sections of a working ecommerce business plan',
        paragraphs: [
          'A practical plan for an online store in India covers five areas: market analysis, product strategy, operations, financial projections and marketing. Each section asks a different set of questions, and the answers must be internally consistent. If your market analysis identifies a price-sensitive customer and your product strategy targets a premium price point, one of them needs revision.',
          'Work through the sections in order, but expect to revise earlier sections when later ones reveal a conflict. For example, working out fulfillment costs in the operations section often forces a correction to the margins assumed in the product strategy section. The table below summarizes what belongs in each section of a first-draft plan.',
        ],
        table: {
          caption: 'Ecommerce business plan sections at a glance',
          columns: ['Section', 'Key questions to answer', 'Common first-draft mistake'],
          rows: [
            [
              'Market Analysis',
              'Who is the customer? What are they currently buying? What gap does your offer fill?',
              'Citing large industry reports without evidence of a specific buyer for your specific product',
            ],
            [
              'Product Strategy',
              'What will you sell first? What are the margins? How will you source or make it?',
              'Planning a large catalog before testing whether one product sells',
            ],
            [
              'Operations',
              'How will you receive, store, pack and ship orders? Who handles returns?',
              'Underestimating packaging, shipping and return-logistics costs',
            ],
            [
              'Financial Projections',
              'What are start-up costs, monthly fixed costs and per-order variable costs? When do you break even?',
              'Projecting revenue growth without a customer-acquisition plan to support it',
            ],
            [
              'Marketing Plan',
              'How will the first customers discover your store? What is the cost and expected conversion?',
              'Assuming a store will attract customers automatically once it is published',
            ],
          ],
        },
      },
      {
        id: 'unit-economics',
        title: 'Start with unit economics, not revenue projections',
        paragraphs: [
          'Unit economics means the profit or loss on a single order. Calculate it before estimating monthly or annual revenue. The key numbers are: selling price minus product cost, packaging cost, payment gateway fee (typically 1.5 - 2.5% plus transaction charges for Indian gateways), shipping cost and any marketplace or platform fee. What remains is the gross margin per order. If you offer COD, add the COD handling charge and a realistic estimate of RTO (return-to-origin) rate, which often runs between 15% and 30% for COD orders on new stores.',
          'Once you have gross margin per order, divide your fixed monthly costs  --  platform subscription, domain, advertising, your own time valued at a reasonable rate  --  by that number to find the monthly order volume needed to break even. This calculation often surprises first-time sellers. A store with a 20% gross margin and ₹15,000 in monthly fixed costs needs 75 orders per month before the owner sees any return. That is roughly 2 - 3 orders per day, which is a meaningful customer-acquisition target, not a default outcome.',
          'Work through this calculation for two or three scenarios: low, expected and optimistic order volumes. The low scenario is the stress test. If the business cannot survive four months of low-scenario orders while covering all costs, the plan needs to either reduce fixed costs or improve margins before launch.',
        ],
        checklist: [
          'List every cost that changes with each order: product, packaging, shipping, gateway fee, COD charge.',
          'List every cost that is fixed each month regardless of order volume: platform subscription, domain, advertising, tools.',
          'Calculate gross margin per order and break-even monthly order volume.',
          'Model a realistic RTO rate for COD orders and check whether the plan survives it.',
          'Check whether your selling price is competitive in the market at that margin.',
        ],
      },
      {
        id: 'funding-and-startup-costs',
        title: 'Estimate funding needs honestly',
        paragraphs: [
          'Most small Indian ecommerce businesses are self-funded. The start-up costs typically include: initial inventory purchase, packaging materials, photography, platform subscription (annual plans cost less), domain registration, GST registration (which is free but takes time), and an initial advertising or marketing budget. For most product categories, a first working version of an online store can be tested with ₹50,000 - ₹2,00,000 in initial investment, but the range is wide and depends heavily on inventory requirements.',
          'Working capital is a separate requirement from start-up costs. You will need enough cash to cover fixed costs for the months before the store reaches break-even, plus the cost of replenishing inventory as it sells. If you are offering COD orders, payment settlement typically takes 7 - 14 days after delivery, so your cash flow needs to absorb the gap between packing the order and receiving the payment. Build a simple monthly cash flow estimate that shows the worst month.',
          'If you are approaching a bank or investor, the financial section of your plan needs audited-quality assumptions with clearly stated sources. For a self-funded business, the same rigour is worth applying because the person the numbers most need to convince is you. Optimistic projections that justify a large initial inventory purchase are one of the most common and costly planning errors in Indian ecommerce.',
        ],
      },
      {
        id: 'market-research-india',
        title: 'Practical market research for Indian ecommerce',
        paragraphs: [
          'Primary market research for a small seller does not require surveys or agencies. Talk to ten people who match your intended customer profile and ask what they currently buy, where they buy it and what they find frustrating. Look at the customer reviews on competing products on marketplaces. The complaints in one-star and two-star reviews are a direct list of unmet needs. The questions in the Q&A section show what information buyers cannot find.',
          'Search for your product category on Google India and note which stores appear, what their prices are and what their product pages emphasize. Use Google Trends to understand whether demand is seasonal and whether it is growing. For instance, demand for certain festive gifts spikes sharply in October - November and then drops. A business that launches in December with a plan based on November traffic data will face a difficult first three months.',
          'Competitive pricing analysis should include the total delivered price, not the listed price. Add shipping costs and check whether competitors offer free delivery above a threshold. Indian shoppers compare total checkout price, and an apparently lower listed price that attracts a customer only to show a high shipping charge at checkout creates cart abandonment rather than sales.',
        ],
      },
      {
        id: 'common-mistakes',
        title: 'Common business plan mistakes to avoid',
        paragraphs: [
          'The most common mistake is building a plan around the best-case scenario and treating it as the expected case. Revenue projections that assume rapid growth from month one are rarely questioned in a plan written by an enthusiastic founder. Build your projections bottom-up: how many people will realistically visit the store in month one, what percentage will buy, and what the average order value will be. That calculation is usually more sobering than a top-down market-share projection.',
          'A second common mistake is omitting personal costs. If you are leaving a job or working full-time on the store, the plan should reflect the salary you need to draw eventually and when. A business that shows profit only because the founder works for free is not yet a sustainable business. The plan should show when and at what order volume the business can support a reasonable founder salary.',
          'A third mistake is planning the product and store in detail but leaving marketing as a vague line item. Customer acquisition is the hardest part of running an online store in India. Your plan needs a specific answer to: how will the first 100 customers find the store, what will it cost per customer, and what does that imply for monthly marketing spend? Even rough estimates here are more useful than a plan that simply says "social media and SEO".',
        ],
      },
    ],
    faqs: [
      {
        q: 'How much investment is needed to start an online store in India?',
        a: 'A simple test version of an online store can be started with ₹30,000 - ₹50,000 covering initial inventory for a narrow product range, platform subscription, domain and basic packaging. A more robust launch with photography, advertising budget and sufficient working capital typically requires ₹1,00,000 - ₹3,00,000 depending on the product category and inventory requirements. Capital-intensive categories such as electronics or fashion with many SKUs require significantly more.',
      },
      {
        q: 'Do I need a business plan for a small online store?',
        a: 'You do not need a formal document, but you do need to work through the same questions a business plan asks: who you are selling to, whether the unit economics are viable, how customers will find you, and how much cash you need before the business sustains itself. Skipping this thinking increases the chance of discovering a fundamental problem after spending money on inventory and setup.',
      },
      {
        q: 'What is the profit margin for ecommerce in India?',
        a: 'Gross margins vary widely by category. Fashion and handmade goods can have 50 - 70% gross margins on the product itself, but after shipping, payment gateway fees, packaging and returns, the net contribution per order is often 15 - 30%. Categories with heavy marketplace competition or high RTO rates (COD orders) can see even lower net margins. Calculate your own numbers from actual costs rather than relying on industry averages.',
      },
    ],
    related: [
      'online-store-cost-india',
      'start-online-store-india',
      'gst-registration-online-selling-india',
    ],
    cta: { label: 'Start with current pricing', href: '/pricing' },
  },

  {
    slug: 'sell-jewelry-online-india',
    title: 'How to Sell Jewelry Online in India: BIS Hallmark, Photography and Trust',
    description:
      'Everything you need to sell jewelry online in India: BIS hallmark requirements, photography techniques, trust signals, pricing and handling custom orders.',
    category: 'Industry guides',
    photo: 'boutique-interior',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Jewelry is one of the highest-consideration purchases in Indian ecommerce. Customers cannot touch the piece, test its weight or see it in person before buying. Every element of an online jewelry store  --  from product photography to return policy to certification information  --  either builds or erodes the trust needed to complete that purchase. This guide covers the specific requirements and techniques that separate jewelry stores with strong conversion from those with high browse rates and low sales.',
    takeaways: [
      'BIS hallmarking is mandatory for gold jewelry above certain purity thresholds sold in India; verify current rules with the BIS website before listing.',
      'Jewelry photography requires controlled lighting and macro detail shots that most general product photography guides do not cover.',
      'Trust signals matter more for jewelry than for most other categories because purchase values are high and verification is difficult online.',
    ],
    sections: [
      {
        id: 'bis-hallmark-requirements',
        title: 'BIS hallmark requirements for selling gold jewelry online',
        paragraphs: [
          'The Bureau of Indian Standards (BIS) hallmarking scheme for gold jewelry has undergone significant changes in recent years. As of recent regulations, hallmarking has been made mandatory for gold jewelry and gold artifacts in India. The hallmark includes the BIS logo, purity in fineness (such as 916 for 22 karat), the assaying and hallmarking centre mark, and the six-character Hallmark Unique ID (HUID). Verify the current list of mandatory districts and applicable exemptions on the official BIS website (bis.gov.in) before listing products, as the rollout has been phased by geography and product type.',
          'For online sellers, the practical requirement is that you should not list jewelry as hallmarked unless the actual piece carries a valid hallmark. Each piece sold online should have its HUID recorded so it can be verified by the buyer using the BIS Care app. This traceability is a customer trust feature as well as a compliance requirement. If you sell silver jewelry, hallmarking is currently voluntary but increasingly expected by informed buyers.',
          'For gemstone jewelry, there is no mandatory government certification equivalent to BIS hallmark, but third-party gemological certificates from recognized laboratories such as GIA, IGI or GSI are considered valuable trust signals for higher-value pieces. State in your product listing whether a certificate is included, what it covers and from which laboratory. Do not describe gemstones with quality terms (VS clarity, F color) unless you have documentation to support the claim.',
        ],
        checklist: [
          'Verify current BIS hallmarking requirements on bis.gov.in before listing gold jewelry.',
          'Display the HUID on each gold jewelry product listing.',
          'Include gemological certificates for high-value gemstone pieces.',
          'Do not describe metal purity or gemstone quality without supporting documentation.',
          'Keep physical records of hallmark certificates linked to inventory SKUs.',
        ],
      },
      {
        id: 'trust-signals-jewelry',
        title: 'Building trust signals specific to jewelry',
        paragraphs: [
          'High-consideration purchases need trust signals at every stage of the shopping journey, not just at checkout. For jewelry, this means: certification information on the product page (not buried in an FAQ), a clear and fair return and exchange policy, visible customer reviews that mention product accuracy and packaging, and transparent contact information with responsive support. A buyer considering a ₹8,000 silver pendant needs to believe the seller will be reachable if the product does not match the listing.',
          'Your return policy for jewelry needs to be specific about what qualifies. Many sellers have a blanket "no returns on jewelry for hygiene reasons" policy, but this is frequently challenged when the product does not match the description or arrives damaged. A better approach is to distinguish between change-of-mind returns (where you may set conditions) and returns for incorrect or damaged items (where a reasonable return or replacement policy is good business practice, independent of legal obligations). A clear policy that you actually honor builds more trust than a vague liberal-sounding policy that breaks down in practice.',
          'A "About the maker" section that explains who makes the jewelry and how it is made helps significantly for artisanal, handcrafted or designer pieces. Indian buyers are increasingly aware of the difference between mass-produced and handmade jewelry. If your jewelry is made by artisans or craftspeople, saying so specifically  --  with photographs of the workshop if possible  --  creates a differentiated story that a marketplace seller cannot easily replicate.',
        ],
      },
      {
        id: 'jewelry-photography',
        title: 'Photography techniques for jewelry',
        paragraphs: [
          'Jewelry photography is technically more demanding than most product categories because small details carry disproportionate weight, reflective surfaces catch unwanted light, and scale is difficult to convey. The standard approach for most jewelry is a lightbox or tent that diffuses light from multiple directions, eliminating harsh shadows while keeping detail sharp. Reflective metals need particular care: position lights at 45-degree angles to avoid direct reflection appearing as a blown-out hotspot on the image.',
          'Background choices affect perceived quality significantly. A pure white background is industry standard for the main product image because it shows the piece clearly and is familiar from established jewelry brands. For lifestyle or editorial shots, consider black velvet for high-contrast drama, or textured stone or fabric backgrounds that complement the material. Keep the background consistent within a collection. Use a macro lens attachment for phone photography  --  standard phone cameras struggle to focus closely enough to show gemstone facets or fine metalwork detail.',
          'For rings and bangles, a ring holder or mandrel shows the piece as it would be worn and helps convey size. For necklaces, a bust or display stand avoids the tangled or flat appearance that makes the design hard to read. For earrings, show both individual pieces and how they look when worn together. Always include a scale reference  --  either a hand model wearing the piece or a written measurement  --  because buyers frequently misjudge jewelry size from photos alone.',
        ],
        checklist: [
          'Use a lightbox or diffused light to eliminate harsh reflections on metal.',
          'Photograph every significant angle: front, side, back, clasp, hallmark stamp.',
          'Include a macro detail shot of gemstones or fine metalwork.',
          'Show scale with a worn shot or explicit measurements.',
          'Photograph each metal finish and gemstone color separately  --  do not substitute a recolored image.',
          'Check images on a phone screen at actual display size for sharpness.',
        ],
        links: [
          {
            label: 'General product photography techniques for phone cameras',
            href: '/blog/product-photography-phone',
          },
        ],
      },
      {
        id: 'pricing-strategy-jewelry',
        title: 'Pricing strategy for online jewelry',
        paragraphs: [
          'Jewelry pricing needs to account for metal cost (which fluctuates with commodity prices for gold and silver), making charges, gemstone cost if applicable, hallmarking fees, packaging (which matters significantly for jewelry  --  poor packaging on a high-value item destroys trust), shipping insurance for valuable pieces, and your desired margin. For gold jewelry, it is common to price with a fixed making charge rather than a fixed final price, because the metal component fluctuates. Make sure your store\'s product pages clearly explain the pricing basis if it differs from a simple fixed price.',
          'Price anchoring matters for jewelry more than many categories. If you sell a range from ₹500 silver earrings to ₹25,000 necklaces, the presence of the higher-priced items makes mid-range pieces feel accessible. Present collections in a logical order. Mid-range pricing with strong product pages and trust signals often converts better than the lowest prices in a category, because jewelry buyers are buying quality and trustworthiness as much as the product itself.',
          'Custom and made-to-order jewelry requires a different pricing conversation with the customer before the work begins. Document this clearly on your store: what information you need from the customer, what the process looks like, typical lead time and what happens if the customer is not satisfied with the finished piece. Custom orders often convert better over WhatsApp or email conversation than through a standard product page, so your store can function as a discovery and trust-building channel that leads to an offline conversation.',
        ],
      },
      {
        id: 'custom-orders-jewelry',
        title: 'Handling custom and made-to-order jewelry',
        paragraphs: [
          'Custom jewelry is a significant part of the Indian market  --  from personalized name pendants to engagement rings to bridal sets. If you offer custom work, your store should explain the process clearly enough that a customer can judge whether you are the right maker for their requirement before initiating contact. Include: a portfolio of past custom work, the information you need to begin (design reference, metal preference, finger size, budget), realistic lead times, and your policy on design changes after work has begun.',
          'Advance payment for custom orders is standard practice and justified, since you will be purchasing materials specific to that order. Explain your payment terms clearly  --  a typical structure is 50% advance before work begins and 50% on completion  --  and issue a GST-compliant invoice for each payment. If your store platform supports it, you can collect custom order enquiries through a contact form or WhatsApp Business and process the financial transaction through the store once terms are agreed.',
          'Packaging for custom and high-value pieces should reflect the purchase. A ₹15,000 necklace delivered in a plain plastic bag creates a moment of disappointment that no amount of product quality recovers from. Budget for jewelry boxes, protective padding, tissue, a card and branded packaging tape. Photograph what the unboxing looks like and include this in your store to set expectations and demonstrate that you understand what a gift-quality order looks like.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need BIS hallmark to sell jewelry online?',
        a: 'For gold jewelry, BIS hallmarking is mandatory in India under a phased rollout that has been expanding to more districts. You should verify current requirements on the official BIS website (bis.gov.in) before listing. Silver and other metals currently fall under a voluntary scheme. Do not mark jewelry as hallmarked unless the piece carries a valid BIS hallmark with HUID.',
      },
      {
        q: 'How to photograph jewelry for an online store?',
        a: 'Use a lightbox or tent to diffuse light and eliminate harsh reflections on metal surfaces. Position lights at 45-degree angles to the piece. Use a macro attachment on your phone for close-up detail shots. Photograph every significant angle, include a worn or scale reference shot, and keep backgrounds consistent within a collection. Check images on a phone screen at actual display size before publishing.',
      },
      {
        q: 'What return policy works for online jewelry?',
        a: 'Distinguish between change-of-mind returns and returns for items that do not match the listing or arrive damaged. For the latter, a 7-day return or replacement policy is good practice and builds significantly more trust than a blanket no-return policy. For custom or made-to-order jewelry, state clearly before work begins what happens if the customer is dissatisfied. A clear, fair policy that you actually honor converts better than a loose policy that breaks down.',
      },
    ],
    related: [
      'sell-homemade-products-online-india',
      'product-photography-phone',
      'start-online-store-india',
    ],
    cta: { label: 'Browse jewelry store templates', href: '/templates' },
  },

  {
    slug: 'sell-food-online-india-fssai',
    title: 'How to Sell Food Online in India: FSSAI License, Packaging and Delivery',
    description:
      'A complete guide to selling food online in India: FSSAI license types, food packaging regulations, shelf life, cold chain logistics and delivery for perishables.',
    category: 'Industry guides',
    photo: 'coffee-roaster',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'The Indian food ecommerce market covers everything from artisanal pickles and home-made sweets to packaged snacks and specialty coffee. The regulations governing food businesses are substantive, the logistics for perishable products are complex, and customer expectations around freshness and packaging are high. This guide covers the compliance and operational foundations that a food seller needs before taking the first online order.',
    takeaways: [
      'FSSAI registration or license is mandatory before selling food online in India; the type depends on your annual turnover.',
      'Packaging must display FSSAI license number, ingredient list, allergen information, net quantity, MRP and best-before date.',
      'Perishable food logistics require cold chain or same-day delivery planning that most standard courier partners do not provide.',
    ],
    sections: [
      {
        id: 'fssai-license-types',
        title: 'FSSAI license types: which one do you need?',
        paragraphs: [
          'The Food Safety and Standards Authority of India (FSSAI) requires all food businesses in India to be registered or licensed before operating. The type of registration or license depends primarily on annual turnover, though the nature of the food business (manufacturing, trading, home-based) also affects the category. The process is managed through the FoSCoS (Food Safety Compliance System) portal at foscos.fssai.gov.in.',
          'The table below summarizes the three tiers. Note that these thresholds and rules are updated periodically; verify current requirements on the official FSSAI website (fssai.gov.in) before applying. If you are selling food made at home and your annual turnover is below the basic registration threshold, basic registration is typically the starting point. As your business grows, upgrading to the appropriate license tier is mandatory.',
          'State license is required for food businesses with manufacturing units in one state operating across multiple districts, or for businesses that import or manufacture and distribute within a single state above the basic threshold. Central license applies to larger manufacturers, importers and food business operators that operate across multiple states. Online food aggregators and certain e-commerce food businesses may also require central licensing; check current FoSCoS guidelines for your specific business model.',
        ],
        table: {
          caption: 'FSSAI license types by annual turnover (verify current limits on fssai.gov.in)',
          columns: ['License Type', 'Annual Turnover', 'Validity', 'Key Applies To'],
          rows: [
            [
              'Basic Registration',
              'Up to ₹12 lakh per year',
              '1 - 5 years',
              'Small/home-based food businesses, petty retailers',
            ],
            [
              'State License',
              '₹12 lakh to ₹20 crore per year',
              '1 - 5 years',
              'Mid-size manufacturers, processors, storage, distributors within a state',
            ],
            [
              'Central License',
              'Above ₹20 crore per year',
              '1 - 5 years',
              'Large manufacturers, importers, multi-state operators, e-commerce food businesses above threshold',
            ],
          ],
        },
      },
      {
        id: 'food-packaging-regulations',
        title: 'Food packaging regulations and mandatory labeling',
        paragraphs: [
          'Under the Food Safety and Standards (Labelling and Display) Regulations, packaged food sold in India must carry specific mandatory information. The key requirements include: the name of the food, list of ingredients in descending order of weight, allergen declarations (peanuts, tree nuts, milk, eggs, wheat, soy, fish, shellfish must be declared), net quantity, name and address of manufacturer or importer, country of origin for imported foods, FSSAI license number, MRP (maximum retail price) inclusive of all taxes, and best-before or use-by date.',
          'For food sold online, the product listing on your store must also display this information or make it readily accessible to the buyer before purchase  --  not just on the physical label. The consumer should be able to check ingredients and allergens from the product page. If you sell food that may contain common allergens, make this prominently visible. Failing to disclose allergen information exposes you to significant liability and can cause serious harm.',
          'Packaging materials must be food-safe. Contact the material supplier for certificates of food contact compliance. For home-made food businesses, food-grade packaging is available from packaging suppliers and large stationery retailers. Invest in tamper-evident seals and leak-proof packaging for liquid or semi-liquid products  --  a leaking parcel of pickle or chutney creates returns and negative reviews that are difficult to recover from.',
        ],
        checklist: [
          'Display FSSAI license number on every product label and in the store.',
          'List all ingredients in descending order of weight.',
          'Declare all major allergens prominently.',
          'Include best-before or use-by date  --  do not omit this for home-made products.',
          'Show MRP inclusive of all taxes.',
          'Use food-grade, tamper-evident packaging.',
          'Provide ingredient and allergen information on the product page, not just the physical label.',
        ],
      },
      {
        id: 'shelf-life-and-cold-chain',
        title: 'Shelf life, cold chain and perishable product planning',
        paragraphs: [
          'Understanding the shelf life of your products under different storage and transit conditions is fundamental to food ecommerce. The shelf life you print on your label must be based on actual testing or reasonable evidence for the storage conditions you can guarantee. For products that require refrigeration, the shelf life at ambient temperature during transit is different from the labeled shelf life. If a product labeled "refrigerate after opening, best within 3 months" is shipped without cold packaging in a 35°C Indian summer, the shelf life at the customer end may be significantly shorter.',
          'Cold chain logistics is a specialized segment in India. Standard courier partners such as Delhivery, Bluedart and India Post do not offer temperature-controlled shipping unless you use dedicated cold chain services. For fresh produce, dairy, meat and products requiring refrigeration, you need a cold chain logistics partner. This category of shipping is significantly more expensive and has more restricted pin code coverage than ambient shipping. If your product requires cold chain, verify that the coverage matches your intended market before building your store.',
          'For dry, shelf-stable products such as packaged snacks, pickles, spices, coffee and tea, cold chain is not required. Focus instead on protecting the product from moisture, compression and rough handling during transit. Use rigid packaging for fragile items and desiccant sachets for moisture-sensitive products. Test your packaging by shipping a package to yourself before taking customer orders.',
        ],
      },
      {
        id: 'delivery-logistics-food',
        title: 'Delivery logistics for food ecommerce',
        paragraphs: [
          'Food businesses have delivery constraints that most other ecommerce categories do not. For perishable products, delivery speed is a quality parameter, not just a service feature. A fresh mithai box that takes ten days to deliver is not a viable product, regardless of how good the base product is. When planning your delivery geography, start with pin codes you can serve reliably within your product\'s safe delivery window and expand as you solve the logistics for each zone.',
          'Decide clearly which pin codes you will serve and communicate this transparently in your store. It is better to restrict delivery to serviceable areas and serve those customers well than to take orders nationwide and face high return rates and customer complaints. For products where freshness matters, same-day or next-day delivery within your city is a stronger proposition than pan-India shipping. Many successful food brands start hyper-locally and expand geography as logistics capabilities grow.',
          'For dry and shelf-stable products, pan-India shipping is operationally straightforward. Use reputable courier partners, provide tracking information to customers, and ship with enough time before the best-before date that the customer has a reasonable window to consume the product. As a guideline, do not ship a product that will reach the customer with less than one-third of its labeled shelf life remaining  --  this is a common cause of customer complaints and return requests in food ecommerce.',
        ],
      },
      {
        id: 'building-food-store',
        title: 'Building your food store: descriptions, photos and trust',
        paragraphs: [
          'Food product descriptions need to do more work than descriptions for most other categories because taste and smell cannot be conveyed through a screen. Describe the flavor profile specifically: not just "spicy" but "sharp heat from green chilli with a mild tamarind sourness". Explain the texture, the occasions it suits and what it goes well with. If there is a story behind the recipe  --  a family recipe, a regional tradition, an artisanal process  --  that context often resonates deeply with Indian buyers and can justify a premium price.',
          'Photography for food needs to trigger appetite, but it also needs to accurately represent what the customer will receive. Use natural daylight or warm artificial light that makes food look its best without distorting colors. Show the product itself, the packaging it will arrive in, and the food in a serving context if relevant. If the product is sold by weight, make clear what a typical quantity looks like  --  whether it is a 250g or 500g pack makes a significant visual difference and customers appreciate honesty about portion sizes.',
          'Customer reviews are especially valuable for food ecommerce because taste preference is subjective and new customers have no way to verify quality before purchase. Encourage early customers to leave reviews that describe the taste and freshness. A few specific, credible reviews about the actual product quality are worth more than dozens of generic five-star ratings. Respond to negative reviews about quality or freshness promptly and genuinely  --  how you handle a complaint publicly is itself a trust signal for future buyers.',
        ],
        links: [
          {
            label: 'Photography techniques for product pages',
            href: '/blog/product-photography-phone',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need an FSSAI license to sell food online from home?',
        a: 'Yes. Any food business in India, including home-based food businesses, requires FSSAI registration or license before selling. If your annual turnover is below ₹12 lakh, basic registration applies. Register through the FoSCoS portal (foscos.fssai.gov.in) and display your FSSAI license number on your product labels and store. Verify current turnover thresholds on fssai.gov.in as these are updated periodically.',
      },
      {
        q: 'What packaging is required for selling food online in India?',
        a: 'Packaging must carry: product name, ingredients list, allergen declarations, net quantity, manufacturer details, FSSAI license number, MRP inclusive of taxes, and best-before or use-by date. Packaging material must be food-safe. For online orders, you must also make ingredient and allergen information available on the product listing page before purchase. Tamper-evident packaging is strongly recommended.',
      },
      {
        q: 'Can I sell homemade food on my own website?',
        a: 'Yes, with FSSAI registration and compliant labeling. Your own website gives you full control over presentation, pricing and customer relationships, without marketplace commissions. You will need to handle your own payment processing, shipping and customer support. Cold chain logistics for perishables is a separate operational challenge that you need to solve before taking orders for refrigerated products.',
      },
    ],
    related: [
      'sell-homemade-products-online-india',
      'ecommerce-shipping-strategy-india',
      'start-online-store-india',
    ],
    cta: { label: 'Create your food store', href: '/templates' },
  },

  {
    slug: 'first-100-customers-online-store',
    title: 'How to Get Your First 100 Customers for a New Online Store in India',
    description:
      'Practical strategies to acquire your first 100 customers in India: existing network, WhatsApp broadcasting, Instagram, local marketing, Google My Business and what not to do.',
    category: 'Marketing',
    photo: 'checkout-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'The first 100 customers are the hardest. You have no reviews, no word-of-mouth momentum and no search rankings. Every new store starts from zero. The strategies that work at this stage are mostly personal, specific and unglamorous  --  they involve direct outreach, local visibility and earning each customer individually rather than attracting customers at scale. This guide focuses on what actually works for Indian sellers with limited budgets in the first three months.',
    takeaways: [
      'Your first customers will almost always come from people who already know you or who you actively reach, not from search engines or social media algorithms.',
      'Free channels take time to build. Paid advertising requires testing and a minimum budget to gather meaningful data.',
      'Focus on making the first 20 - 30 customers genuinely happy before optimizing for scale.',
    ],
    sections: [
      {
        id: 'existing-network',
        title: 'Start with your existing network',
        paragraphs: [
          'The fastest path to your first customers is through people who already trust you. This is not a marketing tactic  --  it is a reality of how purchasing decisions work. Tell everyone in your personal and professional network that you have launched a store. Be specific about what you sell and who it is for. A message that says "I launched an online store selling handmade Rajasthani jewelry  --  if you know anyone who would love this, I would be grateful for a share" is more actionable than a generic store announcement.',
          'Ask for honest feedback, not just purchases. Early customers from your network who tell you that the checkout was confusing or the size guide was unclear are giving you more valuable information than customers who silently abandon. Treat the first twenty orders as a learning process and document every friction point. Those improvements will convert the next hundred customers more effectively than any marketing spend.',
          'Be prepared for some people not to buy from their friend or family member\'s store. This is normal and not a signal about your product. The same person who does not buy from you may recommend you to someone else who becomes a loyal customer. Keep your outreach genuine and without pressure, and you will not damage relationships even when they do not convert immediately.',
        ],
        checklist: [
          'Send personal messages to friends, family and former colleagues explaining what you sell.',
          'Post on your personal social media profiles with specific details about what the store offers.',
          'Ask contacts if they know anyone who would benefit from the product.',
          'Follow up with everyone who expressed interest but did not buy; circumstances change.',
          'Request honest feedback from every early customer.',
        ],
      },
      {
        id: 'whatsapp-marketing',
        title: 'WhatsApp for local and community marketing',
        paragraphs: [
          'WhatsApp is the most used messaging platform in India and a highly effective early-stage marketing channel. Set up WhatsApp Business with a complete profile: store name, category, description, address (or service area), website link and business hours. The catalog feature lets you show up to 500 products directly in WhatsApp. Customers can browse, ask questions and place enquiries without leaving the app.',
          'Build a broadcast list of people who have opted to receive updates from your store. The critical word is opted  --  sending unsolicited broadcast messages to people who have not agreed to receive them will get you blocked and can harm your phone number\'s messaging reputation. Start by asking your existing customers and contacts whether they want to receive updates, and send broadcasts only to that list. A well-managed broadcast of 50 genuinely interested people outperforms a 500-person blast that generates block requests.',
          'Neighborhood and community WhatsApp groups can be valuable if you participate genuinely rather than just dropping promotional messages. In many Indian residential societies, schools and hobby groups, there is an existing culture of sharing local business recommendations. Become a helpful participant in these communities and share your store when it is genuinely relevant to a conversation. Administrators increasingly remove members who only post promotional content without contributing.',
        ],
      },
      {
        id: 'instagram-and-social',
        title: 'Instagram and social media for organic reach',
        paragraphs: [
          'Instagram is well-suited to visually strong products: food, fashion, jewelry, home decor, art. The challenge at launch is that you have few followers and the algorithm prioritizes accounts with engagement history. Building an Instagram presence takes consistent effort over months, not days. Set realistic expectations: organic Instagram will not drive significant traffic in your first thirty days unless you are already a person with an established audience.',
          'What Instagram does well for a new store is build a visual portfolio that potential customers can browse to form an impression of your brand. Post consistently  --  every two to three days is sustainable for most single-person businesses  --  with a mix of product shots, behind-the-scenes content and genuinely useful posts for your audience. Use Reels for wider reach since the platform currently prioritizes short video content. Use all ten relevant hashtags, focus on specific niche hashtags rather than overly broad ones, and engage with comments and DMs promptly.',
          'Cross-promotion with complementary, non-competing small businesses is an underused tactic for new stores. If you sell handmade candles, a collaboration post with an independent home decor seller reaches their audience while theirs reaches yours. These collaborations work best when both audiences are genuinely relevant and both parties invest roughly equal effort. Avoid arrangements that feel transactional to the audience  --  genuine enthusiasm about a collaborator\'s product is more effective than a forced exchange post.',
        ],
        links: [
          {
            label: 'Instagram selling guide for online stores',
            href: '/blog/instagram-selling-guide-online-store',
          },
        ],
      },
      {
        id: 'google-my-business-and-local',
        title: 'Google My Business and local visibility',
        paragraphs: [
          'If you sell to local customers  --  either through delivery within your city or through any offline presence  --  a Google Business Profile (formerly Google My Business) is a free and high-value marketing investment. Set up a profile with your store name, category, service area, website and phone number. Even a fully online store with delivery in a specific city can appear in local search results for queries like "buy artisanal coffee online Pune" or "handmade jewelry shop Jaipur".',
          'Ask every happy customer to leave a Google review. A business with twenty genuine, specific reviews outranks a business with no reviews for local search queries. Make asking for a review part of your post-purchase communication  --  a simple WhatsApp message after the customer receives and presumably likes the product, with a direct link to your Google review page, converts well. Respond to every review, positive or negative, professionally and specifically.',
          'Local online communities  --  neighborhood Facebook groups, local subreddits, city-specific forums  --  can be effective for reaching customers in your service area. As with WhatsApp groups, participate genuinely before promoting. If you answer questions, provide useful information and share your expertise about your product category, promotional posts are received very differently than if the first message in your account history is an advertisement.',
        ],
      },
      {
        id: 'referral-and-content',
        title: 'Referral programs and content marketing',
        paragraphs: [
          'A simple referral program  --  give a customer a reason to recommend you to a friend  --  is one of the highest-ROI marketing tactics for a small store because acquisition cost is paid as a discount on a sale that would not otherwise have happened. The program does not need to be complex: "Share this store with a friend and you both get ₹100 off your next order" is enough to start. Make the referral link or code easy to share via WhatsApp. Track which referrals convert so you can measure the program\'s actual value.',
          'Content marketing  --  writing useful articles or making useful videos about topics your potential customers search for  --  builds search traffic over time. It does not deliver quick results. A well-written blog post optimized for a specific search term can begin attracting search traffic within three to six months and continue doing so for years. For food sellers, recipes using your product. For clothing sellers, styling guides. For specialty product sellers, buying guides or use-case explanations. The key is to write content that is genuinely useful to the reader, not content that is primarily about your product.',
          'Email marketing is the channel that consistently shows the highest ROI in ecommerce, but it requires a list to be effective. Start building your email list from day one. Offer an incentive  --  a discount code, a useful guide or early access  --  to encourage visitors to subscribe. Send useful emails to your list consistently, not just sales announcements. A list of 500 genuinely engaged subscribers will generate more revenue than a list of 5,000 people who ignore every message.',
        ],
      },
      {
        id: 'what-not-to-do',
        title: 'What not to do: common early-stage marketing mistakes',
        paragraphs: [
          'Buying followers, likes or engagement on Instagram or other platforms is a waste of money that makes your account look worse to real potential customers. The engagement rate on an account with 10,000 bought followers and 50 real likes per post is visibly suspicious to anyone who knows what healthy engagement looks like. More importantly, bought followers never buy products. The only metric that matters for your business is sales, and bought social proof does not produce sales.',
          'Running paid advertising (Meta Ads or Google Ads) before your store is fully ready and before you understand your customer is an expensive way to discover that the store does not convert. Advertising amplifies what is already there: if the product pages are incomplete, the checkout friction is high or the target audience is poorly defined, you will spend money confirming that the store does not work rather than generating sales. Wait until you have made at least 20 - 30 organic sales before introducing paid advertising, and start with a small daily budget (₹300 - ₹500) to gather data before scaling.',
          'Spamming groups and communities with promotional content repeatedly is counter-productive. It damages your reputation in those communities and can get you removed. Building a presence in a community takes time and genuine participation. If you are not willing to participate authentically in a community over time, it is not the right channel for your business  --  not every channel works for every product or seller.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How long does it take to get first customers for an online store?',
        a: 'With active personal outreach to your existing network, first customers typically come within the first one to two weeks. Without active outreach  --  relying only on the store being live  --  it can take months or never happen. The speed of acquiring your first customers is almost entirely determined by how actively you tell people about the store, not by the quality of the store itself.',
      },
      {
        q: 'Should I spend on ads for a new online store?',
        a: 'Not before you have made at least 20 - 30 organic sales and understand who your customer is. Run ads before this and you will pay to confirm that the store does not yet convert. After achieving organic proof of concept, start with a small daily budget (₹300 - ₹500) on one platform, test rigorously, and scale only what shows positive return. Many small Indian stores grow entirely without paid advertising in their first year.',
      },
      {
        q: 'How to promote online store for free in India?',
        a: 'The highest-impact free channels for Indian online stores are: personal outreach to your network, WhatsApp Business with opted-in broadcast lists, Instagram with consistent posting, Google Business Profile for local visibility, and participation in relevant online communities. Content marketing (blog posts, videos) builds free search traffic over time. None of these deliver overnight results, but they build durable customer acquisition without ongoing cost.',
      },
    ],
    related: [
      'instagram-selling-guide-online-store',
      'start-online-store-india',
      'ecommerce-seo-checklist-india',
    ],
    cta: { label: 'Launch your store today', href: '/templates' },
  },

  {
    slug: 'whatsapp-business-ecommerce-india',
    title: 'WhatsApp Business for Ecommerce in India: Orders, Support and Marketing',
    description:
      'Use WhatsApp Business effectively for your Indian online store: catalog setup, order notifications, customer support workflows, broadcast marketing and measuring results.',
    category: 'Marketing',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'WhatsApp is used by over 500 million people in India and is the primary communication channel for a large share of Indian online shoppers. For small and mid-size ecommerce businesses, WhatsApp Business offers an accessible way to show products, respond to customer questions, send order updates and market to existing customers. Used well, it can be your most personal and high-converting marketing channel. Used poorly, it generates block requests and damages customer relationships.',
    takeaways: [
      'WhatsApp Business is free and significantly more personal than email for Indian customers  --  set it up before your first order.',
      'Only send broadcast messages to customers who have opted in to receive them; unsolicited blasts damage your sender reputation.',
      'Measure WhatsApp as a channel by tracking enquiries that convert to orders, not just message counts.',
    ],
    sections: [
      {
        id: 'setup-whatsapp-business',
        title: 'Setting up WhatsApp Business for your store',
        paragraphs: [
          'WhatsApp Business is a free app available on Android and iOS. Download it and register with a phone number dedicated to your business  --  do not use your personal WhatsApp number if you can avoid it, because mixing personal and business messaging creates confusion and limits some business features. Set up your business profile completely: business name (use your store name exactly as it appears on your website), category, description that explains what you sell and where you deliver, website URL and business hours.',
          'The catalog feature lets you list up to 500 products with photos, descriptions, prices and links. Add your key products to the catalog so that when a customer contacts you, they can browse your offerings directly in the chat without needing to visit your website. Update prices in the catalog whenever they change. If a product is out of stock, mark it unavailable rather than deleting it  --  this preserves the product entry for when stock returns.',
          'Automated messages save significant time for a small business. Set a greeting message that fires when someone messages you for the first time, with a brief introduction and what to expect. Set an away message for outside business hours so customers know when to expect a reply. Use quick replies to save responses to frequently asked questions  --  your return policy, delivery timeline and payment options are good candidates. These automations handle the most common customer queries without manual effort.',
        ],
        checklist: [
          'Register with a dedicated business phone number.',
          'Complete the business profile: name, category, description, website, hours.',
          'Add key products to the catalog with accurate prices and photos.',
          'Set up greeting message, away message and quick replies for FAQs.',
          'Pin your most important quick replies for fast access during busy periods.',
        ],
      },
      {
        id: 'whatsapp-vs-api',
        title: 'WhatsApp Business app vs WhatsApp Business API: choosing the right tool',
        paragraphs: [
          'The free WhatsApp Business app is suitable for most small ecommerce businesses handling up to a few hundred customer conversations per month. It runs on a single device (or up to four linked devices) and is managed manually. The WhatsApp Business API is a programmatic interface that enables integration with CRM systems, automated messaging at scale and multi-agent support. It requires a business solution provider (BSP) for access and involves per-message costs for certain message types.',
          'For most sellers using a platform like Make E Shop in their first two years, the free WhatsApp Business app is sufficient. Consider moving to API-based solutions when: you need to send automated order status updates to hundreds of customers per day, you have multiple customer support agents who need to access the same WhatsApp number simultaneously, or you want deep integration with your order management system.',
          'The table below summarizes the key differences to help you decide.',
        ],
        table: {
          caption: 'WhatsApp Business app vs WhatsApp Business API',
          columns: ['Feature', 'WhatsApp Business App', 'WhatsApp Business API'],
          rows: [
            ['Cost', 'Free', 'Via BSP  --  per-conversation charges apply for some message types'],
            ['Setup', 'Download app, 10 minutes', 'Via BSP, requires approval from Meta'],
            ['Devices', 'Up to 4 linked devices', 'Multiple agents via BSP dashboard'],
            [
              'Broadcast limit',
              'Up to 256 contacts per broadcast (opted-in contacts only)',
              'Large-scale broadcasts possible',
            ],
            [
              'Automation',
              'Basic: greeting, away message, quick replies',
              'Full flow automation, chatbots, integrations',
            ],
            [
              'Order integration',
              'Manual, copy-paste order details',
              'Can integrate with ecommerce platform via API',
            ],
            [
              'Analytics',
              'Basic message delivery statistics',
              'Detailed per-message and campaign analytics',
            ],
            [
              'Right for',
              'Stores with up to ~200 customer conversations/month',
              'Stores needing scale, multi-agent support or deep automation',
            ],
          ],
        },
      },
      {
        id: 'order-notifications-support',
        title: 'Order notifications and customer support on WhatsApp',
        paragraphs: [
          'Many Indian customers prefer WhatsApp communication over email for order updates. You can send order confirmation, shipping and delivery updates manually via WhatsApp for small order volumes. The practical workflow: when an order is placed, send a WhatsApp message to the customer\'s number with order ID, items ordered and expected dispatch date. When the order ships, send tracking information. When delivered, send a brief message asking if everything arrived well and inviting them to reach out with any questions.',
          'This personal approach takes a few minutes per order but creates a customer experience that feels very different from automated email. Customers who receive genuine, responsive WhatsApp communication are significantly more likely to leave positive reviews, refer friends and return for repeat purchases. For the first 50 - 100 orders, this manual personal approach is worth the time investment.',
          'For customer support queries, WhatsApp enables quick resolution of common issues: wrong item received, damaged packaging, delivery delay questions. Resolve these quickly and generously on WhatsApp rather than asking customers to email or fill a form. The speed of resolution matters as much as the outcome. A customer whose issue is resolved within two hours over WhatsApp is very likely to buy again; one who waits three days for an email reply, even if the resolution is fair, is not.',
        ],
      },
      {
        id: 'broadcast-marketing',
        title: 'Broadcast lists for marketing to existing customers',
        paragraphs: [
          'The WhatsApp Business broadcast feature lets you send one message to multiple contacts simultaneously, with each recipient receiving it as a private message (not a group chat). This is fundamentally different from group messages and far more personal from the recipient\'s perspective. The key constraint: a broadcast only reaches contacts who have your business number saved in their phone. This is both a limitation and a quality filter  --  it ensures your broadcasts reach people who chose to save your number.',
          'Build your broadcast lists by asking customers at the right moment to save your WhatsApp number and opt in to updates. This can be a line in your post-purchase message: "Save this number if you would like to hear about new arrivals and offers." Never add someone to a broadcast list without their knowledge. Keep your broadcast lists segmented if possible  --  customers who bought jewelry may not be interested in a new line of home decor, and sending irrelevant content increases unsubscribes.',
          'Broadcast frequency matters enormously. One well-crafted, relevant message per week or fortnight is appreciated. Daily promotional blasts  --  even to genuinely interested customers  --  produce diminishing returns and rising block rates. The best performing WhatsApp broadcasts for Indian ecommerce tend to combine a relevant image (new arrival, festival offer) with a specific, actionable message, a clear link and no more than three to four lines of text. Measure success by conversations started and orders placed from broadcast periods, not just delivery rates.',
        ],
      },
      {
        id: 'whatsapp-payments-and-measuring',
        title: 'WhatsApp Pay and measuring WhatsApp as a channel',
        paragraphs: [
          'WhatsApp Pay, powered by UPI, allows Indian users to send and receive payments within WhatsApp. For small food, craft or made-to-order sellers who take orders over WhatsApp, the ability to request payment directly within the conversation reduces friction significantly. The customer does not need to navigate to a separate website. However, for most established online store businesses, it is better to direct customers to your store\'s checkout, where orders are properly tracked, inventory is updated and invoices are automatically generated.',
          'Use WhatsApp Pay for: custom order deposits, COD alternatives for local delivery where you need advance payment, or one-off payments from customers you know personally. Use your store checkout for: standardized product orders, customers you do not know personally, and any transaction where you need a formal GST-compliant invoice and automatic order record. The two are not mutually exclusive  --  many sellers use both depending on the customer and order type.',
          'Measure WhatsApp as a business channel by tracking: the number of conversations that result in an order (conversion rate), the revenue attributable to WhatsApp-originated orders, the response time to customer messages, and the customer satisfaction of customers who interact via WhatsApp. If your WhatsApp conversations are not converting to orders, review whether the catalog is complete and accurate, whether response times are fast enough, and whether the conversation is making it easy for the customer to place an order through your store.',
        ],
        links: [
          {
            label: 'Getting your first 100 customers using WhatsApp and other channels',
            href: '/blog/first-100-customers-online-store',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I take orders on WhatsApp?',
        a: 'Yes, many Indian sellers take orders directly over WhatsApp, especially for custom, made-to-order or high-consideration products where a conversation helps close the sale. For standardized products, it is more efficient to direct customers to your online store checkout where inventory, invoicing and payment are handled automatically. You can use WhatsApp as a discovery and trust-building channel that leads to a store checkout.',
      },
      {
        q: 'Is WhatsApp Business free for online stores?',
        a: 'The WhatsApp Business app is free to download and use. It includes catalog, automated messages, quick replies and broadcast lists. The WhatsApp Business API, which enables larger-scale automation and integrations, requires access through a Business Solution Provider and involves per-conversation charges for certain message types. For most small to mid-size Indian stores, the free app is sufficient.',
      },
      {
        q: 'How to send order updates on WhatsApp?',
        a: 'With the free WhatsApp Business app, send order updates manually: a confirmation message when the order is received, a shipping message with tracking details when dispatched, and a delivery follow-up message. For higher order volumes, the WhatsApp Business API (via a BSP) can automate these notifications by integrating with your order management system. Some BSPs offer plug-and-play integrations with popular Indian ecommerce platforms.',
      },
    ],
    related: [
      'first-100-customers-online-store',
      'instagram-selling-guide-online-store',
      'cod-orders-rto-checklist',
    ],
    cta: { label: 'Start your online store', href: '/templates' },
  },
];
