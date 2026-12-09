import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-09T09:00:00+05:30';

export const ALTERNATIVES_ARTICLES: MarketingArticle[] = [
  {
    slug: 'wix-vs-makeeshop-india',
    title: 'Wix vs Make E Shop: Which Suits Indian Online Sellers?',
    description:
      'Wix vs Make E Shop for Indian sellers: design freedom, Indian payment gateways, COD, GST invoices, costs and who each one suits best. A fair, practical guide.',
    category: 'Platform comparison',
    photo: 'product-photography',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Wix is a general website builder with a flexible drag-and-drop editor and an online store option, so it suits businesses whose website is mainly about content, services or bookings. Make E Shop is a hosted ecommerce platform built for Indian product sellers, with Indian payment gateways, cash on delivery controls and GST invoices in the product. If your site is mostly a shop selling to Indian customers, Make E Shop is the more focused fit; if you need maximum design freedom or a non-store website, Wix is often the better choice.',
    takeaways: [
      'Wix is strongest when design freedom and a content or service website matter more than store operations.',
      'Make E Shop is built around selling products in India: your own Indian gateway, cash on delivery limits, GST invoices and stock tracking.',
      'Compare the plan that actually includes online selling on each platform, using their current pricing pages, not the cheapest headline plan.',
      'Make E Shop templates are changed through settings rather than free-form drag-and-drop, which is safer but less flexible than Wix.',
    ],
    sections: [
      {
        id: 'wix-vs-makeeshop-short-answer',
        title: 'What is the short answer: Wix or Make E Shop?',
        paragraphs: [
          'Choose Wix if your website is mainly a brand, portfolio, restaurant, clinic, coaching or service site and the shop is one part of it. Wix is a well-known global website builder with a visual drag-and-drop editor, a large app market and many templates for non-store businesses. It gives you a lot of freedom over where every element sits on the page.',
          'Choose Make E Shop if the website exists mainly to sell products to customers in India. Make E Shop is a hosted ecommerce platform: you sign up, pick a template, add products and get an online store on a Make E Shop subdomain or your own domain. Checkout connects to your own Indian payment gateway, cash on delivery has built-in limits, and GST tax invoices are generated from your orders.',
          'Both are hosted, so neither asks you to manage servers, security patches or plugin updates. The real difference is focus. Wix is a website builder that can sell; Make E Shop is a store builder designed around Indian selling workflows. The rest of this guide helps you decide which of those matches your business.',
        ],
      },
      {
        id: 'design-and-editing',
        title: 'How do design and editing compare?',
        paragraphs: [
          'Wix is known for its free-form editor. You can drag text, images, buttons and sections almost anywhere, which is attractive for designers and for businesses that want a distinctive layout. The trade-off is that free-form layouts need more care on mobile, and it is easier to end up with a page that looks good on a laptop but awkward on a phone.',
          'Make E Shop takes a more structured approach. You start from a free or premium template for your industry, then change colours, typography, page structure, homepage content and homepage sections from the theme editor. Templates are a set of validated design choices, so applying one cannot break your store and nobody can add scripts to your pages. You can preview any template on your own store before applying it, and switching templates keeps your products and wording.',
          'If your brand depends on a highly custom visual layout, Wix gives you more room. If you want a clean, consistent store that is hard to break and quick to update, the structured approach is usually less work over time. Browse the designs on the templates page before you decide, because seeing real layouts is more useful than reading feature lists.',
        ],
        links: [
          { label: 'Browse Make E Shop templates', href: '/templates' },
          { label: 'Online store features', href: '/features/online-store' },
        ],
      },
      {
        id: 'payments-cod-india',
        title: 'Which handles Indian payments and cash on delivery better?',
        paragraphs: [
          'For an Indian store, the payment question is practical: can customers pay by UPI, cards and net banking through a gateway you trust, and can you offer cash on delivery without inviting fake orders? Wix supports a range of payment providers, but availability differs by country and changes over time. Check the Wix help centre and pricing page for which providers are currently available to businesses in India before you commit.',
          'Make E Shop lets you connect your own gateway: Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal. You paste the API keys from your gateway dashboard, the keys are checked with the gateway, and payouts go to your own account. Shoppers enter card and UPI details on the gateway’s secure hosted page, not on Make E Shop servers.',
          'Cash on delivery is built in with an order limit, a cap on open cash orders per phone number, and an optional email confirmation step that cancels unconfirmed cash orders after 12 hours and releases their stock. Those controls matter in India, where COD is popular but returned or refused parcels cost real money.',
        ],
        links: [
          { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
          { label: 'Payments features', href: '/features/payments' },
        ],
      },
      {
        id: 'gst-and-operations',
        title: 'What about GST invoices, stock and order handling?',
        paragraphs: [
          'Once orders arrive, the work moves from design to operations. Make E Shop can issue a numbered GST tax invoice for every paid or shipped order once you add your GSTIN, legal name and registered address. It applies CGST and SGST inside your state and IGST for other states, prints HSN codes per variant, and helps you organise records for GSTR-1 and GSTR-3B preparation. Preparation is not automatic filing, so review the output with your accountant.',
          'Stock is tracked per variant and per location, with transfers, adjustments and a history of every change. Orders support fulfilment with a carrier and tracking number, packing slips, refunds, returns requested from the customer account, and draft orders for phone or wholesale buyers.',
          'Wix also offers order and inventory tools, and many sellers run successful stores on it. If GST invoicing in an Indian format is important to you, check how Wix handles it today, whether through built-in settings or an app, and what that adds to your monthly cost. The useful test is to place a sample order on each platform and look at the invoice you would actually send a customer.',
        ],
        table: {
          caption: 'Wix vs Make E Shop at a glance (check each platform for current details)',
          columns: ['Question', 'Wix', 'Make E Shop'],
          rows: [
            [
              'Main purpose',
              'General website builder with ecommerce',
              'Hosted online store for Indian sellers',
            ],
            [
              'Design approach',
              'Free-form drag-and-drop editor',
              'Templates customised through settings, no code',
            ],
            [
              'Indian gateways',
              'Check current providers for India',
              'Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe, PayPal',
            ],
            [
              'Cash on delivery controls',
              'Check current options',
              'Order limit, per-phone cap, optional email confirmation',
            ],
            [
              'GST tax invoices',
              'Check built-in settings or apps',
              'Built in, CGST/SGST/IGST, HSN per variant',
            ],
            [
              'Non-store websites (bookings, portfolios)',
              'A core strength',
              'Not the focus; pages and a blog only',
            ],
            [
              'Pricing',
              'See wix.com for current plans',
              'See /pricing; prices in INR including taxes',
            ],
          ],
        },
        links: [{ label: 'GST invoicing features', href: '/features/gst-invoicing' }],
      },
      {
        id: 'cost-comparison-approach',
        title: 'How should you compare the cost of Wix and Make E Shop?',
        paragraphs: [
          'Do not compare the cheapest plan on one platform with a store plan on the other. Many website builders separate basic website plans from plans that allow online payments and store features. Open the Wix pricing page, find the plan that lets you accept payments and run a store, and use that number. Then add any paid apps you would need for things like invoices or shipping.',
          'Make E Shop prices are listed in Indian rupees and include taxes. On the pricing page you can see the current plans, the free trial, any launch offer, the number of staff accounts and whether a plan has a platform fee on sales. Sales through your own gateway or cash on delivery carry no platform fee; your gateway’s own processing charges are separate on every platform.',
          'Add up a realistic first year: subscription, paid apps or premium templates, gateway charges, and your own time. The platform with the lower monthly number is not always cheaper once you include the extras you need to run your store the way you want.',
        ],
        checklist: [
          'Use the plan that actually allows online payments on each platform.',
          'List the paid apps or add-ons you would need, and their monthly cost.',
          'Note payment gateway charges separately; they apply on both.',
          'Check whether prices are shown before or after GST.',
          'Estimate the time you would spend on design and upkeep each month.',
        ],
        links: [
          { label: 'Make E Shop pricing', href: '/pricing' },
          { label: 'Wix official site (current plans)', href: 'https://www.wix.com' },
        ],
      },
      {
        id: 'seo-content-blog',
        title: 'Which is better for SEO and content?',
        paragraphs: [
          'Both platforms give you the basics that search engines need: editable page titles, a blog and a custom domain. Wix has a long history as a content-led website builder, and its blog and page tools are flexible. If content marketing is your main growth channel, it is a strong option.',
          'Make E Shop gives each store a sitemap.xml and robots.txt, adds structured data to product pages, and includes a blog with drafts, scheduled publishing, authors, excerpts and tags at /blog on your store. Custom domains get HTTPS automatically. That covers what most product stores need to be found for product and category searches.',
          'In practice, rankings depend far more on your product pages, photos, descriptions and useful content than on the platform. Pick the platform whose editor you will actually use every week, because the store that gets updated is the one that grows.',
        ],
        links: [
          {
            label: 'Ecommerce SEO checklist for India',
            href: '/blog/ecommerce-seo-checklist-india',
          },
        ],
      },
      {
        id: 'when-wix-is-better',
        title: 'When is Wix the better choice?',
        paragraphs: [
          'Wix is the better fit when the website is about more than products. A salon taking appointments, a restaurant with menus and reservations, a photographer with a portfolio, or a consultant selling services will usually find more ready-made tools in Wix than in a product-focused store builder. Its app market also covers many non-ecommerce needs.',
          'Wix is also a good choice if you or your designer want pixel-level control over layout, or if you sell to customers in many countries and value a global platform with a large community of designers and tutorials.',
          'Make E Shop is the better fit when you sell physical products to Indian customers and want payments, COD rules, stock, orders, returns and GST invoices in one admin without assembling apps. If you are unsure, build the same small catalogue on both during their trials and place a test order on your phone.',
        ],
        checklist: [
          'Is the website mainly a shop, or mainly content and services?',
          'Do you need bookings, menus or portfolios? Wix is stronger there.',
          'Do you need Indian gateways, COD limits and GST invoices out of the box?',
          'Will you edit layouts often, or prefer a structure that is hard to break?',
        ],
        links: [
          { label: 'Moving from another platform', href: '/switch' },
          { label: 'Shopify alternative for India', href: '/shopify-alternative-india' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Wix good for ecommerce in India?',
        a: 'Wix can run an online store and many businesses use it successfully. Before choosing it for an Indian store, check which payment providers are available to Indian businesses, how cash on delivery works and how you will issue GST invoices, and use the plan that allows online payments when comparing costs.',
      },
      {
        q: 'Can I move my store from Wix to Make E Shop?',
        a: 'Yes, if you can export your products as a CSV file. Make E Shop imports products using Shopify-style columns, one row per variant. Images are not carried in the CSV, so you add them on each product afterwards, and customer accounts and past orders are not imported.',
      },
      {
        q: 'Does Make E Shop have a drag-and-drop editor like Wix?',
        a: 'No. Make E Shop uses templates that you customise through settings: colours, typography, page structure, homepage content and sections. It is less free-form than Wix, but a template change cannot break your store and you can preview before applying.',
      },
      {
        q: 'Which is cheaper, Wix or Make E Shop?',
        a: 'It depends on the plan you need and the apps you add. Compare the Wix plan that allows online payments with the Make E Shop plan on /pricing, then add apps, premium templates and gateway charges. Make E Shop prices are in rupees and include taxes.',
      },
      {
        q: 'Can I use my own domain on both platforms?',
        a: 'Yes. Both let you connect a custom domain on paid plans. On Make E Shop you add the domain, create the TXT and CNAME records shown in your admin, verify it and make it primary; HTTPS is set up for you.',
      },
    ],
    related: [
      'shopify-vs-makeeshop-india',
      'best-ecommerce-platform-india-2027',
      'online-store-cost-india',
      'custom-domain-setup-ecommerce',
    ],
    cta: { label: 'See plans and start your free trial', href: '/pricing' },
  },

  {
    slug: 'instamojo-vs-makeeshop',
    title: 'Instamojo vs Make E Shop: Payment Links or a Full Store?',
    description:
      'Instamojo vs Make E Shop: payment links and quick digital sales versus a full product store with your own gateway, COD controls, stock and GST invoices.',
    category: 'Platform comparison',
    photo: 'card-payment',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Instamojo is an Indian payments company best known for payment links and simple online selling, which makes it a fast way to collect money for a few products, services or digital items. Make E Shop is a hosted ecommerce platform for running a full product store, where you connect your own gateway and manage stock, orders, returns and GST invoices. If you mainly need to get paid quickly, Instamojo is often enough; if you are building a product catalogue and brand store, Make E Shop is the closer fit.',
    takeaways: [
      'Instamojo shines when you want to collect payments quickly with links and minimal setup.',
      'Make E Shop is a store platform: catalogue, variants, stock, orders, returns and GST invoices, with your own gateway.',
      'Make E Shop does not list Instamojo as a supported gateway; it supports Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe and PayPal.',
      'Compare fee models on the official pricing pages: per-transaction charges and a flat subscription scale differently as you grow.',
    ],
    sections: [
      {
        id: 'what-each-is',
        title: 'What are Instamojo and Make E Shop, really?',
        paragraphs: [
          'Instamojo is an Indian company that started with payment links: you create a link for a product or service, share it on WhatsApp, Instagram or email, and the buyer pays through Instamojo. Over time it has added online store and related tools for small businesses. Its appeal has always been speed: a seller can start collecting money without building a website first.',
          'Make E Shop is a hosted ecommerce platform. You create a store, choose a template, add products with variants, and get a storefront on a Make E Shop subdomain or your own domain. Payments go through your own gateway account, and the admin covers orders, stock across locations, returns, refunds, discounts, gift cards, customer segments and GST invoices.',
          'So the comparison is less "which is better" and more "which job are you hiring for". Instamojo starts from payments and adds selling tools. Make E Shop starts from the store and connects to payment gateways you choose.',
        ],
      },
      {
        id: 'payment-model',
        title: 'How do the payment models differ?',
        paragraphs: [
          'With Instamojo, Instamojo itself is usually the payment layer: customers pay through it and you receive settlements from it, under its terms. That is convenient because there is one account to open, but it also means your payment costs and payout timing follow Instamojo’s current pricing and policies. Check the Instamojo pricing page for today’s charges rather than relying on figures quoted in blogs.',
          'With Make E Shop, you bring your own gateway. You connect Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal by pasting API keys in your admin, start in test mode and switch to live. Money settles to your own gateway account. Stores selling in rupees can alternatively get paid through the platform with Razorpay. Instamojo is not in the supported gateway list, so if you want to keep using Instamojo for payments, Make E Shop is not the right pairing today.',
          'Sales through your own gateway or cash on delivery carry no platform fee on Make E Shop; you pay the plan subscription and your gateway’s own processing charges. Plan prices, the trial and any platform fee for built-in payments are listed on the pricing page.',
        ],
        table: {
          caption: 'How money flows on each platform (verify current terms on official sites)',
          columns: ['Question', 'Instamojo', 'Make E Shop'],
          rows: [
            [
              'Who processes payments?',
              'Instamojo, under its own terms',
              'Your own gateway account, or Razorpay through the platform',
            ],
            [
              'Main cost model',
              'Check instamojo.com for current charges',
              'Monthly plan (see /pricing) plus your gateway charges',
            ],
            [
              'Payment links without a website',
              'A core strength',
              'Draft orders can email an invoice to pay online',
            ],
            [
              'Cash on delivery',
              'Check current options',
              'Built in, with order limits and optional email confirmation',
            ],
            [
              'Platform fee on own-gateway or COD sales',
              'Not applicable (Instamojo is the gateway)',
              'None',
            ],
          ],
        },
        links: [
          { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
          { label: 'Instamojo official site (current pricing)', href: 'https://www.instamojo.com' },
        ],
      },
      {
        id: 'catalogue-and-store',
        title: 'Which is better for a growing product catalogue?',
        paragraphs: [
          'A handful of products can live comfortably on payment links. Once you have sizes, colours, collections and stock in more than one place, you need proper catalogue tools. Make E Shop supports up to three options per product, which generate a variant matrix with its own price, SKU and stock for each combination. Products can be grouped into manual collections or automatic ones by tag, and stock is tracked per location so you do not oversell.',
          'You can bring a catalogue in or take it out with a CSV file using Shopify-style columns, one row per variant. Stock changes are recorded in a history, and you can filter to low-stock items before a sale.',
          'Instamojo’s store tools have grown over the years, and for a small or simple catalogue they may be all you need. Before deciding, list your real catalogue, including every size and colour, and try to set it up on both. The platform that makes that list easy to manage is the one you will be happier with in six months.',
        ],
        links: [{ label: 'Products and inventory features', href: '/features/inventory' }],
      },
      {
        id: 'digital-and-services',
        title: 'What if you sell digital products, courses or services?',
        paragraphs: [
          'This is where Instamojo has a natural advantage. Its payment links work well for workshops, consultations, event registrations and digital items, where you mostly need to take money and send a confirmation. Many creators and service providers in India started with exactly this kind of setup.',
          'Make E Shop’s published features are built around physical products: shipping zones and rates, stock, packing slips, fulfilment with tracking numbers and returns. Gift cards are emailed to buyers, but the feature pages do not describe automatic delivery of digital files. If downloads or course access are central to your business, confirm your exact workflow before choosing Make E Shop.',
          'If you sell both, a common pattern is to keep payment links for services or one-off events and run physical products through a proper store. There is nothing wrong with using two tools when each does its job well.',
        ],
      },
      {
        id: 'operations-after-payment',
        title: 'What happens after the customer pays?',
        paragraphs: [
          'For a product business, most of the work starts after payment. On Make E Shop, a paid order appears in Orders with the customer’s details. You print a packing slip, mark it fulfilled with a carrier and tracking number, and the customer sees tracking on their order status page. Customers can request returns from their account within 30 days, and you approve, receive and refund, with optional restocking.',
          'GST tax invoices are issued for paid or shipped orders once you turn them on, with CGST and SGST inside your state and IGST for other states. Refunds go back through the gateway, chargebacks raised with the provider appear on the order, and orders can be exported to CSV for your accountant.',
          'If you collect payments by link, you handle much of this yourself: tracking who paid for what, shipping, and invoices. That is manageable at low volume. As orders grow, a store that keeps payment, fulfilment and invoices on one timeline saves time and mistakes.',
        ],
        checklist: [
          'How many orders a week do you expect in six months?',
          'Do you need GST invoices generated from each order?',
          'Will customers need to request returns themselves?',
          'Does more than one person handle orders? (Make E Shop has staff roles and permissions.)',
        ],
        links: [
          { label: 'Fulfil, refund and handle returns', href: '/guides/fulfil-and-refund' },
          { label: 'GST invoicing features', href: '/features/gst-invoicing' },
        ],
      },
      {
        id: 'which-to-choose',
        title: 'Which should you choose?',
        paragraphs: [
          'Choose Instamojo if you need to collect payments today with almost no setup, sell a small number of products, services or digital items, and are happy for Instamojo to be your payment provider. It is a sensible, low-effort way to start.',
          'Choose Make E Shop if you are building a product brand with a real catalogue, want payouts to your own gateway account, need cash on delivery with controls, and want stock, returns and GST invoices handled in one admin.',
          'Many sellers start with payment links and move to a store when orders grow. If that is your path, set up your gateway account early, keep a clean product list in a spreadsheet, and the move to a full store will be quick.',
        ],
        links: [
          { label: 'Make E Shop pricing', href: '/pricing' },
          { label: 'All features', href: '/features' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I use Instamojo as the payment gateway on Make E Shop?',
        a: 'No. Make E Shop supports Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe and PayPal as your own gateway, plus cash on delivery. Instamojo is not on that list.',
      },
      {
        q: 'Is Instamojo cheaper than Make E Shop?',
        a: 'It depends on your volume. A per-transaction model can be cheaper when sales are small and more expensive as they grow, while a flat subscription works the other way. Check Instamojo’s current pricing page and Make E Shop’s /pricing page, and calculate both for your expected monthly sales.',
      },
      {
        q: 'Can Make E Shop send a payment link to a customer?',
        a: 'Make E Shop has draft orders: you build an order with catalogue or custom items and prices, then email an invoice for the customer to pay online, or mark it paid. It is useful for phone and wholesale orders, though it is not a standalone payment-link product.',
      },
      {
        q: 'Which is better for selling clothes online?',
        a: 'For a clothing catalogue with sizes and colours, a store with variant and stock tracking is usually easier to manage. Make E Shop supports up to three options per product with price, SKU and stock per variant.',
      },
      {
        q: 'Do I need GST registration to use either platform?',
        a: 'GST requirements depend on your business, turnover and where you sell, not on the platform. Check with your accountant. If you are registered, Make E Shop can issue GST tax invoices once you add your GSTIN and business details.',
      },
    ],
    related: [
      'best-payment-gateway-ecommerce-india',
      'accept-upi-payments-website',
      'dukaan-vs-makeeshop-comparison',
      'cod-orders-rto-checklist',
    ],
    cta: { label: 'Compare plans', href: '/pricing' },
  },

  {
    slug: 'meesho-vs-own-online-store',
    title: 'Meesho vs Your Own Online Store: How to Choose or Do Both',
    description:
      'Selling on Meesho vs running your own online store in India: reach, pricing pressure, returns, customer relationships and how to run both without confusion.',
    category: 'Marketplace strategy',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Meesho gives suppliers access to a large base of price-conscious shoppers, especially beyond the big metros, with the marketplace handling discovery and much of the logistics. Your own online store gives you control over price, brand, repeat customers and the shopping experience, but you must bring the traffic yourself. Many sellers do both: Meesho for volume on value products, their own store for margins, bundles and loyal buyers.',
    takeaways: [
      'Meesho is strongest for value-priced products where volume matters more than brand.',
      'Your own store is where you build repeat customers, set your own prices and tell your brand story.',
      'Check Meesho’s current supplier terms for commissions, penalties and return rules; they change over time.',
      'Running both works best with a clear split: different ranges, bundles or price points for each channel.',
    ],
    sections: [
      {
        id: 'meesho-model',
        title: 'How does selling on Meesho work?',
        paragraphs: [
          'Meesho is an Indian marketplace that connects suppliers with a very large base of shoppers, many of them in smaller cities and towns, who are looking for good value. As a supplier you list products in the Meesho supplier panel, set prices, and the platform handles the shopping app, customer acquisition and, in its standard model, arranges pickup and delivery of orders.',
          'Meesho has publicly positioned itself around low costs for suppliers. Commissions, shipping charges, penalties and return rules are set by Meesho and change from time to time, so read the current supplier terms on its official supplier site rather than relying on numbers in older articles.',
          'The trade-off is the same as with any marketplace. Shoppers search across thousands of similar listings, price is a major factor, and the customer relationship sits with the marketplace. You get orders, but not an audience you can talk to directly.',
        ],
        links: [
          { label: 'Meesho supplier site (current terms)', href: 'https://supplier.meesho.com' },
        ],
      },
      {
        id: 'own-store-model',
        title: 'What changes when you run your own online store?',
        paragraphs: [
          'Your own store is a website on your domain where you set prices, design, policies and offers. Customers buy from your brand, create accounts, and can opt in to marketing. With Make E Shop, for example, you choose a template, add products with variants, connect your own gateway such as Razorpay, PayU, Cashfree, PhonePe or Paytm, and can offer cash on delivery with an order limit and optional email confirmation.',
          'The big difference is traffic. Nobody arrives automatically. You bring visitors through Instagram, WhatsApp conversations, search, ads, influencers and word of mouth. That takes effort, but every customer you win can come back without you paying a marketplace again.',
          'You also own the details that build a brand: product photography, descriptions, packaging inserts, a returns policy you choose, and a store blog. Customer segments, discount codes, gift cards and abandoned checkout emails let you bring people back on your own terms.',
        ],
        links: [
          { label: 'Marketing features', href: '/features/marketing' },
          {
            label: 'First 100 customers for a new store',
            href: '/blog/first-100-customers-online-store',
          },
        ],
      },
      {
        id: 'meesho-vs-own-store-table',
        title: 'How do Meesho and your own store compare side by side?',
        paragraphs: [
          'The table below compares the two models in general terms. Use it as a checklist rather than a scorecard; the right answer depends on your products, price point and how much time you can give to marketing.',
          'Notice that the two columns are not really competitors. Meesho is strong exactly where a new store is weak, in ready-made demand, and a store is strong where a marketplace is weak, in brand and repeat customers. That is why the most useful question is usually not "which one" but "which products and which customers belong on each".',
        ],
        table: {
          caption: 'Selling on Meesho vs your own online store (general comparison)',
          columns: ['Factor', 'Meesho', 'Your own store'],
          rows: [
            [
              'Where customers come from',
              'Meesho’s app and its marketing',
              'Your own channels: social, search, ads, referrals',
            ],
            [
              'Price setting',
              'Yours, but strong price competition',
              'Yours, with less direct comparison',
            ],
            [
              'Customer contact',
              'Through the marketplace, under its rules',
              'Direct, with consent: accounts, email, segments',
            ],
            [
              'Brand presentation',
              'Standard listing format',
              'Your design, pages, blog and domain',
            ],
            [
              'Shipping and returns',
              'Largely set by Meesho’s policies',
              'Your rates, your courier, your return policy',
            ],
            ['Costs', 'Check current supplier terms', 'Plan fee, gateway charges, marketing spend'],
            [
              'Time to first order',
              'Often fast once listings go live',
              'Depends on your audience and marketing',
            ],
          ],
        },
      },
      {
        id: 'margins-and-returns',
        title: 'What about margins, returns and cash on delivery?',
        paragraphs: [
          'Value marketplaces put steady pressure on price. When shoppers can compare dozens of similar items on one screen, small price differences decide the sale. That can work for sellers with low production costs and high volume, but it leaves little room for premium packaging, better materials or a brand story.',
          'Returns and refused deliveries deserve careful thought on any channel, and especially for low-priced products, where one returned parcel can cancel the profit of several delivered ones. On Meesho, the return rules and who pays for what are set in the supplier terms, so read them closely for your category.',
          'On your own store you write the policy. Make E Shop lets customers request returns from their account within 30 days, which you approve and refund, and cash on delivery can be limited per order and per phone number, with an optional email confirmation that cancels unconfirmed cash orders after 12 hours. You decide how much COD risk you are willing to carry.',
        ],
        checklist: [
          'Calculate profit per order after commission, shipping, returns and packaging on each channel.',
          'Track your return and refusal rate separately for each channel.',
          'Decide whether COD makes sense for your price point and set limits accordingly.',
          'Keep at least a few products where you are not competing on price alone.',
        ],
        links: [
          { label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
          { label: 'Payments and COD settings', href: '/features/payments' },
        ],
      },
      {
        id: 'doing-both',
        title: 'How do you sell on Meesho and your own store at the same time?',
        paragraphs: [
          'Running both is common and sensible, but it needs a plan. The simplest approach is to give each channel a role. Use Meesho for entry-level or high-volume items, and use your own store for full ranges, bundles, new launches, gift sets and products where your brand matters.',
          'Stock is the main operational risk. Make E Shop does not connect to Meesho, so listings and stock on the two channels are not synced automatically. Either keep separate stock for each channel, or update quantities regularly from one master sheet. Make E Shop tracks stock per location, so you can model a separate location for store stock if that helps.',
          'Be careful with price differences. If the same item is much cheaper on a marketplace, some store visitors will find it there. Many sellers keep marketplace and store ranges slightly different, or add value on their own store through bundles, gift wrapping or loyalty offers, instead of undercutting either channel.',
        ],
        checklist: [
          'Decide which products go on which channel, and why.',
          'Choose one source of truth for stock and update the other channel on a schedule.',
          'Use different bundles or pack sizes rather than different prices for identical items.',
          'Follow each marketplace’s rules about what you can include in parcels.',
        ],
        links: [
          { label: 'Multi-channel selling in India', href: '/blog/multi-channel-selling-india' },
        ],
      },
      {
        id: 'when-meesho-is-better',
        title: 'When is Meesho the better starting point?',
        paragraphs: [
          'Meesho is often the better first step if you have value-priced products, can produce or source at low cost, and do not yet have an audience. It lets you test demand, learn which designs sell, and build operational habits like packing and dispatch without spending on ads.',
          'Your own store is the better first step if you have an audience already, for example on Instagram or through offline customers, if your products carry a brand premium, or if you want to sell gift sets, customised items or bundles that do not fit a standard marketplace listing.',
          'If you have both conditions, start with the channel that gets you to real orders fastest, then add the second once your processes are steady. The goal is not to pick one forever but to stop depending on a single channel.',
        ],
        links: [
          { label: 'Make E Shop pricing', href: '/pricing' },
          { label: 'Start an online store in India', href: '/blog/start-online-store-india' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is it better to sell on Meesho or on my own website?',
        a: 'Meesho is better for quick access to price-conscious shoppers and value products. Your own website is better for brand building, margins and repeat customers. Many sellers use both, with a different role for each channel.',
      },
      {
        q: 'Does Make E Shop integrate with Meesho?',
        a: 'No. Make E Shop does not sync listings, orders or stock with Meesho or other marketplaces. If you sell on both, keep stock separate or update it from one master list.',
      },
      {
        q: 'Can I sell the same products on Meesho and my own store?',
        a: 'Generally yes, but check Meesho’s current supplier policies. Many sellers vary pack sizes, bundles or ranges between channels so the two do not compete directly on price.',
      },
      {
        q: 'Does Meesho charge commission?',
        a: 'Meesho sets its own supplier charges and has positioned itself around low costs for suppliers. Terms change, so check the current supplier terms on its official supplier site before you plan your pricing.',
      },
      {
        q: 'How do I get traffic to my own store if I start on Meesho?',
        a: 'Build an audience alongside marketplace sales: Instagram content, WhatsApp conversations with past offline buyers, search-friendly product pages and referrals. Follow marketplace rules about what you include in their parcels.',
      },
    ],
    related: [
      'marketplace-vs-own-store-india',
      'multi-channel-selling-india',
      'cod-orders-rto-checklist',
      'pricing-strategy-ecommerce-india',
    ],
    cta: { label: 'Start your own store', href: '/pricing' },
  },

  {
    slug: 'amazon-seller-vs-own-website-india',
    title: 'Amazon Seller Account vs Your Own Website in India',
    description:
      'Amazon seller account or your own website? How Amazon fees are structured, control over pricing and brand, who owns customer data, and how to run both well.',
    category: 'Marketplace strategy',
    photo: 'packing-orders',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'An Amazon seller account puts your products where many Indian shoppers already search, in exchange for marketplace fees, strict rules and limited access to customer data. Your own website gives you control over pricing, presentation and customer relationships, but you have to earn every visitor. For most growing brands the answer is both: Amazon for reach and trust, your own website for margins, repeat buyers and a brand you control.',
    takeaways: [
      'Amazon fees are built from several parts: a category-based referral fee, closing and shipping or fulfilment fees, and optional advertising.',
      'Amazon controls the buyer relationship; you get what you need to fulfil the order, not a marketing list.',
      'Your own website lets you collect customer accounts and marketing consent, run segments and bring buyers back directly.',
      'Running both works when stock, pricing and roles for each channel are planned, not left to chance.',
    ],
    sections: [
      {
        id: 'short-answer',
        title: 'Should you sell on Amazon or build your own website?',
        paragraphs: [
          'If you need sales quickly and your product is something people already search for on Amazon, a seller account can get you in front of buyers faster than a new website can. Amazon brings traffic, a trusted checkout and familiar delivery promises.',
          'If you want to build a brand, set your own prices without a marketplace fee on every order, and keep in touch with customers, you need your own website. It takes longer to grow, but the customers you win there belong to your business.',
          'This guide focuses on the practical differences between an Amazon seller account and your own website: how fees are structured, what you control, what happens to customer data, and how to run both. For a broader look at marketplaces including Flipkart, read our marketplace vs own store comparison.',
        ],
        links: [
          {
            label: 'Amazon and Flipkart vs your own store',
            href: '/blog/marketplace-vs-own-store-india',
          },
        ],
      },
      {
        id: 'amazon-fee-structure',
        title: 'How are Amazon seller fees structured?',
        paragraphs: [
          'Amazon India’s seller fees are made of several parts rather than one number. The main one is a referral fee, a percentage of the selling price that varies by category. On top of that there are usually closing fees and shipping or weight-handling fees, which depend on the fulfilment method you choose. If you use Amazon’s fulfilment service, storage and related fees also apply.',
          'Advertising is technically optional but often important in competitive categories, because sponsored listings take prominent positions in search results. Many sellers treat ad spend as part of the cost of selling on the marketplace.',
          'Amazon publishes its current fee schedule on its official seller site, and the numbers change. Always calculate fees for your specific category, price and product weight using Amazon’s own fee tools rather than averages from articles, including this one.',
        ],
        table: {
          caption: 'Where the costs sit: Amazon seller account vs your own website (general terms)',
          columns: ['Cost type', 'Amazon seller account', 'Own website on Make E Shop'],
          rows: [
            [
              'Platform charge',
              'Fees per order (see Amazon’s fee schedule)',
              'Monthly plan; see /pricing',
            ],
            [
              'Fee on each sale',
              'Category-based referral fee plus closing fees',
              'No platform fee via your own gateway or COD',
            ],
            [
              'Payment processing',
              'Handled by Amazon within its fees',
              'Your gateway’s own charges',
            ],
            [
              'Shipping',
              'Depends on fulfilment method chosen',
              'Your courier rates; you set shipping rates for customers',
            ],
            [
              'Getting visitors',
              'Marketplace traffic, plus optional ads',
              'Your own marketing: social, search, ads',
            ],
          ],
        },
        links: [{ label: 'Amazon seller site (current fees)', href: 'https://sell.amazon.in' }],
      },
      {
        id: 'control',
        title: 'How much control do you have on each?',
        paragraphs: [
          'On Amazon, you control your price, stock and listing content within Amazon’s rules. Amazon decides how listings look, how search ranks them, which seller wins the main buy button when several sell the same item, and what policies apply to returns, reviews and account health. Accounts can be restricted if metrics or documents fall short, so sellers spend real time on compliance.',
          'On your own website you set the rules. You choose the design, which products appear first, your shipping rates, your return window and what goes on each product page. On Make E Shop you start from a template, customise colours, fonts and homepage sections, write pages and a blog, and connect your own domain with HTTPS set up for you.',
          'That freedom comes with responsibility. You are responsible for clear policies, honest product information, prompt dispatch and good support. There is no marketplace safety net, but there is also no marketplace overruling you.',
        ],
        links: [
          { label: 'Online store features', href: '/features/online-store' },
          { label: 'Connect your own domain', href: '/guides/connect-a-domain' },
        ],
      },
      {
        id: 'customer-data',
        title: 'Who owns the customer data?',
        paragraphs: [
          'On Amazon, the buyer is Amazon’s customer. You receive the information needed to fulfil an order, but Amazon’s policies restrict how you can contact buyers, and you cannot use marketplace orders to build your own marketing list. Communication generally goes through Amazon’s messaging tools and rules.',
          'On your own website, customers can create accounts, and their marketing consent is stored with their record when they subscribe. On Make E Shop you can group customers into segments by spend, number of paid orders, last order date or marketing consent, export a segment to your email tool, and send an abandoned checkout reminder with a link that rebuilds the cart.',
          'This difference compounds. A brand with a list of past customers who agreed to hear from it can launch a new product to people who already trust it. A brand that sells only on a marketplace has to win each sale again, often by paying for ads.',
        ],
        checklist: [
          'Only email customers who have given marketing consent.',
          'Follow Amazon’s rules on buyer communication for marketplace orders.',
          'Give website buyers a reason to create an account, such as order tracking and easy returns.',
          'Review your privacy policy so it describes how you use customer data.',
        ],
        links: [
          { label: 'Marketing features', href: '/features/marketing' },
          {
            label: 'Customer retention for Indian stores',
            href: '/blog/customer-retention-ecommerce-india',
          },
        ],
      },
      {
        id: 'using-both',
        title: 'How do you run an Amazon account and your own website together?',
        paragraphs: [
          'Most growing brands use both. A common split: Amazon for best-sellers and shoppers who start their search there, your own website for the full range, bundles, gift sets, new launches and repeat buyers. Shoppers who find you on Amazon may later search your brand name, so a clear, trustworthy website helps convert that interest.',
          'Stock needs a plan. Make E Shop does not integrate with Amazon, so stock is not synced between them automatically. If you ship website orders yourself, you can keep website stock as its own location in Make E Shop and move units with transfers when you restock. If you use Amazon’s fulfilment service, the stock sent there is separate anyway.',
          'Pricing needs a plan too. Matching prices exactly is simple but gives shoppers no reason to buy direct. Undercutting Amazon on your site can create problems with marketplace pricing rules. Many brands keep prices aligned and add value on their website instead: bundles, exclusive variants, gift cards or a loyalty discount code for repeat buyers.',
        ],
        checklist: [
          'Choose which products and pack sizes live on each channel.',
          'Keep one master stock sheet and update both channels on a schedule.',
          'Check Amazon’s current pricing and communication policies before planning offers.',
          'Use your website for things a marketplace listing cannot do: bundles, gift sets, stories, loyalty.',
        ],
        links: [
          { label: 'Multi-channel selling in India', href: '/blog/multi-channel-selling-india' },
          { label: 'Inventory across locations', href: '/features/inventory' },
        ],
      },
      {
        id: 'getting-started-own-site',
        title: 'What do you need to launch your own website alongside Amazon?',
        paragraphs: [
          'If you already sell on Amazon, you have most of the raw material: product titles, photos, specifications and a sense of what customers ask. Rewrite descriptions for your own site rather than copying marketplace text, and use your best photos.',
          'On Make E Shop, you can add products one by one or import a CSV with Shopify-style columns, one row per variant. Images are added on each product after import. Connect your gateway, set shipping zones and rates, add your GSTIN to turn on GST invoices, and place a test order on your phone before you share the link.',
          'Start small. Launch with your best-selling range, make sure checkout and dispatch work smoothly, then add the rest. A small, polished store earns more trust than a large, unfinished one.',
        ],
        checklist: [
          'Prepare original product descriptions and your best photos.',
          'Connect your payment gateway and decide on cash on delivery limits.',
          'Set shipping rates and turn on GST invoices if you are registered.',
          'Place a test order from a phone and check the invoice and order page.',
        ],
        links: [
          { label: 'Add products and collections', href: '/guides/add-products' },
          { label: 'Set up shipping and taxes', href: '/guides/shipping-and-taxes' },
        ],
      },
      {
        id: 'when-amazon-is-better',
        title: 'When is Amazon alone the better choice?',
        paragraphs: [
          'Amazon alone can be the right choice for commodity products with little room for brand differences, for sellers who want to focus purely on sourcing and operations, or for businesses that do not have time for marketing yet. If your product competes mainly on price and availability, the marketplace may be where your customers are.',
          'Your own website becomes more valuable when you have a brand story, repeat-purchase products such as consumables or beauty items, or products that benefit from explanation, customisation or bundling. It also reduces the risk of depending on a single channel whose rules you do not set.',
          'You do not have to decide everything at once. Many sellers start on Amazon, learn what sells, then open their own website for the customers who want to buy direct.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What fees does Amazon charge sellers in India?',
        a: 'Amazon India’s fees generally include a category-based referral fee, closing fees and shipping or fulfilment fees, plus storage if you use Amazon’s fulfilment service. Advertising is optional. Check the current fee schedule on Amazon’s official seller site for your category.',
      },
      {
        q: 'Can I contact my Amazon customers for marketing?',
        a: 'Amazon restricts how sellers can contact buyers and does not let you use marketplace orders to build a marketing list. Your own website is where you can collect marketing consent and contact customers directly.',
      },
      {
        q: 'Does Make E Shop sync stock with Amazon?',
        a: 'No. Make E Shop does not integrate with Amazon, so stock and orders are not synced. Keep separate stock for each channel or update both from a master list on a schedule.',
      },
      {
        q: 'Do I need GST registration for my own website?',
        a: 'GST rules depend on your business, turnover and where you sell; ask your accountant. If you are registered, Make E Shop can issue numbered GST tax invoices with CGST, SGST or IGST once you add your GSTIN and business details.',
      },
      {
        q: 'Is it worth having my own website if I already sell well on Amazon?',
        a: 'Usually yes, as long as you can give it some attention. It reduces dependence on one channel, lets you build a customer list with consent, and gives shoppers who search your brand a direct place to buy.',
      },
    ],
    related: [
      'marketplace-vs-own-store-india',
      'multi-channel-selling-india',
      'customer-retention-ecommerce-india',
      'profit-margins-ecommerce-india',
    ],
    cta: { label: 'Start your own website', href: '/pricing' },
  },

  {
    slug: 'ondc-small-sellers-guide-india',
    title: 'ONDC for Small Sellers in India: A Plain-English Guide',
    description:
      'What ONDC is, how small Indian sellers join through seller apps, the real pros and cons, and how it fits alongside your own online store. An honest guide.',
    category: 'Marketplace strategy',
    photo: 'market-stall',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'ONDC (Open Network for Digital Commerce) is a Government of India backed open network that lets sellers on one app be discovered by shoppers on many different buyer apps. Small sellers do not join ONDC directly; they join through a seller-side app that lists their catalogue on the network and handles orders. Make E Shop is not an ONDC seller app and has no ONDC integration, so if you want ONDC orders you need a separate seller app.',
    takeaways: [
      'ONDC is a network and a set of open standards, not a single shopping app or marketplace.',
      'Sellers join through a seller-side app, which sets its own onboarding, fees and support.',
      'Demand on ONDC varies a lot by category and city; test before relying on it.',
      'Make E Shop does not offer ONDC listing or integration; your own store and an ONDC seller app are separate channels.',
    ],
    sections: [
      {
        id: 'what-is-ondc',
        title: 'What is ONDC?',
        paragraphs: [
          'ONDC stands for Open Network for Digital Commerce. It is an initiative backed by the Government of India, through the Department for Promotion of Industry and Internal Trade, to make online commerce work more like an open network than a set of closed marketplaces. The idea is similar to how UPI lets any bank app pay any other bank: a shopper using one app should be able to find and buy from a seller listed through a different app.',
          'ONDC itself is not a shopping app. It defines shared rules and technical standards that different apps follow. Buyer-side apps show products to shoppers. Seller-side apps help sellers list products and manage orders. Logistics providers can also take part, so delivery can be arranged across the network.',
          'For a small seller, the promise is reach: list once through a seller app and become discoverable on several buyer apps, instead of signing up to each marketplace separately.',
        ],
        links: [{ label: 'ONDC official site', href: 'https://ondc.org' }],
      },
      {
        id: 'how-to-join',
        title: 'How do small sellers join ONDC?',
        paragraphs: [
          'You do not connect to ONDC directly as a small business. You choose a seller-side app, sometimes called a seller network participant, sign up with it, and it puts your catalogue on the network. The list of participating apps changes over time, so check the official ONDC website for current participants rather than relying on older lists.',
          'Seller apps differ in what they offer: some focus on groceries and local stores, others on restaurants, fashion or specific regions. They also differ in onboarding requirements, fees, settlement timing, catalogue tools and support. Compare a few before signing up, and read their terms carefully.',
          'Expect to provide business and bank details, and usually GST registration depending on your category and the seller app’s requirements. You will also need a clean catalogue with accurate names, prices, images and stock, because buyer apps display your products in their own formats.',
        ],
        checklist: [
          'Shortlist seller apps that serve your category and city.',
          'Compare onboarding requirements, fees and settlement timing on each app’s official terms.',
          'Ask how orders, cancellations, returns and complaints are handled.',
          'Prepare a clean catalogue: names, prices, photos, stock and GST details.',
          'Start with a small range and measure orders before adding everything.',
        ],
        links: [
          {
            label: 'GST registration for online selling',
            href: '/blog/gst-registration-online-selling-india',
          },
        ],
      },
      {
        id: 'pros-and-cons',
        title: 'What are the pros and cons of ONDC for small sellers?',
        paragraphs: [
          'The main advantage is potential reach across several buyer apps through one seller app. ONDC has also been positioned as a way to lower the cost of selling online, since buyer and seller apps compete on the network rather than one platform setting all terms. For local businesses such as grocery stores and restaurants, it can open an online channel without building a full website.',
          'The limitations are practical. Demand is uneven: some categories and cities see steady orders, others very few. Your experience depends heavily on the seller app you choose, including its catalogue tools, support and settlement reliability. Fees exist too; buyer apps and seller apps can each charge, so read every term that applies to your orders.',
          'As with any marketplace-style channel, the shopper is on someone else’s app. You fulfil orders, but you do not build a direct relationship or a marketing list the way you can on your own website.',
        ],
        table: {
          caption: 'ONDC through a seller app vs your own online store (general comparison)',
          columns: ['Factor', 'ONDC via a seller app', 'Your own online store'],
          rows: [
            [
              'Where shoppers find you',
              'Participating buyer apps',
              'Your domain, social, search and ads',
            ],
            [
              'Who sets fees',
              'Seller app and buyer app terms',
              'Your platform plan and gateway charges',
            ],
            [
              'Brand presentation',
              'Shown in each buyer app’s format',
              'Your own design, pages and blog',
            ],
            ['Customer relationship', 'Mostly through the apps', 'Direct, with consent'],
            ['Demand', 'Varies by category and city', 'Depends on your own marketing'],
            [
              'Setup effort',
              'Seller app onboarding and catalogue',
              'Store setup, payments, shipping',
            ],
          ],
        },
      },
      {
        id: 'makeeshop-and-ondc',
        title: 'Does Make E Shop support ONDC?',
        paragraphs: [
          'No. Make E Shop is not an ONDC seller app and has no ONDC integration. Your Make E Shop store is not listed on ONDC, and products or orders are not synced with any ONDC seller app.',
          'Make E Shop is a hosted platform for running your own online store: templates, your own payment gateway such as Razorpay, PayU, Cashfree, PhonePe or Paytm, cash on delivery with limits, stock across locations, orders and returns, and GST invoices. If you want ONDC orders as well, sign up with an ONDC seller app separately and treat it as another sales channel.',
          'If ONDC is your main or only channel, a dedicated seller app may be all you need. If you want a branded website as well, the two can run side by side.',
        ],
        links: [
          { label: 'What Make E Shop is', href: '/blog/what-is-make-e-shop' },
          { label: 'All features', href: '/features' },
        ],
      },
      {
        id: 'running-alongside-own-store',
        title: 'How do you run ONDC alongside your own store?',
        paragraphs: [
          'Because there is no connection between Make E Shop and ONDC seller apps, you manage stock and catalogue in two places. Keep one master list of products, prices and stock, and update each channel from it on a fixed schedule, such as every morning and after each restock.',
          'On Make E Shop, stock is tracked per location, so you can model separate stock for your website and move units between locations when you rebalance. Keep a little buffer on the channel you update less often to avoid selling something you no longer have.',
          'Watch the numbers per channel: orders, cancellations, returns, fees and time spent. After a few months you will know whether ONDC is adding profitable orders for your category, or whether your time is better spent on your own store and other channels.',
        ],
        checklist: [
          'Keep one master product and stock sheet.',
          'Update each channel at fixed times every day.',
          'Hold a small stock buffer on the channel you update less often.',
          'Review orders, returns, fees and time per channel each month.',
        ],
        links: [
          {
            label: 'Inventory management for small stores',
            href: '/blog/inventory-management-small-online-store',
          },
          { label: 'Products and inventory features', href: '/features/inventory' },
        ],
      },
      {
        id: 'is-ondc-right',
        title: 'Is ONDC right for your business?',
        paragraphs: [
          'ONDC is worth testing if you are a local store, restaurant or seller in a category with demand on buyer apps in your city, and if a good seller app serves your category. It is a low-commitment way to try an additional channel.',
          'It is less likely to be a priority if you are building a premium brand that depends on presentation and direct customer relationships, or if your category has little activity on the network today. In that case, your own store and established channels may deliver more for the same effort.',
          'Whatever you choose, avoid depending on one channel. A mix of your own store, social selling and one or two marketplaces or networks gives you resilience if any single channel changes its rules.',
        ],
        links: [
          {
            label: 'Marketplace vs own store in India',
            href: '/blog/marketplace-vs-own-store-india',
          },
          { label: 'Make E Shop pricing', href: '/pricing' },
        ],
      },
    ],
    faqs: [
      {
        q: 'What is ONDC in simple words?',
        a: 'ONDC is a Government of India backed open network that lets shoppers on one app buy from sellers listed through other apps. It sets shared rules and standards; it is not a single marketplace.',
      },
      {
        q: 'How can a small seller join ONDC?',
        a: 'Through a seller-side app that is part of the network. You sign up with that app, complete its onboarding, and it lists your catalogue on ONDC. Check the official ONDC website for current participants.',
      },
      {
        q: 'Is Make E Shop an ONDC seller app?',
        a: 'No. Make E Shop has no ONDC integration and does not list stores on ONDC. You can run a Make E Shop store and use a separate ONDC seller app as an additional channel.',
      },
      {
        q: 'Is selling on ONDC free?',
        a: 'Not necessarily. Seller apps and buyer apps can each charge fees under their own terms, and logistics has a cost. Read the terms of the seller app you choose before listing.',
      },
      {
        q: 'Do I need GST registration to sell on ONDC?',
        a: 'Requirements depend on your category and the seller app you use. Many seller apps ask for GST registration. Check the app’s onboarding requirements and confirm your obligations with your accountant.',
      },
    ],
    related: [
      'marketplace-vs-own-store-india',
      'multi-channel-selling-india',
      'gst-registration-online-selling-india',
      'delivery-partners-ecommerce-india',
    ],
    cta: { label: 'Build your own store', href: '/pricing' },
  },
  {
    slug: 'zoho-commerce-vs-makeeshop',
    title: 'Zoho Commerce vs Make E Shop: Which Online Store Builder Fits You?',
    description:
      'Zoho Commerce vs Make E Shop for Indian sellers: store builder, Indian payment gateways, cash on delivery, GST invoices, inventory, shipping, pricing and who each one suits.',
    category: 'Platform comparison',
    photo: 'boutique-interior',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Zoho Commerce is the online store builder in the Zoho suite, so it fits businesses that already run their accounts, stock or customers on Zoho Books, Zoho Inventory or Zoho CRM. Make E Shop is a standalone hosted ecommerce platform for Indian sellers that includes the store, checkout through your own Indian gateway, cash on delivery limits, inventory and GST tax invoices in one admin, at {{std.price}} or {{pro.price}} a month including taxes. If you live in Zoho already, Zoho Commerce keeps everything connected; if you want one simple store admin without a wider software suite, Make E Shop is the more direct fit.',
    takeaways: [
      'Zoho Commerce is strongest when your business already uses other Zoho apps, because orders and stock flow into the same suite.',
      'Make E Shop is a single store admin: storefront, checkout, cash on delivery controls, stock, returns and GST invoices without connecting other apps.',
      'Both are no-code, hosted store builders that support Indian payment gateways; compare the plans that include the features you actually need.',
      'Zoho Commerce has a drag-and-drop page builder; Make E Shop uses templates changed through settings, which is less free-form but harder to break.',
    ],
    sections: [
      {
        id: 'zoho-vs-makeeshop-short-answer',
        title: 'What is the short answer: Zoho Commerce or Make E Shop?',
        paragraphs: [
          'Choose Zoho Commerce if your business already runs on Zoho, for example accounts in Zoho Books, stock in Zoho Inventory or leads in Zoho CRM. The store then becomes one more part of a suite you know, and your team keeps working in familiar screens.',
          'Choose Make E Shop if you want a complete online store in one admin without adopting a wider software suite. You sign up, pick one of 15 free templates, add products and get a store on a makeeshop.in subdomain or your own domain. Checkout connects to your own Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal account, cash on delivery has built-in limits, and GST tax invoices are generated from your orders.',
          'Both are Indian-friendly, hosted and need no coding. The real question is whether you want an ecommerce module inside a business suite, or a store builder that does the selling side on its own.',
        ],
      },
      {
        id: 'store-building',
        title: 'How do the store builders compare?',
        paragraphs: [
          'Zoho Commerce includes a drag-and-drop website builder with themes, so you can place sections and elements on a page visually. That gives more layout freedom, and it also means more care is needed to keep every page tidy on mobile.',
          'Make E Shop starts from a template for your industry. You change colours, typography, page structure, homepage content and sections from the theme editor, and you can preview any template on your own products before applying it. Templates are validated design choices, so a change cannot break checkout and nobody can add scripts to your pages.',
        ],
        links: [
          { label: 'Browse Make E Shop templates', href: '/templates' },
          { label: 'Online store features', href: '/features/online-store' },
        ],
      },
      {
        id: 'payments-and-cod',
        title: 'Which handles Indian payments and cash on delivery better?',
        paragraphs: [
          'Zoho Commerce supports several payment gateways used in India; check Zoho’s current list for the gateways and payment methods available to your business. Make E Shop lets you connect your own gateway: Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal. Keys are checked with the gateway when you save them, money settles to your own account, and shoppers pay by UPI, cards, net banking or wallets on the gateway’s secure page.',
          'For cash on delivery, Make E Shop has an order value limit, a cap on open cash orders per phone number and an optional email confirmation that cancels unconfirmed cash orders after 12 hours and releases their stock. These checks help keep fake COD orders and returned parcels down.',
        ],
        links: [
          { label: 'Set up payments (guide)', href: '/guides/set-up-payments' },
          { label: 'Payments features', href: '/features/payments' },
        ],
      },
      {
        id: 'gst-inventory-shipping',
        title: 'GST invoices, inventory and shipping',
        paragraphs: [
          'Zoho’s strength is the wider suite: Zoho Books for accounting and GST returns, Zoho Inventory for stock across channels. If you already pay for those, connecting the store to them is the main reason to pick Zoho Commerce.',
          'Make E Shop keeps these inside the store admin. It issues numbered GST tax invoices with CGST, SGST or IGST and HSN codes, credit notes for refunds, and prepares GSTR-1 and GSTR-3B data for your accountant to review. Stock is tracked per variant and per location, with purchase orders, suppliers, transfers and a history of every change.',
          'For shipping, Make E Shop has zones with rates by price, weight or subtotal. It does not yet connect to courier aggregators, so shipments are booked in your courier’s panel and the tracking number is added to the order. Zoho Commerce offers shipping integrations, including Indian aggregators; check which ones are available on your plan.',
        ],
        table: {
          caption:
            'Zoho Commerce vs Make E Shop at a glance (check each platform for current details)',
          columns: ['Question', 'Zoho Commerce', 'Make E Shop'],
          rows: [
            [
              'What it is',
              'Store builder inside the Zoho business suite',
              'Standalone hosted store for Indian sellers',
            ],
            [
              'Page design',
              'Drag-and-drop builder with themes',
              '15 free templates, theme editor, no code',
            ],
            [
              'Indian gateways',
              'Several; check Zoho’s current list',
              'Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe, PayPal',
            ],
            [
              'Cash on delivery controls',
              'Check current options',
              'Order limit, per-phone cap, optional email confirmation',
            ],
            [
              'GST',
              'Through Zoho Books and Zoho’s billing tools',
              'Tax invoices, credit notes, GSTR-1/3B preparation built in',
            ],
            [
              'Courier aggregators',
              'Shipping integrations available',
              'Not yet; add tracking numbers manually',
            ],
            [
              'Pricing',
              'See zoho.com/commerce',
              '{{std.price}}/month Standard, {{pro.price}}/month Pro, incl. taxes',
            ],
          ],
        },
        links: [{ label: 'GST invoicing features', href: '/features/gst-invoicing' }],
      },
      {
        id: 'cost',
        title: 'How should you compare the cost?',
        paragraphs: [
          'Make E Shop Standard costs {{std.intro}}/month for the first {{std.introPeriod}}, then {{std.price}}/month or {{std.yearly}} a year; Pro costs {{pro.price}}/month or {{pro.yearly}} a year. Prices include taxes and both plans have a {{trial}}-day free trial. Sales through your own gateway or cash on delivery carry no platform fee.',
          'For Zoho Commerce, open its pricing page and pick the plan with the features you need, then add any other Zoho apps you would pay for, such as Books or Inventory. If you already pay for those apps, Zoho Commerce may cost you less in practice; if you do not, compare the full bundle.',
        ],
        checklist: [
          'Use the plan on each platform that includes payments and the features you need.',
          'Add other apps or modules you would pay for alongside the store.',
          'Count gateway charges separately; they apply on both.',
          'Check whether prices are shown before or after GST.',
        ],
        links: [
          { label: 'Make E Shop pricing', href: '/pricing' },
          { label: 'Zoho Commerce official site', href: 'https://www.zoho.com/commerce/' },
        ],
      },
      {
        id: 'who-should-choose',
        title: 'Who should choose which?',
        paragraphs: [
          'Zoho Commerce suits businesses that already use Zoho apps, want drag-and-drop page design, or need courier label printing inside the store admin today.',
          'Make E Shop suits product sellers who want a simple, complete store in one admin, rupee pricing including taxes, their own Indian gateway without a platform fee, cash on delivery controls and GST invoices without setting up an accounting suite. Try both free trials with your real products and place a test order on your phone before you decide.',
        ],
        links: [
          {
            label: 'Best ecommerce platforms in India',
            href: '/blog/best-ecommerce-platform-india-2027',
          },
          { label: 'Moving from another platform', href: '/switch' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Zoho Commerce good for Indian sellers?',
        a: 'Yes, especially for businesses already using Zoho Books, Zoho Inventory or Zoho CRM, because the store connects to the same suite. Check its current payment gateways, shipping integrations and plan pricing before you start.',
      },
      {
        q: 'Is Make E Shop an Indian alternative to Zoho Commerce?',
        a: 'Yes. Make E Shop is a hosted ecommerce platform for Indian businesses with Indian payment gateways, cash on delivery limits, inventory and GST tax invoices built in, priced at {{std.price}} or {{pro.price}} a month including taxes with a {{trial}}-day free trial.',
      },
      {
        q: 'Can I build an online store without coding on either platform?',
        a: 'Yes. Both are no-code store builders. Zoho Commerce uses a drag-and-drop editor; Make E Shop uses ready templates customised through settings.',
      },
      {
        q: 'Can I move my products from Zoho Commerce to Make E Shop?',
        a: 'Yes, if you export your products as a CSV. Make E Shop imports Shopify-style columns with one row per variant, so you may need to rename columns first. Images are added on each product afterwards, and customers and past orders are not imported.',
      },
    ],
    related: [
      'best-ecommerce-platform-india-2027',
      'shopify-vs-makeeshop-india',
      'wix-vs-makeeshop-india',
      'create-ecommerce-website-without-coding',
    ],
    cta: { label: 'See plans and start your free trial', href: '/pricing' },
  },
];
