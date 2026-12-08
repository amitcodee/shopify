import type { MarketingArticle } from './blog-data';

const RELEASE_DATE = '2026-12-07T09:00:00+05:30';

export const TECHNICAL_ARTICLES: MarketingArticle[] = [
  {
    slug: 'website-speed-optimization-ecommerce',
    title: 'Website Speed Optimization for Indian Online Stores',
    description:
      'Make your online store load faster on Indian mobile networks. Covers image optimization, code performance, CDN and Core Web Vitals.',
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Speed directly affects revenue  --  every second of delay costs conversions. This guide covers practical speed optimization for Indian ecommerce stores on mobile networks.',
    takeaways: [
      "Target under 2.5 seconds Largest Contentful Paint (LCP)  --  this is Google's threshold for a good experience.",
      'Image optimization alone can reduce page weight by 50-70% for most ecommerce stores.',
      'A hosted platform handles server-side performance; focus your effort on content and image optimization.',
    ],
    sections: [
      {
        id: 'why-speed-matters',
        title: 'The revenue impact of page speed',
        paragraphs: [
          'Amazon found that every 100ms of latency cost them 1% of sales. For Indian stores on mobile data connections, the impact is even larger. A store that loads in 2 seconds versus 5 seconds can see 30-50% higher conversion rates. Google uses Core Web Vitals as a ranking factor  --  slow sites rank lower in search results.',
          'Indian mobile users average 15-30 Mbps on 4G but actual page load depends on latency, server response time and page weight. Test your store on a mid-range Android phone with actual mobile data, not wifi. The experience is often very different from what you see on your laptop.',
        ],
      },
      {
        id: 'image-optimization',
        title: 'Image optimization: the biggest win',
        paragraphs: [
          'Product images are typically 70-80% of page weight. Compress images to under 200KB each without visible quality loss. Use WebP format (30% smaller than JPEG at same quality). Lazy-load images below the fold  --  only load images as the user scrolls down.',
          'Serve responsive images: smaller versions for mobile screens, larger for desktop. A 1500px wide image on a 375px mobile screen wastes bandwidth and slows loading. Set image dimensions in HTML to prevent layout shift (Cumulative Layout Shift, a Core Web Vital).',
        ],
      },
      {
        id: 'core-web-vitals',
        title: 'Understanding Core Web Vitals',
        paragraphs: [
          'Three metrics matter: LCP (Largest Contentful Paint)  --  how fast the main content loads, target under 2.5s. FID/INP (First Input Delay/Interaction to Next Paint)  --  how fast the page responds to clicks, target under 200ms. CLS (Cumulative Layout Shift)  --  visual stability, target under 0.1.',
          'Check your scores in Google PageSpeed Insights and Search Console. Focus on LCP first (usually improved by image optimization and server response time), then CLS (caused by images without dimensions or late-loading content), then INP (caused by heavy JavaScript).',
        ],
      },
      {
        id: 'practical-steps',
        title: 'Practical optimization steps',
        paragraphs: [
          'Audit your store: run PageSpeed Insights on homepage, a collection page and a product page. Note the specific recommendations. Common fixes: compress images, remove unused CSS/JS, enable browser caching, reduce third-party scripts (analytics, chat widgets, review plugins each add load time).',
          'If you use a hosted platform like Make E Shop, server-side optimizations (caching, CDN, compression) are handled for you. Focus on the content you control: image sizes, number of images per page, and third-party scripts you have added.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is a good page speed score for an online store?',
        a: 'Google PageSpeed Insights score of 70+ on mobile is good, 90+ is excellent. More important than the score are the Core Web Vitals metrics: LCP under 2.5s, INP under 200ms and CLS under 0.1. Focus on these metrics rather than chasing a perfect score.',
      },
      {
        q: 'Does page speed affect Google rankings?',
        a: 'Yes. Google uses Core Web Vitals as a ranking signal since 2021. Faster pages rank higher, especially in mobile search results. This directly affects how many people find your store through Google.',
      },
      {
        q: 'How do I test my store speed on mobile?',
        a: 'Use Google PageSpeed Insights (enter your URL), Chrome DevTools with network throttling set to "Fast 3G," and test on an actual mid-range Android phone on mobile data. Real device testing reveals issues that emulators miss.',
      },
    ],
    related: [
      'mobile-optimization-online-store',
      'ecommerce-image-optimization',
      'ecommerce-seo-checklist-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'structured-data-schema-ecommerce',
    title: 'Schema Markup for Ecommerce: Get Rich Results in Google Search',
    description:
      'Add structured data to your online store for rich search results. Covers Product, FAQ, BreadcrumbList and Organization schema with examples.',
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Schema markup tells search engines what your pages contain, enabling rich results with star ratings, prices and availability in Google. This guide covers the essential schema types for ecommerce stores.',
    takeaways: [
      'Product schema with price, availability and reviews enables rich snippets that increase click-through rates by 20-30%.',
      'FAQ schema on product and category pages can capture featured snippet positions.',
      'Most hosted platforms handle basic schema automatically  --  verify and enhance rather than building from scratch.',
    ],
    sections: [
      {
        id: 'what-is-schema',
        title: 'What structured data does for your store',
        paragraphs: [
          "Structured data is code (usually JSON-LD) that tells Google exactly what your page contains: product name, price, currency, availability, rating, review count. Without it, Google guesses from your page content. With it, Google can display rich results showing your product's price, rating and availability directly in search results.",
          'Rich results stand out visually and get significantly higher click-through rates than plain text results. A product listing showing "Rs 899 - In Stock - 4.5 stars (127 reviews)" gets more clicks than one showing just the page title and description.',
        ],
      },
      {
        id: 'product-schema',
        title: 'Product schema: the essential one',
        paragraphs: [
          'Every product page should have Product schema including: name, description, image, brand, SKU, price (with currency), availability (InStock, OutOfStock), and aggregateRating (average rating and review count). This enables the product rich result in Google search.',
          'Price should match what is displayed on the page. If a product has variants with different prices, use the lowest price with "priceRange" or the specific variant price. Set "priceCurrency" to "INR" for Indian stores. Update availability in real-time  --  showing "InStock" for out-of-stock products violates Google\'s guidelines.',
        ],
      },
      {
        id: 'other-schema',
        title: 'FAQ, Breadcrumb and Organization schema',
        paragraphs: [
          'FAQ schema on product pages (common questions about the product) and category pages can earn FAQ rich results with expandable Q&A directly in search. This takes up more search real estate and captures question-based searches.',
          "BreadcrumbList schema helps Google understand your site hierarchy: Home > Women > Kurtis > Blue Cotton Kurti. Organization schema on your homepage establishes your business entity with name, logo, contact info and social profiles. These help Google's knowledge graph understand your brand.",
        ],
      },
      {
        id: 'testing-validation',
        title: 'Testing and validating your schema',
        paragraphs: [
          "Use Google's Rich Results Test (search.google.com/test/rich-results) to check individual pages. Use Schema Markup Validator for syntax checking. Google Search Console shows rich result performance: impressions, clicks and any errors detected across your site.",
          'Common errors: missing required fields, price not matching displayed price, invalid date formats, and schema that describes content not visible on the page. Fix all errors flagged in Search Console  --  invalid schema is ignored and can trigger manual actions in extreme cases.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does schema markup directly improve rankings?',
        a: 'Schema itself is not a ranking factor, but rich results from schema get 20-30% higher click-through rates. Higher CTR sends positive signals to Google, indirectly improving rankings. It also enables voice search results and AI-generated answers.',
      },
      {
        q: 'Do I need to add schema manually to my store?',
        a: 'Most hosted ecommerce platforms add basic Product schema automatically. Check with the Rich Results Test tool. You may want to enhance it with FAQ schema, review details and additional product attributes. Manual additions use JSON-LD in page templates.',
      },
      {
        q: 'What is the most important schema type for ecommerce?',
        a: 'Product schema with price, availability and aggregateRating is the most impactful. It enables the product rich result in Google search, which directly increases click-through rates and traffic.',
      },
    ],
    related: [
      'ecommerce-seo-checklist-india',
      'product-page-seo-checklist',
      'answer-engine-optimization-ecommerce',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'ecommerce-security-ssl-guide',
    title: 'Online Store Security: SSL, Payments and Customer Data Protection',
    description:
      'Protect your Indian online store and customer data. Covers SSL certificates, payment security, common threats and security best practices.',
    category: 'Technical',
    photo: 'card-payment',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Security breaches destroy customer trust and can shut down your business. This guide covers essential security measures for Indian ecommerce store owners.',
    takeaways: [
      'SSL (HTTPS) is mandatory  --  browsers warn visitors about non-secure sites and Google penalizes them in rankings.',
      'Never store credit card numbers on your server. Use a PCI-compliant payment gateway.',
      'Strong passwords, two-factor authentication and regular access reviews prevent most account compromises.',
    ],
    sections: [
      {
        id: 'ssl-basics',
        title: 'SSL certificates and HTTPS',
        paragraphs: [
          'An SSL certificate encrypts data between your customer\'s browser and your server. Without it, login credentials, addresses and payment information travel in plain text that can be intercepted. Modern browsers show a "Not Secure" warning for HTTP sites, which immediately destroys customer trust.',
          'Most hosted ecommerce platforms include SSL automatically. If you are on a custom domain, ensure SSL is properly configured  --  your store should load on https:// and redirect http:// requests to https://. Check for mixed content warnings (some page elements loading over HTTP) using browser developer tools.',
        ],
      },
      {
        id: 'payment-security',
        title: 'Payment security essentials',
        paragraphs: [
          'Never collect or store credit card numbers on your server. Use PCI DSS compliant payment gateways (Razorpay, PayU, Cashfree, Stripe) that handle card data in their secure environment. Your store redirects to the gateway for payment or uses an embedded payment form served by the gateway.',
          "For UPI payments, the transaction is authorized in the customer's UPI app  --  no sensitive data passes through your store. For COD, verify customer identity through phone confirmation for high-value orders to reduce fraud.",
        ],
      },
      {
        id: 'account-security',
        title: 'Protecting admin accounts',
        paragraphs: [
          'Use strong, unique passwords for your store admin. Enable two-factor authentication (2FA) for all admin accounts. Limit admin access to people who need it and use role-based permissions where available.',
          'Review who has admin access quarterly. Remove access for people who no longer need it. Use separate accounts for each team member rather than sharing one login  --  this creates accountability and allows access revocation without changing shared passwords.',
        ],
      },
      {
        id: 'common-threats',
        title: 'Common ecommerce security threats',
        paragraphs: [
          'Phishing emails impersonating payment gateways or platforms to steal admin credentials. Fake orders using stolen credit cards (check for unusual patterns: high-value first orders, different billing and shipping addresses, multiple orders in quick succession). Brute-force attacks on admin login pages.',
          'Protect against these: enable 2FA, monitor for unusual order patterns, use CAPTCHA on login forms, keep all software updated, and educate your team about phishing. If you suspect a breach, change all passwords immediately, notify affected customers, and report to your payment gateway.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is an SSL certificate necessary for my online store?',
        a: 'Absolutely. SSL is mandatory for any website handling customer data, payments or logins. Without SSL, browsers display security warnings, Google penalizes your rankings, and customers will not trust your store. Most hosted platforms include SSL automatically.',
      },
      {
        q: 'What is PCI DSS compliance and do I need it?',
        a: 'PCI DSS is a security standard for handling card payments. If you use a hosted payment gateway (Razorpay, PayU, etc.), the gateway handles PCI compliance. You do not need separate PCI certification. Never store card numbers on your own server.',
      },
      {
        q: 'What should I do if my store is hacked?',
        a: 'Change all passwords immediately. Notify your hosting/platform provider. Check for unauthorized admin accounts. Review recent orders for fraud. Notify affected customers if data may have been compromised. Report to CERT-In (Indian Computer Emergency Response Team) for significant breaches.',
      },
    ],
    related: [
      'ecommerce-legal-requirements-india',
      'best-payment-gateway-ecommerce-india',
      'trust-signals-ecommerce-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'google-search-console-ecommerce',
    title: 'Google Search Console for Online Stores: Setup and Usage Guide',
    description:
      "Set up and use Google Search Console to monitor your store's search performance, fix indexing issues and improve SEO.",
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Google Search Console is the most important free SEO tool for your store. This guide covers setup, key reports and how to use them to improve your search traffic.',
    takeaways: [
      'Submit your sitemap in Search Console to ensure Google discovers all your products and pages.',
      'Monitor the Performance report weekly to find opportunities: high-impression, low-click queries need optimization.',
      'Fix indexing errors promptly  --  pages not indexed are invisible to Google search.',
    ],
    sections: [
      {
        id: 'setup',
        title: 'Setting up Search Console for your store',
        paragraphs: [
          "Go to search.google.com/search-console and add your store's domain. Verify ownership through DNS record, HTML file upload or your hosting provider. Once verified, submit your sitemap URL (usually yourstore.com/sitemap.xml) under the Sitemaps section.",
          'Add both the www and non-www versions of your domain if applicable, and set your preferred version. If your store uses HTTPS (which it should), add both http and https versions. Search Console shows data only for the specific property you are viewing.',
        ],
      },
      {
        id: 'performance-report',
        title: 'Using the Performance report',
        paragraphs: [
          'The Performance report shows which Google searches bring impressions and clicks to your store. Filter by queries (what people searched), pages (which of your pages appeared), countries and devices. This is your goldmine for SEO insights.',
          'Look for queries where you have high impressions but low clicks  --  these are keywords where your page appears in search results but people are not clicking. Improve the page title and meta description for these queries to increase click-through rate. Also find queries where you rank on page 2 (positions 11-20)  --  these are close to page 1 and may need minor optimization.',
        ],
      },
      {
        id: 'indexing-issues',
        title: 'Fixing indexing issues',
        paragraphs: [
          'The Pages report (formerly Coverage) shows which of your pages are indexed by Google and which have errors. Common issues: "Crawled but not indexed" (Google found the page but chose not to include it), "Duplicate without canonical" (multiple URLs with similar content), and "404 Not Found" (page does not exist).',
          'For product pages not being indexed: ensure they have unique content (not duplicate descriptions), are linked from collection pages, and are included in your sitemap. For 404 errors from deleted products, set up redirects to the relevant collection page.',
        ],
      },
      {
        id: 'regular-checks',
        title: 'Weekly Search Console routine',
        paragraphs: [
          'Check weekly: Performance report for traffic trends and new keyword opportunities, Pages report for new indexing errors, and Core Web Vitals report for speed issues. Set up email alerts for critical issues  --  Search Console sends notifications for major problems like security issues or sharp traffic drops.',
          'Use the URL Inspection tool to check how Google sees any specific page. This shows the last crawl date, indexing status, mobile usability and any detected structured data. Use it to debug pages that are not appearing in search results.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Google Search Console free?',
        a: 'Yes, completely free. It is provided by Google for website owners to monitor their search performance and fix issues. Every online store should set it up  --  there is no reason not to.',
      },
      {
        q: 'How long before my store appears in Google search?',
        a: 'New pages typically get crawled within 1-7 days after submitting your sitemap. Ranking for competitive keywords takes 3-6 months of consistent optimization. Submit your sitemap immediately after launching your store.',
      },
      {
        q: 'What does "Crawled but not indexed" mean?',
        a: 'Google found your page but decided not to include it in search results. Common causes: thin or duplicate content, low-quality pages, or the page is not deemed useful enough. Improve the content quality and ensure the page has unique, valuable content.',
      },
    ],
    related: [
      'ecommerce-seo-checklist-india',
      'seo-beginners-guide-ecommerce',
      'ecommerce-sitemap-robots-seo',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'ecommerce-api-webhooks-guide',
    title: 'APIs and Webhooks for Ecommerce Store Automation',
    description:
      'Understand how APIs and webhooks connect your online store to other business tools. A non-technical guide for Indian store owners.',
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'APIs and webhooks let your store talk to other tools automatically. This guide explains what they are and how Indian ecommerce stores use them without needing a developer.',
    takeaways: [
      'APIs let external tools read and write store data  --  inventory sync, order export, product updates.',
      'Webhooks push real-time notifications when events happen  --  new order, payment received, item shipped.',
      'No-code tools like Zapier connect your store to 1000+ apps without writing code.',
    ],
    sections: [
      {
        id: 'what-are-apis',
        title: 'APIs and webhooks in plain language',
        paragraphs: [
          "An API (Application Programming Interface) is a way for one software to talk to another. When your accounting software pulls today's orders from your store, it uses your store's API. When a shipping tool marks an order as dispatched, it uses the API to update the order status in your store.",
          'A webhook is a real-time notification. Instead of your tools constantly checking "any new orders?" (polling), your store sends a message the moment an order is placed. This is faster and more efficient. Think of it as: API = "ask for data when you need it," Webhook = "get notified when something happens."',
        ],
      },
      {
        id: 'common-integrations',
        title: 'Common ecommerce API integrations',
        paragraphs: [
          'Accounting: sync orders and invoices to Zoho Books or Tally automatically. Shipping: send orders to courier aggregators, generate labels, and get tracking updates back. Marketing: sync customer data to email marketing tools, trigger SMS for order updates. Inventory: sync stock levels across your store and other sales channels.',
          'Each integration saves manual work. Without the shipping API, you manually enter every order into the courier dashboard. Without the accounting integration, you manually create invoices. At 50+ orders per day, manual processes become a bottleneck.',
        ],
      },
      {
        id: 'no-code-tools',
        title: 'Connecting tools without code',
        paragraphs: [
          'Zapier, Make (formerly Integromat) and Pabbly Connect let you create automated workflows between your store and other tools without writing code. Example "Zap": when a new order arrives in your store, create a row in Google Sheets, send a WhatsApp notification to your team, and add the customer to your email list.',
          'These tools cost Rs 1000-5000 per month depending on the number of automations and tasks. For most small stores, the free tiers (100-250 tasks per month) are sufficient to start. Scale up as your automation needs grow.',
        ],
      },
      {
        id: 'developer-api',
        title: 'When you need a developer',
        paragraphs: [
          'No-code tools handle standard integrations well. You need a developer for: custom integrations with tools that are not on Zapier, complex business logic (custom pricing rules, inventory allocation across channels), custom reporting dashboards, or bulk data operations.',
          'Make E Shop provides a developer API and webhooks for stores on the Pro plan. This allows building custom integrations tailored to your specific business workflow. API documentation is available at the developer portal.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need technical knowledge to use APIs?',
        a: 'Not for most common integrations. No-code tools like Zapier connect your store to 1000+ apps with a visual builder. For custom integrations, you would need a developer. Many Indian freelance developers on Upwork or Fiverr can build integrations for Rs 5,000-25,000.',
      },
      {
        q: 'What is the difference between an API and a webhook?',
        a: 'An API is a request-response system: you ask for data and get it. A webhook is a push notification: the store automatically sends data when an event happens (new order, payment, shipment). Most integrations use both  --  webhooks for real-time triggers, APIs for data retrieval.',
      },
      {
        q: 'Which integrations should I set up first?',
        a: 'Shipping automation (order to courier label), accounting sync (orders to bookkeeping software), and customer notifications (order confirmation via WhatsApp/email). These three save the most time and are most impactful for customer experience.',
      },
    ],
    related: [
      'ecommerce-automation-small-business',
      'ecommerce-accounting-india-basics',
      'start-online-store-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'migrate-woocommerce-to-makeeshop',
    title: 'How to Migrate from WooCommerce to Make E Shop',
    description:
      'Step-by-step guide to migrating your store from WooCommerce to Make E Shop. Covers product data, customers, SEO and common pitfalls.',
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Switching from WooCommerce to a hosted platform eliminates server management and security updates. This guide covers migrating your data, preserving SEO and minimizing downtime.',
    takeaways: [
      'Export products as CSV from WooCommerce, clean the data, and import to Make E Shop using the product CSV format.',
      'Set up 301 redirects for all product URLs to preserve SEO rankings during migration.',
      'Run both stores in parallel for 1-2 weeks before fully switching over.',
    ],
    sections: [
      {
        id: 'preparation',
        title: 'Preparing for migration',
        paragraphs: [
          'Before migrating, document everything in your WooCommerce store: total products, categories, customers, orders, payment gateways, shipping settings, tax settings and any custom functionality from plugins. This becomes your migration checklist.',
          'Decide what to migrate: products and categories (always), customer accounts (if supported), historical orders (optional  --  you may keep these in WooCommerce for reference). Some data like custom fields from plugins may not have direct equivalents and may need manual recreation.',
        ],
      },
      {
        id: 'product-migration',
        title: 'Migrating products and categories',
        paragraphs: [
          "Export products from WooCommerce as CSV (WooCommerce > Products > Export). Clean the CSV: standardize image URLs, ensure variant structures match Make E Shop's format, verify prices and inventory counts. Product images need to be accessible via URL for import  --  they will be re-downloaded by the new platform.",
          'Create your collection structure in Make E Shop first. Then import products using the CSV import feature. After import, verify: product details, variant prices, inventory counts, images loading correctly, and collection assignments. Test a small batch of 10-20 products before importing the full catalog.',
        ],
      },
      {
        id: 'seo-redirects',
        title: 'Preserving SEO during migration',
        paragraphs: [
          'URL structure differences between WooCommerce and Make E Shop mean your existing Google rankings are at risk. Set up 301 redirects from every old URL to its new equivalent. WooCommerce uses /product/slug/ while Make E Shop uses /products/slug  --  these redirects tell Google the page has permanently moved.',
          'Submit the new sitemap to Google Search Console after migration. Monitor search performance closely for 4-6 weeks. Some ranking fluctuation is normal during migration but should stabilize within 2-4 weeks if redirects are properly set up.',
        ],
      },
      {
        id: 'go-live',
        title: 'Go-live and post-migration checks',
        paragraphs: [
          'Before switching your domain: test the complete purchase flow on the new store, verify payment gateway integration, confirm shipping rates and zones, and check email notifications. Run both stores in parallel for 1-2 weeks if possible, with the old store serving live traffic while you finalize the new one.',
          'Switch your domain DNS to point to Make E Shop. The DNS change propagates within 1-48 hours. Monitor for broken links, missing images and customer complaints during the first week. Keep the WooCommerce backup available for 30 days in case you need to reference old data.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Will I lose my Google rankings when migrating?',
        a: 'Not if you set up 301 redirects for all URLs. Expect minor ranking fluctuations for 2-4 weeks during the transition. Without redirects, you lose all accumulated SEO value  --  this is the most critical step in migration.',
      },
      {
        q: 'Can I migrate WooCommerce customers to Make E Shop?',
        a: 'Customer data (names, emails, addresses) can be exported and imported. However, passwords cannot be transferred  --  customers will need to set new passwords. Send a migration notification email with a password reset link.',
      },
      {
        q: 'How long does WooCommerce to Make E Shop migration take?',
        a: 'A small store (under 100 products) can migrate in 1-2 days. Medium stores (100-1000 products) take 3-7 days including testing. Large stores with complex catalog structures may take 2-3 weeks. Plan for unexpected issues adding 50% buffer time.',
      },
    ],
    related: [
      'shopify-product-csv-migration',
      'custom-domain-setup-ecommerce',
      'ecommerce-seo-checklist-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'custom-domain-setup-ecommerce',
    title: 'Setting Up a Custom Domain for Your Online Store',
    description:
      'Connect your own domain name to your online store. Covers domain purchase, DNS setup, SSL and common troubleshooting.',
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A custom domain makes your store look professional and builds brand recognition. This guide covers buying, connecting and configuring your domain for an Indian online store.',
    takeaways: [
      'Choose a .com or .in domain that matches your brand name. Keep it short and easy to spell.',
      'DNS changes take 1-48 hours to propagate. Plan your domain switch during low-traffic hours.',
      'Verify SSL is working on your custom domain  --  your store must load securely on https://.',
    ],
    sections: [
      {
        id: 'choosing-domain',
        title: 'Choosing the right domain name',
        paragraphs: [
          'Your domain should be: easy to spell and pronounce, match your brand name, and be available as .com or .in. Avoid hyphens, numbers and unusual spellings. If your brand is "Fresh Baskets," try freshbaskets.com, freshbaskets.in or getfreshbaskets.com.',
          'Register with a reputable registrar: GoDaddy, Namecheap, Google Domains or BigRock for Indian domains. Costs: Rs 500-1500/year for .com, Rs 300-800/year for .in. Buy for multiple years if you are committed to the name, and enable auto-renewal to avoid accidental expiry.',
        ],
      },
      {
        id: 'dns-setup',
        title: 'Connecting your domain via DNS',
        paragraphs: [
          "DNS (Domain Name System) translates your domain name into the server address where your store is hosted. To connect your domain, you will add DNS records (usually a CNAME or A record) in your domain registrar's settings, pointing to your store platform's servers.",
          'Your store platform provides the specific DNS values to add. In Make E Shop, go to your domain settings, add your custom domain, and follow the displayed DNS configuration instructions. After adding the records, wait 1-48 hours for propagation. During this time, your domain may intermittently resolve to the old or new location.',
        ],
      },
      {
        id: 'ssl-verification',
        title: 'Verifying SSL on your custom domain',
        paragraphs: [
          'After DNS propagation, verify that your store loads on https://yourdomain.com without security warnings. Most hosted platforms provision SSL certificates automatically for custom domains within minutes of DNS verification.',
          "If SSL is not working: check that DNS records are correct, wait the full propagation time (up to 48 hours), and contact your platform's support. Never launch your store on a custom domain without working SSL  --  the browser security warning will drive away every visitor.",
        ],
      },
      {
        id: 'troubleshooting',
        title: 'Common domain setup issues',
        paragraphs: [
          'Domain not resolving: DNS records may be incorrect or still propagating. Use a DNS checker tool to verify records. Email issues: if you use email on the same domain (hello@yourdomain.com), adding an A record can disrupt email delivery. Preserve MX records when making DNS changes.',
          'WWW vs non-WWW: set up both www.yourdomain.com and yourdomain.com with one redirecting to the other. This prevents duplicate content issues and ensures all links work regardless of whether the visitor types www.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How much does a custom domain cost?',
        a: 'Rs 500-1500 per year for .com domains, Rs 300-800 for .in domains. Premium or short domains can cost more. Register for 2-3 years at once for a small discount and to avoid accidental expiry.',
      },
      {
        q: 'How long does DNS propagation take?',
        a: 'Usually 1-4 hours for most visitors, but can take up to 48 hours for complete global propagation. Plan your domain switch during low-traffic hours and have patience during the propagation period.',
      },
      {
        q: 'Should I use .com or .in for my Indian store?',
        a: '.com is universally recognized and best if you plan to sell internationally. .in signals an Indian business and is cheaper. Many stores register both and redirect .in to .com (or vice versa). For India-only businesses, either works well.',
      },
    ],
    related: [
      'domain-vs-hosting-online-store',
      'ecommerce-website-design-tips',
      'start-online-store-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'ecommerce-image-optimization',
    title: 'Image Optimization for Online Stores: Speed, Quality and SEO',
    description:
      'Optimize product images for fast loading, consistent quality and search engine visibility. Covers formats, compression, alt text and responsive images.',
    category: 'Technical',
    photo: 'product-photography',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Images make or break your online store  --  they are both the main selling tool and the biggest performance bottleneck. This guide covers optimizing images for speed, quality and SEO.',
    takeaways: [
      'Compress every image to under 200KB without visible quality loss using WebP or optimized JPEG.',
      'Write descriptive alt text for every image  --  it improves both accessibility and image search rankings.',
      'Use consistent image dimensions across your product catalog for a clean, professional look.',
    ],
    sections: [
      {
        id: 'formats',
        title: 'Choosing the right image format',
        paragraphs: [
          'WebP is the best format for ecommerce: 25-35% smaller than JPEG at the same quality, supports transparency (like PNG) and is supported by all modern browsers. Use WebP as your primary format with JPEG as fallback for older browsers.',
          'JPEG works for product photos if WebP is not an option. Use quality 75-85%  --  below 75% shows visible artifacts, above 85% increases file size without visible improvement. PNG only for images requiring transparency (logos on transparent backgrounds). Never use PNG for product photos  --  file sizes are 3-5x larger than JPEG.',
        ],
      },
      {
        id: 'compression',
        title: 'Compressing without losing quality',
        paragraphs: [
          'Target file sizes: hero/banner images under 200KB, product images under 150KB, thumbnail images under 50KB. Use tools like TinyPNG, Squoosh or ImageOptim to compress images before uploading. Many hosted platforms automatically compress and serve optimized versions.',
          'Resize images to the maximum display size needed. If your product image displays at 800px wide on desktop, uploading a 4000px image wastes bandwidth. Upload at 2x the display size for retina screens: 1600px for an 800px display area.',
        ],
      },
      {
        id: 'alt-text',
        title: 'Writing SEO-friendly alt text',
        paragraphs: [
          'Alt text describes the image for screen readers and search engines. Good alt text: "Blue floral print cotton kurti front view"  --  describes the product, color, pattern, material and angle. Bad alt text: "IMG_2847" or "product image" or empty alt text.',
          'Include relevant keywords naturally but do not stuff: "buy cheap kurti online India best price" is keyword stuffing and helps neither SEO nor accessibility. Write for a person who cannot see the image  --  what would they need to know? Product images with good alt text appear in Google Image search, driving additional traffic.',
        ],
      },
      {
        id: 'consistency',
        title: 'Maintaining image consistency',
        paragraphs: [
          'Use consistent aspect ratios across your catalog. If product images are 1:1 (square), make all of them square. Mixing portrait, landscape and square images in a product grid looks unprofessional. Standard ecommerce ratios: 1:1 for product grids, 3:4 for fashion products, 16:9 for banners.',
          'Use consistent backgrounds: white backgrounds for clean product shots, lifestyle settings for context shots. Consistent lighting and color temperature across all images creates a cohesive brand feel. Creating a simple photo guide (background, lighting, angles) for your team ensures consistency even as your catalog grows.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the best image size for ecommerce products?',
        a: '1200-1600px on the longest side, compressed to under 150KB. This provides enough detail for zoom features and retina displays while keeping file sizes manageable. Use WebP format for the best size-to-quality ratio.',
      },
      {
        q: 'How many product images should I have per product?',
        a: 'Minimum 4-5: front view, back view, detail/close-up, lifestyle/in-use and size reference. Products with variants need images of each variant. Fashion products benefit from on-model shots. More angles reduce returns by setting accurate expectations.',
      },
      {
        q: 'Does image optimization really affect page speed?',
        a: 'Yes, significantly. Images typically account for 70-80% of page weight on ecommerce sites. Proper optimization can reduce page load time by 2-5 seconds. This directly impacts conversion rates, bounce rates and Google rankings.',
      },
    ],
    related: [
      'product-photography-phone',
      'website-speed-optimization-ecommerce',
      'ecommerce-seo-checklist-india',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'google-analytics-ecommerce-india',
    title: 'Setting Up Google Analytics 4 for Your Indian Online Store',
    description:
      'Install and configure GA4 for ecommerce tracking. Covers setup, key reports, conversion tracking and actionable insights for Indian stores.',
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Google Analytics 4 shows you where visitors come from, what they do on your store and what drives purchases. This guide covers setup and the reports that matter for Indian ecommerce.',
    takeaways: [
      'Enable enhanced ecommerce tracking to see product views, add-to-carts, checkouts and purchases.',
      'Focus on three reports: traffic acquisition (where visitors come from), product performance and conversion funnel.',
      'Review analytics weekly and make data-driven decisions rather than relying on intuition.',
    ],
    sections: [
      {
        id: 'setup',
        title: 'Installing GA4 on your store',
        paragraphs: [
          "Create a Google Analytics 4 property at analytics.google.com. Add the GA4 measurement ID (G-XXXXXXX) to your store's settings or header code. Most hosted platforms have a dedicated field for the GA4 ID  --  no code editing needed.",
          'Enable enhanced ecommerce events: view_item (product page view), add_to_cart, begin_checkout, purchase. These events track the complete shopping funnel. Your platform may send these automatically or you may need to configure them in your store settings.',
        ],
      },
      {
        id: 'key-reports',
        title: 'Reports that matter for ecommerce',
        paragraphs: [
          'Traffic Acquisition: shows which channels (Google search, social media, direct, referral) bring visitors. Focus on the channels driving the most conversions, not just the most sessions. Social media might bring lots of visitors who browse but do not buy; Google search might bring fewer visitors who buy more.',
          'Ecommerce reports: product performance (which products get viewed and purchased most), purchase funnel (where visitors drop off between product view and purchase), and revenue by traffic source (which marketing channels generate actual revenue). Check these weekly.',
        ],
      },
      {
        id: 'conversion-tracking',
        title: 'Tracking conversions and goals',
        paragraphs: [
          'Mark the "purchase" event as a conversion in GA4. Set up additional conversion events for add_to_cart and begin_checkout to track funnel drop-off points. If you have a newsletter signup or WhatsApp contact button, track those as conversions too.',
          'Use UTM parameters on all marketing links to track campaign performance. Format: ?utm_source=instagram&utm_medium=social&utm_campaign=diwali_sale. This lets you see exactly which Instagram post, email campaign or ad brought each visitor and whether they converted.',
        ],
      },
      {
        id: 'actionable-insights',
        title: 'Turning data into action',
        paragraphs: [
          'High product views but low add-to-cart: product page needs improvement (better descriptions, photos, pricing). High add-to-cart but low checkout: shipping costs or required registration is a barrier. High checkout starts but low purchases: payment issues or trust concerns at checkout.',
          'Compare mobile vs desktop metrics. If mobile conversion rate is significantly lower than desktop (common in India), your mobile experience needs optimization. Check bounce rate by landing page  --  high bounce on specific pages means those pages need content improvement.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Google Analytics free?',
        a: 'Yes, GA4 is completely free for most businesses. The paid version (Google Analytics 360) is for enterprises processing billions of events. Free GA4 is more than sufficient for small and medium ecommerce stores.',
      },
      {
        q: 'What is a good conversion rate for Indian online stores?',
        a: 'Average ecommerce conversion rate in India is 1.5-3%. Well-optimized stores achieve 3-5%. If your rate is below 1%, significant friction exists. Compare against your own historical rate rather than industry averages.',
      },
      {
        q: 'How often should I check my analytics?',
        a: 'Review key metrics (sessions, conversion rate, revenue, top traffic sources) weekly. Do a deeper analysis monthly: product performance, funnel analysis, traffic source ROI, and mobile vs desktop comparison. Use data to inform monthly marketing and optimization decisions.',
      },
    ],
    related: [
      'ecommerce-seo-checklist-india',
      'google-search-console-ecommerce',
      'conversion-rate-optimization-ecommerce',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
  {
    slug: 'ecommerce-sitemap-robots-seo',
    title: 'Sitemaps and Robots.txt for Ecommerce SEO',
    description:
      "Configure your store's sitemap and robots.txt correctly for optimal search engine crawling and indexing.",
    category: 'Technical',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Sitemaps and robots.txt control how search engines discover and crawl your store. This guide covers proper configuration for ecommerce SEO.',
    takeaways: [
      'Submit your XML sitemap to Google Search Console  --  it lists every page you want Google to find.',
      'Robots.txt tells search engines which pages to skip  --  use it to prevent indexing of internal pages.',
      'Most hosted platforms generate and maintain both automatically. Verify they are correct rather than building from scratch.',
    ],
    sections: [
      {
        id: 'xml-sitemap',
        title: 'XML sitemaps for ecommerce',
        paragraphs: [
          'An XML sitemap lists every URL on your store that you want search engines to index: product pages, collection pages, blog posts and information pages. It includes the last modified date for each URL, helping search engines know when to re-crawl for updates.',
          'Submit your sitemap to Google Search Console and Bing Webmaster Tools. After submission, monitor the coverage report to ensure all submitted URLs are being indexed. If many URLs are "Discovered but not indexed," the pages may have thin content or quality issues.',
        ],
      },
      {
        id: 'robots-txt',
        title: 'Robots.txt configuration',
        paragraphs: [
          'Robots.txt tells search engine crawlers which parts of your site to crawl and which to skip. For ecommerce, block: admin pages, cart/checkout pages, internal search results, and account pages. These pages have no SEO value and waste crawl budget.',
          "Never block product pages, collection pages, images or your sitemap in robots.txt. A common mistake is accidentally blocking CSS and JS files, which prevents Google from rendering your pages properly. Test your robots.txt with Google's Robots Testing Tool.",
        ],
      },
      {
        id: 'common-issues',
        title: 'Common sitemap and robots.txt issues',
        paragraphs: [
          'Sitemap not updated: if you add new products but your sitemap does not reflect them, Google may take longer to discover those pages. Most platforms update sitemaps automatically, but verify after major catalog changes.',
          'Crawl budget waste: large stores (10,000+ products) need to be strategic about sitemap priority. Include your most important pages and ensure out-of-stock or discontinued product URLs either return 404 or redirect. Do not include filtered collection URLs (e.g., /collections/kurtis?color=blue) in the sitemap  --  they create duplicate content.',
        ],
      },
      {
        id: 'verification',
        title: 'Verifying your configuration',
        paragraphs: [
          'Visit yourdomain.com/sitemap.xml  --  it should return a valid XML document listing your URLs. Visit yourdomain.com/robots.txt  --  it should show your crawling rules and reference your sitemap URL.',
          'In Google Search Console, check Sitemaps for submission status and Pages for indexing coverage. If the sitemap shows errors, fix them promptly. Use the URL Inspection tool to check how Google sees individual pages and whether robots.txt is blocking anything important.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does my hosted store generate a sitemap automatically?',
        a: 'Most hosted ecommerce platforms including Make E Shop generate and update XML sitemaps automatically. Verify by visiting yourdomain.com/sitemap.xml. If it exists and includes your products, you are set. Submit it to Search Console for faster indexing.',
      },
      {
        q: 'Should I block cart and checkout pages from Google?',
        a: 'Yes. Cart and checkout pages have no SEO value and waste crawl budget. Block them in robots.txt: Disallow: /cart and Disallow: /checkout. Also block account pages and internal search result pages.',
      },
      {
        q: 'How many URLs can a sitemap contain?',
        a: 'A single sitemap file can contain up to 50,000 URLs. For larger stores, use a sitemap index file that references multiple sitemap files. Most stores with under 10,000 products fit comfortably in one sitemap.',
      },
    ],
    related: [
      'ecommerce-seo-checklist-india',
      'google-search-console-ecommerce',
      'structured-data-schema-ecommerce',
    ],
    cta: { label: 'Start your free trial', href: '/pricing' },
  },
];
