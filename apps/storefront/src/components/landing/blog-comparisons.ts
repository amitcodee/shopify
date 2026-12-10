import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-07T09:00:00+05:30';

export const COMPARISON_ARTICLES: MarketingArticle[] = [
  {
    slug: 'woocommerce-vs-makeeshop-india',
    title: 'WooCommerce vs Make E Shop for Indian Sellers: An Honest Comparison',
    description:
      'Compare WooCommerce and Make E Shop for your Indian online store. Hosting costs, setup time, payment support, maintenance burden and total cost of ownership for small businesses.',
    category: 'Platform comparison',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'WooCommerce is a powerful open-source plugin that gives you full control over your store, but that control comes with real ongoing costs: hosting, security patches, plugin compatibility and developer time. Make E Shop is a hosted platform built specifically for the Indian market with UPI, Razorpay and local shipping built in from day one. The right choice depends on your technical comfort, budget for maintenance and how much time you want to spend running infrastructure versus selling.',
    takeaways: [
      'WooCommerce has no monthly fee, but hosting, SSL, premium plugins and developer support make the real cost much higher than zero.',
      'Make E Shop handles hosting, security and payment gateway integrations so you focus on products and customers.',
      'If you have a WordPress developer on hand and need deep customisation, WooCommerce is worth considering. For most Indian SMBs starting out, a hosted platform removes friction that kills early momentum.',
    ],
    sections: [
      {
        id: 'what-is-each-platform',
        title: '1. What each platform actually is',
        paragraphs: [
          'WooCommerce is a free, open-source plugin for WordPress. It turns any WordPress site into an online store. Because WordPress itself is free and WooCommerce is free, the headline cost is zero  --  but you must supply hosting, a domain, an SSL certificate, a payment gateway plugin, a shipping plugin and usually several premium extensions before you have a functional store. Each of those has its own price, renewal cycle and compatibility requirements.',
          'Make E Shop is a hosted ecommerce platform designed for Indian sellers. The storefront, checkout, order management, payment gateway connections and basic shipping tools come bundled in one subscription. You do not manage a server, apply WordPress updates or worry about plugin conflicts. The trade-off is that customisation is bounded by what the platform supports.',
          'Neither is universally better. WooCommerce suits sellers who want complete flexibility and have the technical capacity (or budget to hire it). Make E Shop suits sellers who want to start quickly, keep overheads predictable and avoid infrastructure management.',
        ],
      },
      {
        id: 'cost-comparison',
        title: '2. Real costs for an Indian small business',
        paragraphs: [
          'The table below shows a realistic cost breakdown for a small Indian store with 50-200 products over the first year. WooCommerce figures use common choices: a shared hosting plan from a mid-tier Indian host, a premium page builder, a Razorpay or PayU WooCommerce plugin, a shipping plugin with Shiprocket integration, and an SSL certificate. These are not worst-case figures; they represent a typical functional setup.',
          'Make E Shop costs are based on the published plan pricing. Payment gateway transaction fees apply on both platforms  --  that cost is identical regardless of which platform you use, so it is excluded from the comparison. Developer time is excluded from Make E Shop because platform maintenance does not require it; it is included for WooCommerce as a realistic annual estimate for updates, fixes and plugin conflicts.',
          'Hidden WooCommerce costs that frequently surprise new store owners include premium theme updates, Cloudflare or CDN setup for speed, database backup plugins, security plugins (Wordfence or similar), and emergency developer support when a plugin update breaks checkout. Budget for these before choosing WooCommerce on cost grounds alone.',
        ],
        table: {
          caption: 'Estimated first-year costs for a small Indian store (INR, approximate)',
          columns: ['Cost Item', 'WooCommerce', 'Make E Shop'],
          rows: [
            ['Platform license', 'Free', 'Included in plan'],
            ['Hosting (annual)', '3,000  -  8,000', 'Included'],
            ['SSL certificate', '0  -  2,000', 'Included'],
            ['Premium theme', '3,000  -  8,000', 'Included templates'],
            ['Payment gateway plugin', '0  -  3,000', 'Included'],
            ['Shipping integration plugin', '2,000  -  6,000', 'Included'],
            ['Developer time (updates/fixes)', '10,000  -  40,000', 'Not required'],
            ['Platform subscription', 'None', '12,000  -  36,000'],
            ['Estimated first-year total', '18,000  -  67,000+', '12,000  -  36,000'],
          ],
        },
      },
      {
        id: 'payments-and-shipping-india',
        title: '3. Payments and shipping for Indian customers',
        paragraphs: [
          'Indian shoppers overwhelmingly prefer UPI, followed by cards and net banking. WooCommerce supports Razorpay, PayU, Cashfree and others through third-party plugins. These plugins are generally reliable but require separate installation, activation, API key configuration and periodic updates when the gateway changes its API. If a plugin update breaks your checkout over a weekend, you need a developer available.',
          'Make E Shop connects to Razorpay, PayU, Cashfree, PhonePe and Paytm through the platform settings panel. There is no plugin to install. Gateway updates are handled by the platform. For Cash on Delivery, which still accounts for a significant share of Indian ecommerce orders, Make E Shop has built-in COD support with configurable availability by pincode.',
          'For shipping, WooCommerce requires a plugin (Shiprocket WooCommerce, NimbusPost or similar) to get rate calculation, label printing and tracking. Make E Shop has shipping carrier integrations built in. If you use a custom courier or handle delivery yourself, both platforms can accommodate that through flat-rate or manual shipping rules.',
        ],
      },
      {
        id: 'maintenance-and-security',
        title: '4. Maintenance burden and security',
        paragraphs: [
          'WordPress and WooCommerce release updates regularly. Core WordPress updates, WooCommerce updates and individual plugin updates do not always happen at the same time. A plugin that worked with WooCommerce 8.x may have a bug with 9.x. Testing updates on a staging site before applying them to your live store is best practice  --  but most small business owners skip this step and discover breakages in production.',
          'Security is a real concern for self-hosted WordPress stores. WordPress is the most targeted CMS on the internet because its market share makes it a high-value attack surface. You need a security plugin, a firewall, regular malware scans and a plan for what happens if your site is compromised. For a small Indian retailer, this is significant overhead on top of actually running the business.',
          'Make E Shop handles platform security, PCI compliance for payment data and server uptime as part of the subscription. You are responsible for your own account security (strong password, 2FA) and the content you publish. The maintenance burden on the seller side is close to zero.',
        ],
      },
      {
        id: 'customisation-and-flexibility',
        title: '5. Customisation and long-term flexibility',
        paragraphs: [
          "WooCommerce's biggest genuine advantage is flexibility. You can install any plugin, modify any template, write custom code and integrate with almost any third-party system. For a business with unusual requirements  --  a complex B2B pricing model, a highly customised product configurator, or a need to deeply integrate with an ERP  --  WooCommerce with a good WordPress developer is a legitimate choice.",
          "Make E Shop offers customisation within the platform's design and app ecosystem. For the majority of Indian SMBs selling physical or digital products to consumers, the platform's built-in tools cover everything needed. If you later need something the platform does not support, migration to a self-hosted setup is possible though it requires planning.",
          'Consider your likely trajectory before choosing. If your business plan involves significant technical differentiation in the store itself, WooCommerce gives you more room. If your differentiation is in your products, pricing and customer service, a hosted platform lets you focus there instead of on infrastructure.',
        ],
      },
      {
        id: 'woocommerce-vs-makeeshop-verdict',
        title: '6. Which should you choose?',
        paragraphs: [
          'Choose WooCommerce if you already have a WordPress site, have a developer relationship you trust, need deep customisation that hosted platforms do not offer, or are building something that is more web application than standard store. Budget honestly for the total cost including developer time before deciding that "free" makes it cheaper.',
          'Choose Make E Shop if you want to launch quickly, keep your costs predictable, avoid server and plugin maintenance, and get Indian payment methods and shipping working without technical effort. The platform is built for the Indian market, which means features like COD control by PIN code, GST invoice generation and UPI payment gateways are first-class rather than afterthoughts bolted on with plugins. There is no courier aggregator connection yet: you add the courier and tracking number to each shipment yourself.',
          "If you are genuinely unsure, start with the Make E Shop free trial. You can build and test your store without committing. If you later decide you need WooCommerce's flexibility, your product data can be exported. Starting simple and moving to complexity is easier than the reverse.",
        ],
      },
    ],
    faqs: [
      {
        q: 'Is WooCommerce really free for Indian sellers?',
        a: 'The WooCommerce plugin itself is free, but a functional store requires paid hosting, an SSL certificate, payment gateway plugins, shipping plugins and usually a premium theme. For a small Indian store, realistic first-year costs including developer time for setup and maintenance are typically between INR 18,000 and INR 67,000 or more. Always calculate the total cost of ownership, not just the platform license.',
      },
      {
        q: 'Can WooCommerce handle Indian payment methods like UPI?',
        a: 'Yes, through third-party plugins for Razorpay, PayU, Cashfree and others. These plugins support UPI, net banking and cards. The payment experience for customers is similar to Make E Shop. The difference is that you must install, configure and maintain these plugins yourself, and keep them updated when gateways change their APIs.',
      },
      {
        q: 'Does Make E Shop support custom domain names?',
        a: 'Yes. You connect your own domain name through the platform settings. Make E Shop provides a subdomain for testing and development, but your live store can run on any domain you own. SSL is handled automatically.',
      },
      {
        q: 'Can I migrate from WooCommerce to Make E Shop later?',
        a: 'Yes. Product data, customer data and order history can be exported from WooCommerce in standard CSV formats that Make E Shop can import. The migration requires some work  --  especially for custom product attributes and historical order data  --  but it is straightforward for most standard stores.',
      },
    ],
    related: [
      'start-online-store-india',
      'online-store-cost-india',
      'best-ecommerce-platform-india-2027',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },

  {
    slug: 'marketplace-vs-own-store-india',
    title: 'Amazon and Flipkart vs Your Own Store: What Indian Sellers Need to Know',
    description:
      'Should you sell on Amazon India and Flipkart or build your own online store? A practical comparison of fees, control, customer ownership and long-term business health for Indian sellers.',
    category: 'Platform comparison',
    photo: 'shipping-boxes',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Amazon and Flipkart give you immediate access to millions of shoppers but take a significant share of your revenue, control your customer relationships and can change rules or delist your products at any time. Your own store gives you full margin, your own customer list and a brand you control  --  but you are responsible for driving traffic. Most successful Indian sellers use both: marketplaces for discovery and volume, their own store for margin and loyalty.',
    takeaways: [
      'Marketplace fees in India typically run 15 - 40% of the sale price when you include referral fees, fulfillment and advertising spend.',
      'You do not own your customer relationship on a marketplace  --  you cannot email buyers or build a loyalty programme.',
      'Your own store takes longer to build an audience but generates higher margins and compounds over time through repeat purchases and referrals.',
    ],
    sections: [
      {
        id: 'marketplace-reality-india',
        title: '1. What selling on Amazon and Flipkart actually looks like',
        paragraphs: [
          'Amazon India and Flipkart together account for a large share of Indian ecommerce GMV. Listing on them puts your products in front of an enormous audience with an established checkout and payment infrastructure. For many categories  --  electronics accessories, books, household goods, commodity apparel  --  marketplace presence is essential to reach the volume of shoppers who start their search there.',
          'The practical experience for a small seller is more complicated. You compete directly against thousands of other sellers offering similar products, often including Amazon\'s own private label brands. The buy box  --  the default "Add to Cart" button  --  goes to the seller with the best combination of price, fulfillment speed and seller rating. If you are not using Fulfilled by Amazon (FBA) or Flipkart Fulfillment, your visibility and conversion rate are lower.',
          'Marketplaces set the rules and change them. Commission structures are revised periodically. Category fees shift. Advertising spend is increasingly necessary to maintain visibility even for organic listings. A seller who built a profitable business on marketplace economics in 2022 may find those margins compressed significantly by 2026.',
        ],
      },
      {
        id: 'fee-comparison',
        title: '2. The real cost of selling on marketplaces',
        paragraphs: [
          "The table below shows a typical cost breakdown for selling a product priced at INR 1,000 on Amazon India versus your own store. Marketplace figures use Amazon's fee structure for a common category (home and kitchen). Advertising spend is estimated as a percentage of sales  --  it varies hugely by category and seller, but zero-spend visibility on Amazon is increasingly unrealistic for new or small sellers.",
          'Own store costs assume a Make E Shop plan and standard Razorpay transaction fees. Traffic acquisition is shown as a range because it depends heavily on your marketing approach. Organic SEO and social media content cost time but not direct spend; paid advertising costs both. Many own-store sellers start with organic traffic and social media before investing in ads.',
          'The comparison is not simply "own store wins on margin." Marketplaces provide traffic you would otherwise have to earn or buy. The question is whether the fee and control trade-off makes sense for your business model and your products.',
        ],
        table: {
          caption: 'Estimated cost per INR 1,000 order: Amazon India vs own store (approximate)',
          columns: ['Cost Component', 'Amazon India', 'Make E Shop (own store)'],
          rows: [
            ['Referral / platform fee', '80  -  150 (8 - 15%)', '30  -  60 (plan cost per order)'],
            [
              'Fulfillment fee (FBA/own)',
              '50  -  120 (FBA) / 40  -  80 (own courier)',
              '40  -  80 (own courier)',
            ],
            [
              'Advertising spend (est.)',
              '80  -  200 (8 - 20% common for new sellers)',
              '0  -  150 (varies by channel)',
            ],
            ['Payment gateway fee', 'Included in fees', '20  -  25 (2 - 2.5%)'],
            ['Estimated total cost', '210  -  470 (21 - 47%)', '90  -  315 (9 - 31%)'],
            ['Estimated net margin', '530  -  790', '685  -  910'],
          ],
        },
      },
      {
        id: 'customer-ownership',
        title: '3. Customer ownership: the most important long-term difference',
        paragraphs: [
          "When someone buys from your Amazon or Flipkart listing, they are Amazon's or Flipkart's customer. You cannot see their email address. You cannot send them a follow-up message about a new product. You cannot build a loyalty programme or offer them a discount for a repeat purchase. The platform owns the relationship and can change how that relationship works at any time.",
          'When someone buys from your own store, you have their contact information (with consent), their purchase history and the ability to reach them again. This compounds over time. A customer who buys three times is worth far more than three single-purchase customers. Email marketing to existing customers consistently outperforms paid acquisition in return on spend. That capability simply does not exist for marketplace sales.',
          'Brand recognition also differs. Shoppers who buy through Amazon often remember "I bought it on Amazon," not "I bought it from [your brand]." Building genuine brand loyalty and recognition requires a surface that is yours  --  your domain, your design, your communication style.',
        ],
      },
      {
        id: 'platform-risk',
        title: '4. Platform risk: what happens when the marketplace changes rules',
        paragraphs: [
          "Marketplace selling carries concentration risk. If a significant share of your revenue comes from a single marketplace, you are exposed to that platform's policy decisions. Indian sellers have experienced sudden listing removals for documentation reasons, category restructuring that hurt visibility, commission increases with short notice, and increased competition from the marketplace's own products in popular categories.",
          'Your own store is not risk-free  --  you need to maintain traffic and your platform subscription  --  but the nature of the risk is different. You are not at the mercy of a single decision by a platform you do not control. Diversification across your own store and multiple channels (including marketplaces) is more resilient than dependence on any single one.',
          'Think of marketplace presence as rented traffic and your own store as owned infrastructure. Both have value. The risk of having only rented traffic becomes clear when the landlord raises the rent.',
        ],
      },
      {
        id: 'right-strategy-india',
        title: '5. The right strategy for most Indian sellers',
        paragraphs: [
          'Most experienced Indian ecommerce sellers use marketplaces and their own store together. Use Amazon and Flipkart for discovery and volume in your category  --  these platforms are where many Indian shoppers start their search and you should be visible there. Use your own store to build direct relationships, offer better prices (since you are not paying marketplace fees), create bundles and loyalty incentives, and collect customer data you can act on.',
          'If you are just starting out and have no existing audience, a marketplace listing can generate your first sales faster than building organic traffic to a new store. Use those early sales to gather reviews, understand what customers ask about, and refine your product and packaging. Reinvest some of that revenue into building your own store and direct channels.',
          'If you are an established seller with strong marketplace presence, your own store is an insurance policy, a margin improvement and a customer relationship asset. Start building it in parallel. Even converting 10 - 15% of your marketplace buyers to direct customers over two years creates meaningful enterprise value that you own outright.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What are the actual commission rates on Amazon India?',
        a: "Amazon India's referral fees vary by category, typically ranging from 2% for specific electronics to 15 - 17% for clothing and accessories, with some categories higher. You also pay closing fees, weight handling fees for FBA, and storage fees if using FBA. The combined effective fee per order depends on your category, product size and fulfillment method. Check Amazon's current fee schedule for your specific category.",
      },
      {
        q: 'Can I run both a marketplace store and my own store at the same time?',
        a: 'Yes, and most established Indian sellers do exactly this. There is no conflict in listing the same products in multiple places. Many sellers use their own store as the primary brand destination and marketplaces as additional discovery channels. Some sellers offer exclusive products or better prices on their own store to encourage direct purchases.',
      },
      {
        q: 'Is it hard to drive traffic to my own store in India?',
        a: 'Building traffic to a new store takes time and consistent effort. The most effective channels for Indian ecommerce stores are Instagram and WhatsApp (organic community building), Google Shopping ads, SEO for product and category pages, and influencer collaborations. Most successful own-store sellers combine at least two channels and invest in content that answers questions their customers are searching for.',
      },
      {
        q: 'Does Make E Shop help with driving traffic?',
        a: 'Make E Shop provides tools to support your marketing: Google Shopping feed integration, SEO-friendly store structure, blog capability for content marketing, discount and coupon tools, and integration with WhatsApp and email marketing. The platform does not send customers to your store for you  --  that is your job  --  but it removes the technical barriers to making your marketing work.',
      },
      {
        q: 'What about Meesho and other Indian social commerce platforms?',
        a: 'Meesho, Glowroad and similar platforms serve a different model  --  primarily resellers distributing to tier-2 and tier-3 India through social networks. If your products suit that distribution model and price point, these platforms can add volume. The same customer ownership and margin considerations apply: treat them as additional channels, not a replacement for building your own brand presence.',
      },
    ],
    related: [
      'start-online-store-india',
      'ecommerce-business-plan-india',
      'best-ecommerce-platform-india-2027',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },

  {
    slug: 'dukaan-vs-makeeshop-comparison',
    title: 'Dukaan vs Make E Shop: Which Platform Suits Indian Sellers in 2027?',
    description:
      'Compare Dukaan and Make E Shop for your Indian online store. Features, pricing, payment support, customisation, shipping integrations and which platform fits which type of seller.',
    category: 'Platform comparison',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Dukaan and Make E Shop are both Indian-built ecommerce platforms targeting SMBs who want to sell online without technical complexity. Dukaan emphasises mobile-first simplicity and very fast store setup. Make E Shop focuses on a more complete feature set including richer storefront customisation, broader payment gateway support and deeper order management tools. Both are legitimate choices depending on what matters most to your business.',
    takeaways: [
      'Dukaan is exceptionally fast to set up  --  a basic store can be live in minutes from a mobile phone.',
      'Make E Shop offers more storefront customisation, more payment gateway options and richer product and order management features.',
      'Consider how your store needs to evolve over 12 - 24 months, not just how quickly you can launch today.',
    ],
    sections: [
      {
        id: 'dukaan-overview',
        title: '1. What Dukaan is and who it is designed for',
        paragraphs: [
          'Dukaan launched in 2020 and grew quickly by making the initial store setup genuinely fast  --  the original promise was a store in 30 seconds. The platform is mobile-first, which suits sellers who primarily manage their business from a smartphone. The interface is clean and simple, with minimal configuration required to get a store listing products and accepting orders.',
          "Dukaan's target seller is typically a small local business  --  a kirana-adjacent retailer, a home food business, a local service provider  --  who needs a digital storefront quickly and does not want to spend hours on setup. The platform has expanded its features since launch but the simplicity ethos remains central to the product.",
          'Dukaan has faced questions about its long-term product direction and pricing changes in 2023-24, which concerned some existing sellers. It is worth reviewing current pricing and feature availability directly on the Dukaan website before making a decision, as platform offerings in this space evolve quickly.',
        ],
      },
      {
        id: 'makeeshop-overview',
        title: '2. What Make E Shop is and who it is designed for',
        paragraphs: [
          'Make E Shop is a hosted ecommerce platform built for Indian sellers who want a complete, branded online store. The platform covers storefront design with template customisation, product management with variants and collections, order management with status tracking, multiple payment gateway integrations (Razorpay, PayU, Cashfree, PhonePe, Paytm), shipping integrations and customer management.',
          'Make E Shop is designed for sellers who want their store to feel like a professional brand destination rather than a simple product listing page. The storefront templates are designed for Indian ecommerce aesthetics and customer expectations. Features like GST invoice generation and COD control by PIN code are built in rather than added on. Shipping uses your own courier: you add the tracking number and delivery status to each order.',
          'The platform suits sellers with 10 to several hundred products who expect to grow their online business over the next 1 - 3 years and want a platform that grows with them without requiring a rebuild.',
        ],
      },
      {
        id: 'feature-comparison-table',
        title: '3. Feature-by-feature comparison',
        paragraphs: [
          'The table below compares key features across both platforms. Information is based on publicly available product documentation and feature listings as of late 2026. Platform features change  --  verify current capabilities directly with each provider before making your decision.',
          'Ratings in the table are qualitative assessments (Good / Limited / Not available) based on the depth and flexibility of each feature, not simply its presence or absence. A feature can be "present" but significantly limited in flexibility.',
        ],
        table: {
          caption: 'Dukaan vs Make E Shop feature comparison (late 2026)',
          columns: ['Feature', 'Dukaan', 'Make E Shop'],
          rows: [
            ['Initial setup speed', 'Very fast (minutes)', 'Fast (under 1 hour for basic store)'],
            ['Mobile management app', 'Good  --  core selling features', 'Available'],
            [
              'Storefront customisation',
              'Limited  --  basic themes',
              'Good  --  template customisation with sections',
            ],
            ['Product variants (size/colour)', 'Basic', 'Good  --  multiple variant types'],
            ['Collections / categories', 'Basic', 'Good  --  nested collections supported'],
            [
              'Payment gateways (India)',
              'Razorpay, Paytm, others',
              'Razorpay, PayU, Cashfree, PhonePe, Paytm',
            ],
            ['COD support', 'Yes', 'Yes  --  with pincode-level control'],
            ['GST invoice generation', 'Available', 'Built in'],
            ['Shipping integrations', 'Available', 'Built in with major Indian couriers'],
            ['Blog / content pages', 'Limited', 'Available'],
            ['Custom domain', 'Yes', 'Yes'],
            ['Discount and coupon tools', 'Basic', 'Good  --  percentage, fixed, minimum order'],
            ['Analytics and reports', 'Basic', 'Good  --  sales, product, customer reports'],
            ['Customer accounts', 'Limited', 'Available'],
          ],
        },
      },
      {
        id: 'pricing-comparison',
        title: '4. Pricing comparison',
        paragraphs: [
          "Both platforms operate on subscription models. Dukaan's pricing has changed several times since launch; check the current plans on their website. Make E Shop pricing is published at makeeshop.in/pricing. Neither platform charges a percentage of sales on top of the subscription (unlike marketplace selling), which means your margin improves as your volume grows.",
          'When comparing monthly costs, factor in what is included at each tier. A lower monthly fee that excludes essential features like custom domain, shipping integrations or advanced product management may cost more in total once you add the missing capability through workarounds or add-ons.',
          'Free trials are available on both platforms. The best way to compare is to build a test version of your actual store on each  --  with your real products, your real categories and your real payment setup  --  and assess which feels better for your workflow and your customers.',
        ],
      },
      {
        id: 'which-to-choose',
        title: '5. Which platform should you choose?',
        paragraphs: [
          "Choose Dukaan if speed of initial setup is your highest priority, you manage everything from your phone, your catalog is small and simple, and you do not need deep storefront customisation. If you are testing whether online selling works for your business before committing significant time, Dukaan's frictionless setup lets you find out quickly.",
          'Choose Make E Shop if you want a branded store that looks professionally designed, need variant and collection management for a larger catalog, want more control over your payment and shipping setup, or plan to invest in content marketing and SEO alongside your store. Make E Shop is built for sellers who see their online store as a core business asset rather than a quick experiment.',
          'If you are already on Dukaan and finding its feature set limiting as your business grows, Make E Shop is a natural next step. Product data migration is manageable with CSV exports. The storefront rebuild takes a few hours but the result is a more flexible long-term platform.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Dukaan free to use?',
        a: 'Dukaan offers a free tier with limited features. Full functionality requires a paid plan. Pricing has changed multiple times since the platform launched; check the current pricing on the Dukaan website for the most accurate information.',
      },
      {
        q: 'Does Make E Shop have a mobile app for managing orders?',
        a: 'Make E Shop provides a mobile-friendly admin interface. You can manage orders, update product stock and check store analytics from a smartphone browser. Check the current app availability on the Make E Shop website.',
      },
      {
        q: 'Can I migrate my Dukaan store to Make E Shop?',
        a: 'Yes. Export your product data from Dukaan in CSV format and import it into Make E Shop. Customer and order history migration may require manual work depending on what Dukaan exports. For most small stores with under 200 products, the migration is manageable within a day.',
      },
      {
        q: 'Which platform is better for WhatsApp selling?',
        a: 'Both platforms support sharing store links via WhatsApp. Make E Shop allows you to share individual product links and collection links that work well in WhatsApp conversations. For deeper WhatsApp Commerce integration (WhatsApp Business API catalog), check the current integration status on each platform as these integrations evolve frequently.',
      },
    ],
    related: [
      'start-online-store-india',
      'online-store-cost-india',
      'best-ecommerce-platform-india-2027',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },

  {
    slug: 'best-ecommerce-platform-india-2027',
    title: 'Best Ecommerce Platforms in India for 2027: An Honest Guide',
    description:
      'Compare the best ecommerce website builders for Indian sellers in 2027: Make E Shop, Shopify, Zoho Commerce, WooCommerce, Dukaan, Instamojo and Wix. Features, costs, India-specific support and which suits your business.',
    category: 'Platform comparison',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: '2026-12-09T18:00:00+05:30',
    summary:
      'Indian sellers choosing an ecommerce platform in 2027 have more options than ever, but the right choice still depends on the same core questions: how much technical work do you want to manage, what is your realistic budget for the first year, how important is India-specific payment and shipping support, and what does your store need to do in two years that it does not do today. This guide compares seven platforms honestly  --  including their weaknesses  --  so you can make an informed decision.',
    takeaways: [
      'India-specific payment and shipping support varies significantly across platforms  --  do not assume all platforms handle UPI, COD and Indian courier integrations equally well.',
      'Total cost of ownership matters more than the monthly subscription fee  --  include hosting, plugins, developer time and transaction fees in your comparison.',
      'Start with the platform that fits your current needs and your capacity to manage it; switching platforms later is possible but takes work.',
    ],
    sections: [
      {
        id: 'how-to-choose',
        title: '1. How to think about choosing an ecommerce platform',
        paragraphs: [
          'The most expensive mistake Indian sellers make when choosing an ecommerce platform is optimising for the wrong thing. Many choose based on monthly price (the cheapest option) or brand recognition (the one they have heard of) without evaluating what actually matters for their business: total cost including developer time, support for Indian payment methods, shipping carrier integrations, and whether the platform can support their catalog size and product complexity.',
          'For most Indian SMBs selling physical products to Indian consumers, the most important factors are: reliable UPI and card checkout that works on 4G connections across India, cash on delivery with controls against fake orders, a clear way to ship to Indian pincodes (built-in zones or a courier aggregator such as Shiprocket), GST-compliant invoicing, and responsive support that understands Indian business requirements.',
          'Global platforms like Shopify and WooCommerce are powerful but were not built with India-first requirements. They support Indian payment gateways through integrations but those integrations are add-ons, not core features. India-built platforms like Make E Shop, Zoho Commerce, Dukaan and Instamojo treat Indian payments and GST as core requirements, though each covers them differently.',
        ],
      },
      {
        id: 'platform-overview-table',
        title: '2. Seven platforms compared at a glance',
        paragraphs: [
          'The table below compares seven ecommerce platforms commonly used by Indian sellers. Shopify is included because it has significant mindshare in India despite being a global platform built primarily for Western markets. Instamojo is included as a popular option for digital products and simple physical product stores, and Zoho Commerce for businesses that already run on Zoho apps.',
          'Ratings are qualitative (Excellent / Good / Limited / Poor / Not available) based on the depth of support for Indian-specific requirements, not just feature presence. A feature that requires three third-party plugins and developer configuration to work in India is rated differently from one that works out of the box.',
          'Pricing is estimated for a small to medium Indian store. Actual costs depend on your plan choice, transaction volume and add-ons. Verify current pricing directly with each platform.',
        ],
        table: {
          caption: 'Ecommerce platform comparison for Indian sellers (2027)',
          columns: [
            'Platform',
            'India-first?',
            'Setup complexity',
            'UPI/COD support',
            'Est. annual cost (INR)',
            'Best for',
          ],
          rows: [
            [
              'Make E Shop',
              'Yes',
              'Low',
              'Excellent  --  your own gateway + COD controls',
              '{{std.yearly}}  -  {{pro.yearly}} (yearly plans, incl. taxes)',
              'Indian SMBs wanting a complete hosted store',
            ],
            [
              'Zoho Commerce',
              'Yes (Indian company)',
              'Low',
              'Good',
              'Check zoho.com/commerce',
              'Businesses already using Zoho Books or Inventory',
            ],
            [
              'Dukaan',
              'Yes',
              'Very low',
              'Good',
              '6,000  -  24,000',
              'Very fast setup, mobile-managed, small catalogs',
            ],
            [
              'Shopify',
              'No (global)',
              'Medium',
              'Good via plugins',
              '24,000  -  72,000+',
              'Sellers needing global market presence',
            ],
            [
              'WooCommerce',
              'No (global)',
              'High',
              'Good via plugins',
              '18,000  -  67,000+ (incl. dev)',
              'Technical sellers needing deep customisation',
            ],
            [
              'Instamojo',
              'Yes',
              'Low',
              'Good',
              '0  -  18,000 (+ per-txn fee)',
              'Digital products, simple physical stores',
            ],
            [
              'Wix eCommerce',
              'No (global)',
              'Low',
              'Limited India support',
              '18,000  -  48,000',
              'Design-led stores; limited India-specific tools',
            ],
          ],
        },
      },
      {
        id: 'shopify-india-reality',
        title: '3. The honest truth about Shopify for Indian sellers',
        paragraphs: [
          "Shopify is an excellent ecommerce platform and powers some of India's largest D2C brands. It has a mature app ecosystem, excellent documentation and global reach. For a seller who plans to sell internationally or needs a feature set that only Shopify's extensive app store provides, it is a legitimate choice.",
          "For a small Indian seller focused on the domestic market, Shopify's costs are higher than India-built alternatives and its India-specific features are thinner. Indian payment gateways work through apps rather than native integrations. Shipping integrations with Indian courier aggregators are third-party apps. COD configuration, GST invoice formats and regional shipping rules require finding and paying for the right combination of apps. Customer support for India-specific questions goes through global channels.",
          "Shopify's base pricing starts at USD 29/month (approximately INR 2,400/month at current rates), plus transaction fees if you do not use Shopify Payments  --  which is not available in India. You must use a third-party gateway (Razorpay, PayU etc.) and pay Shopify's external transaction fee on top of the gateway fee. That fee is lower on higher Shopify plans; check Shopify's current pricing page. Calculate the actual per-order cost before comparing to India-built platforms.",
        ],
      },
      {
        id: 'instamojo-positioning',
        title: '4. Where Instamojo fits',
        paragraphs: [
          'Instamojo is an Indian platform with strong roots in digital product sales  --  ebooks, courses, templates and event registrations. Its payment link model works well for sellers who do not need a full storefront and just want a simple way to collect payment for a few products. The platform has expanded to support physical product stores but remains most natural for simple digital and service businesses.',
          "For a physical product store with more than 20 - 30 SKUs, collections, variant management and shipping integrations, Instamojo's store builder feels limited compared to Make E Shop or Dukaan. Its per-transaction fee model means costs scale with volume in a way that a flat subscription does not.",
          'Instamojo is worth considering if you are selling a small number of digital products or running workshops and events alongside a physical product range. For a primarily physical product business, a dedicated ecommerce platform will serve you better.',
        ],
      },
      {
        id: 'migration-and-switching',
        title: '5. What if you need to switch platforms later?',
        paragraphs: [
          'Platform switching is a reality for growing businesses. The good news is that most ecommerce platforms support product data import and export via CSV, which covers the most important migration step. Customer data export is usually available but may be restricted depending on data protection policies. Order history migration is the most difficult part and is often handled by keeping the old platform in read-only mode for reference.',
          'The parts of a migration that take real time are rebuilding your storefront design, reconnecting your domain and payment gateways, testing the new checkout end to end, and communicating the change to existing customers if anything visible changes. For a store with under 200 products, a migration can be completed in 2 - 3 days of focused work. For larger stores with complex custom features, budget more time.',
          'The best way to avoid a painful migration is to choose a platform you can grow with rather than the minimum viable platform for today. Think about where your business needs to be in two years, not just what you need this month. A platform that fits at 50 orders per month should still work well at 500 orders per month.',
        ],
      },
      {
        id: 'recommendation',
        title: '6. Our recommendation for most Indian sellers',
        paragraphs: [
          'For the majority of Indian sellers building an online store to sell physical products to Indian consumers in 2027, Make E Shop is our recommendation as the starting point. It is built specifically for the Indian market: checkout connects to your own Indian gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm) for UPI and cards, cash on delivery has built-in limits, GST tax invoices come from your orders, and shipping zones cover rates by price or weight. Costs stay predictable on a rupee subscription, and the storefront templates look like a professional brand. It does not yet connect to courier aggregators, so you book shipments in your courier’s own panel and add the tracking number to the order.',
          "If you need a store live today and have a very simple catalog, Dukaan's speed of setup is a genuine advantage for getting your first orders. If you plan to sell internationally from day one or need a specific feature only available in Shopify's app store, Shopify is worth the higher cost. If your accounts and stock already live in Zoho Books or Zoho Inventory, Zoho Commerce keeps everything in one suite. If you have a WordPress site and a trusted developer, WooCommerce gives you maximum flexibility.",
          'Whatever platform you choose, the most important thing is to start. A live store with real products and a working checkout, however imperfect, is worth more than a perfect plan that is not yet live. Use a free trial, build your actual store (not a demo with placeholder products), test the checkout on a real phone on a 4G connection, and make a decision based on your direct experience.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Shopify available in India?',
        a: "Yes, Shopify is available to Indian sellers and is used by many Indian D2C brands. However, Shopify Payments (Shopify's own payment processor) is not available in India. You must use a third-party gateway like Razorpay or PayU and pay Shopify's external transaction fee unless you are on a higher-tier Shopify plan. Factor this into your cost comparison.",
      },
      {
        q: 'Which platform is best for selling handmade or craft products in India?',
        a: 'For handmade and craft products, Make E Shop or Dukaan work well for direct customer sales. Many craft sellers also list on Etsy (for international buyers) or Craftsvilla (India-focused marketplace). An own store is valuable for buyers who come through Instagram or WhatsApp discovery and want to buy directly from the maker.',
      },
      {
        q: 'Do Indian ecommerce platforms support GST invoicing?',
        a: 'Make E Shop includes GST-compliant invoice generation. Zoho Commerce handles GST through Zoho’s own billing apps. Dukaan supports GST invoicing. Shopify and WooCommerce require third-party apps or plugins for GST-formatted invoices. Instamojo supports GST for its payment links. When evaluating any platform, test the invoice format against your GST requirements before committing.',
      },
      {
        q: 'What is the best ecommerce platform for a fashion brand in India?',
        a: 'Fashion brands typically need good image display, size variant management, a returns process, and a branded storefront that reflects the brand identity. Make E Shop and Shopify both serve fashion brands well. Make E Shop has the advantage of India-specific shipping and COD support, which matters for fashion given the high COD and return rates in Indian apparel ecommerce.',
      },
      {
        q: 'Can I use multiple platforms at the same time?',
        a: 'Yes. Many Indian sellers maintain a primary own store and also list on Amazon, Flipkart or Meesho. Keeping inventory in sync across platforms requires discipline  --  either manual updates or an inventory management tool that connects to multiple channels. For small catalogs, manual sync is manageable. As volume grows, an inventory tool saves significant time and prevents overselling.',
      },
    ],
    related: [
      'zoho-commerce-vs-makeeshop',
      'create-ecommerce-website-without-coding',
      'start-online-store-india',
      'online-store-cost-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'shopify-vs-makeeshop-india',
    title: 'Shopify vs Make E Shop: Which Is Better for Indian Sellers in 2027?',
    description:
      'An honest comparison of Shopify and Make E Shop for Indian ecommerce: rupee pricing, Indian payment gateways, cash on delivery, GST invoices, shipping, apps and total cost for a small business.',
    category: 'Platform comparison',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: '2026-12-09T18:00:00+05:30',
    summary:
      'Shopify is the global market leader with a huge app store, and it suits brands that sell internationally or need very specialised apps. Make E Shop is a hosted ecommerce platform built for Indian sellers: prices in rupees including taxes, checkout through your own Indian gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm), cash on delivery with built-in limits and GST tax invoices from your orders. For a small business selling mainly within India, Make E Shop usually costs less and needs fewer add-ons; for global selling or a deep app ecosystem, Shopify is worth its higher cost.',
    takeaways: [
      'Make E Shop Standard is {{std.price}}/month ({{std.intro}}/month for the first {{std.introPeriod}}) and Pro is {{pro.price}}/month, both including taxes, with a {{trial}}-day free trial.',
      'Shopify Payments is not available in India, so Shopify stores here use a third-party gateway and Shopify adds its own transaction fee on top on most plans.',
      'Make E Shop includes Indian gateways, cash on delivery controls and GST invoices; on Shopify, Indian GST invoices and courier tools usually come from apps.',
      'Shopify has thousands of apps and a global theme market; Make E Shop has a focused built-in feature set and no third-party app store.',
      'Neither choice is permanent: products move between them through a CSV file.',
    ],
    sections: [
      {
        id: 'short-answer',
        title: 'What is the short answer: Shopify or Make E Shop?',
        paragraphs: [
          'Choose Make E Shop if you sell physical products mainly to customers in India and want one admin for products, orders, payments, cash on delivery, stock and GST invoices, priced in rupees. Choose Shopify if you sell internationally from day one, need an app that only exists in the Shopify App Store, or already have a team or agency that works on Shopify.',
          'Both are hosted platforms, so neither asks you to manage servers, security or updates. The difference is focus and cost: Shopify is a global platform that reaches India through apps and third-party gateways, while Make E Shop treats Indian payments, cash on delivery and GST as part of the core product.',
        ],
        links: [{ label: 'Shopify alternative for India', href: '/shopify-alternative-india' }],
      },
      {
        id: 'pricing',
        title: 'How much do Shopify and Make E Shop cost in India?',
        paragraphs: [
          'Make E Shop prices are in Indian rupees and include taxes. Standard costs {{std.intro}}/month for the first {{std.introPeriod}}, then {{std.price}}/month, or {{std.yearly}} paid yearly; it has a {{std.fee}} platform fee only on sales through built-in payments, and no platform fee on sales through your own gateway or cash on delivery. Pro costs {{pro.price}}/month or {{pro.yearly}} yearly, has no platform fee on sales and includes premium templates. Your gateway’s own processing charges are separate on every platform.',
          'Shopify shows Indian prices on its own pricing page, and they change from time to time, so check shopify.com for the current plan cost. Because Shopify Payments is not offered in India, you connect a gateway such as Razorpay or PayU, and Shopify charges an additional transaction fee on each order on most plans, on top of the gateway’s charge. Add any paid apps you need for GST invoices, courier booking or cash on delivery checks.',
          'The fair comparison is a realistic first year: subscription, paid apps or premium templates, the Shopify transaction fee if it applies, gateway charges and your own time.',
        ],
        table: {
          caption: 'Shopify vs Make E Shop costs (check each pricing page for current figures)',
          columns: ['Cost item', 'Shopify', 'Make E Shop'],
          rows: [
            [
              'Plan price',
              'See shopify.com pricing for India',
              '{{std.price}}/month Standard, {{pro.price}}/month Pro, incl. taxes',
            ],
            [
              'Extra fee per order with an Indian gateway',
              'Yes on most plans (Shopify Payments not in India)',
              'None on your own gateway or cash on delivery',
            ],
            ['GST tax invoices', 'Usually an app', 'Built in'],
            [
              'Cash on delivery limits',
              'Basic COD built in; checks usually an app',
              'Order limit, per-phone cap, optional email confirmation',
            ],
            ['Gateway processing charges', 'Paid to your gateway', 'Paid to your gateway'],
          ],
        },
        links: [{ label: 'Make E Shop pricing', href: '/pricing' }],
      },
      {
        id: 'payments',
        title: 'Which handles UPI, cards and cash on delivery better?',
        paragraphs: [
          'On Make E Shop you connect your own gateway: Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal. You paste the API keys from your gateway dashboard, they are checked with the gateway, and money settles to your own account. Shoppers pay by UPI, cards, net banking or wallets on the gateway’s secure hosted page.',
          'Cash on delivery is built in with an order limit, a cap on open cash orders per phone number and an optional email confirmation step that cancels unconfirmed cash orders after 12 hours and releases their stock. On Shopify, Indian gateways are available through their own integrations and cash on delivery is a manual payment method; stricter COD checks usually come from apps.',
        ],
        links: [
          { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
          { label: 'Cash on delivery checklist', href: '/blog/cod-orders-rto-checklist' },
        ],
      },
      {
        id: 'shipping',
        title: 'How does shipping work on each platform?',
        paragraphs: [
          'Make E Shop has shipping zones with rates by price, weight or order subtotal. It does not yet connect to courier aggregators such as Shiprocket or Delhivery: you book the shipment in your courier’s own panel, then mark the order fulfilled with the carrier and tracking number, and the customer gets the update by email.',
          'Shopify has a wider set of shipping apps, including Indian courier aggregators that book shipments and print labels from the Shopify admin. If you ship hundreds of parcels a day and want label printing inside the store admin, that is a real Shopify advantage today.',
        ],
        links: [{ label: 'Shipping and taxes (guide)', href: '/guides/shipping-and-taxes' }],
      },
      {
        id: 'gst',
        title: 'Which is better for GST invoices?',
        paragraphs: [
          'Make E Shop issues a numbered GST tax invoice for paid or shipped orders once you add your GSTIN, legal name and registered address. It applies CGST and SGST inside your state and IGST across states, prints HSN codes per variant, issues credit notes for refunds and helps prepare GSTR-1 and GSTR-3B data. Preparation is not automatic filing, so review it with your accountant.',
          'Shopify’s built-in invoices are not designed around Indian GST formats, so most Indian Shopify sellers install a GST invoice app. Place a test order on each platform and compare the invoice you would actually send.',
        ],
        links: [{ label: 'GST invoicing features', href: '/features/gst-invoicing' }],
      },
      {
        id: 'ecosystem',
        title: 'Apps, themes and customisation',
        paragraphs: [
          'Shopify’s biggest strength is its ecosystem: thousands of apps, a large theme market and many agencies and developers. Advanced loyalty, subscriptions, multi-currency international stores and custom code are easier there.',
          'Make E Shop has no third-party app store. Its features are built in: online store with 15 free templates and a theme editor, checkout, orders, returns, inventory, purchase orders, discounts, gift cards, reviews, staff roles and a developer API with webhooks on Pro. Templates are changed through settings rather than code, which is less flexible but hard to break.',
        ],
        links: [{ label: 'All features', href: '/features' }],
      },
      {
        id: 'verdict',
        title: 'Which should you choose?',
        paragraphs: [
          'Choose Make E Shop if your market is India, you want predictable rupee pricing, your own Indian gateway without an extra platform fee, cash on delivery controls and GST invoices in one place.',
          'Choose Shopify if you sell internationally, need specialised apps, want courier label printing inside the admin today, or have an agency that builds on Shopify. Whichever you pick, use the free trial to build your real catalogue and place a test order on your phone before deciding.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Make E Shop a copy of Shopify?',
        a: 'No. Make E Shop is an independent platform for Indian sellers. Like Shopify it is a hosted store builder, but its pricing, payment gateways, cash on delivery controls and GST invoicing are designed for India. It is not affiliated with Shopify.',
      },
      {
        q: 'Can I move from Shopify to Make E Shop?',
        a: 'Yes. Export your products from Shopify as a CSV and import the file into Make E Shop, which reads Shopify-style columns with one row per variant. Images are added on each product afterwards, and customer accounts and past orders are not imported, so keep your Shopify exports for records.',
      },
      {
        q: 'Does Shopify support GST invoicing in India?',
        a: 'Shopify does not issue Indian GST tax invoices out of the box; most Indian sellers use a GST invoice app. Make E Shop includes GST tax invoices with CGST, SGST, IGST and HSN codes.',
      },
      {
        q: 'Is Make E Shop cheaper than Shopify?',
        a: 'For most small Indian stores, yes: Make E Shop is {{std.price}}/month on Standard ({{std.intro}}/month for the first {{std.introPeriod}}) or {{pro.price}}/month on Pro, including taxes, with no extra fee on your own gateway. Compare with Shopify’s current India pricing plus its transaction fee and any apps you need.',
      },
      {
        q: 'Does Make E Shop connect to Shiprocket?',
        a: 'Not yet. Make E Shop has shipping zones and rates, and you add the carrier and tracking number when you fulfil an order. Shipments are booked in your courier or aggregator’s own panel.',
      },
    ],
    related: [
      'zoho-commerce-vs-makeeshop',
      'woocommerce-vs-makeeshop-india',
      'best-ecommerce-platform-india-2027',
      'online-store-cost-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'etsy-vs-own-store-india',
    title: 'Etsy vs Your Own Online Store: What Works Better for Indian Artisans?',
    description:
      'Compare selling on Etsy versus building your own ecommerce store for handmade and artisan products from India. Fees, branding, customer ownership, and growth potential.',
    category: 'Platform comparison',
    photo: 'market-stall',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Etsy gives Indian artisans instant access to international buyers, but listing fees, transaction fees, currency conversion charges and limited branding control eat into margins. An own store costs more upfront in time and marketing but gives you full customer ownership, brand control and no per-transaction platform fees. Many successful Indian artisans use both: Etsy for discovery and an own store for repeat customers and higher margins.',
    takeaways: [
      'Etsy charges $0.20 per listing plus 6.5% transaction fee plus payment processing — total take can exceed 10-12% per sale.',
      "An own store on Make E Shop has a flat monthly fee with no per-transaction platform charges beyond the payment gateway\\'s standard rate.",
      "Etsy owns the customer relationship — you cannot email past buyers directly or build a brand outside Etsy\\'s marketplace.",
      'Your own store lets you build an email list, run retargeting ads, and create a branded experience that customers remember.',
      'The best strategy for most artisans is both: use Etsy for international discovery and your own store for direct-to-customer sales in India.',
    ],
    sections: [
      {
        id: 'fees',
        title: 'Fee comparison: what you actually pay',
        paragraphs: [
          'Etsy charges a $0.20 listing fee per item (renewed every 4 months or on sale), a 6.5% transaction fee on the sale price including shipping, and payment processing fees of 4% + $0.20 for Indian sellers. On a Rs 2,000 product, you lose roughly Rs 300-400 to Etsy before shipping costs.',
          'With your own store on Make E Shop, you pay a flat monthly subscription. Razorpay charges 2% per transaction. On the same Rs 2,000 product, you pay roughly Rs 40 in payment processing. The monthly subscription is fixed regardless of sales volume, so margins improve as you sell more.',
        ],
        table: {
          caption: 'Fee comparison on a Rs 2,000 sale',
          columns: ['Fee type', 'Etsy', 'Own store (Make E Shop)'],
          rows: [
            ['Listing fee', 'Rs 17 ($0.20)', 'None'],
            ['Transaction fee', 'Rs 130 (6.5%)', 'None'],
            ['Payment processing', 'Rs 97 (4% + $0.20)', 'Rs 40 (2%)'],
            ['Total per sale', 'Rs 244 (12.2%)', 'Rs 40 (2%)'],
          ],
        },
      },
      {
        id: 'branding',
        title: 'Brand building and customer ownership',
        paragraphs: [
          'On Etsy, your shop exists inside Etsy\\\'s marketplace. Buyers search Etsy, not your brand. Your competitors appear on your own product pages as "similar items." You cannot customise the checkout, add your brand story prominently, or control the post-purchase experience.',
          "Your own store is your brand\\'s home. You control every pixel, every message, and every touchpoint. You build an email list of customers you can reach directly. When a customer bookmarks your store, they come back to you — not to a marketplace where they might find a cheaper alternative.",
        ],
      },
      {
        id: 'traffic',
        title: 'Getting customers to find you',
        paragraphs: [
          "Etsy\\'s advantage is built-in traffic. Millions of buyers search Etsy for handmade and artisan products. If your product photography and descriptions are strong, Etsy\\'s search algorithm will show your products to interested buyers without you spending on ads.",
          'An own store starts with zero traffic. You need to invest in Instagram marketing, Google ads, content marketing, or word of mouth to bring buyers to your store. This takes time and money, but the customers you acquire are yours to retain and re-engage.',
          'Many artisans solve this by using Etsy as a discovery channel and including a card with every Etsy order that directs customers to their own store for a small discount on their next purchase. Over time, repeat customers shift to the own store where margins are higher.',
        ],
      },
      {
        id: 'practical',
        title: 'Practical recommendation for Indian artisans',
        paragraphs: [
          'If you are just starting and have no audience, begin with Etsy to validate your products and get initial sales. The fees are worth paying when you have no other way to reach buyers.',
          'Once you have 20-30 sales and some repeat customers, set up your own store on Make E Shop. Keep both channels running. Use Etsy for international orders and new customer acquisition. Use your own store for Indian customers, repeat buyers, and custom orders where you want to avoid marketplace fees.',
          'Track which channel delivers better margins after all fees and marketing costs. Most artisans find that their own store becomes more profitable within 6-12 months as repeat customers and organic traffic grow.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I sell on both Etsy and my own store simultaneously?',
        a: 'Yes, and many successful sellers do exactly this. Keep your inventory in sync manually or with a tool. Use different pricing if needed — Etsy prices can be slightly higher to account for the platform fees.',
      },
      {
        q: 'Is Etsy good for selling within India?',
        a: "Etsy\\'s primary buyer base is in the US, UK, and Europe. For domestic Indian sales, Etsy is not ideal because Indian buyers rarely search Etsy for local products. An own store or Indian marketplaces work better for the domestic market.",
      },
      {
        q: 'What about Amazon Handmade as an alternative to Etsy?',
        a: "Amazon Handmade waives the monthly seller fee but charges a 15% referral fee — higher than Etsy. It gives access to Amazon\\'s massive buyer base but with even less branding control than Etsy. Consider it as a third channel alongside Etsy and your own store, not a replacement.",
      },
    ],
    related: [
      'marketplace-vs-own-store-india',
      'sell-handicrafts-online-india',
      'start-online-store-india',
    ],
    cta: { label: 'Build your artisan store', href: '/pricing' },
  },
];
