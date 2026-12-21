import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-09T09:00:00+05:30';

export const START_ONLINE_ARTICLES: MarketingArticle[] = [
  {
    slug: 'create-online-store-free-india',
    title: 'How to Create an Online Store for Free in India (Honest Guide)',
    description:
      'Free ways to sell online in India, from marketplaces and WhatsApp to free website builders, what each one costs you later, and when a paid store makes sense.',
    category: 'Getting started',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'You can start selling online in India without paying anything upfront by using a WhatsApp Business catalog, social media posts or a marketplace listing, but none of these is a free website you fully control. Free website builder plans usually come with limits such as a branded subdomain, platform branding or fees on sales. Make E Shop is not free: it has a {{trial}}-day free trial with no card needed, then paid plans starting at {{std.intro}} a month for the first {{std.introPeriod}} and {{std.price}} a month after that.',
    takeaways: [
      'Truly free options exist, but each one charges you in another way: commissions, limits, lost control or your own time.',
      'A marketplace listing has no website cost, yet commissions, fees and GST rules apply to every sale.',
      'WhatsApp and Instagram are free to use and good for testing demand, but they do not give you a checkout, stock tracking or order records.',
      'Make E Shop has a {{trial}}-day free trial, then Standard at {{std.intro}}/month for {{std.introPeriod}} and {{std.price}}/month after, or Pro at {{pro.price}}/month. 18% GST is added at checkout; gateway charges are separate.',
    ],
    sections: [
      {
        id: 'can-you-create-a-store-for-free',
        title: 'Can you really create an online store for free in India?',
        paragraphs: [
          'Yes, if by store you mean a way to show products and take orders. Many Indian sellers take their first orders through a WhatsApp Business catalog, an Instagram profile or a listing on a marketplace, and none of these asks for a monthly fee to get started. If you mean a website on your own domain with its own checkout, stock tracking and invoices, the honest answer is that it is rarely free for long. Somebody pays for the hosting, the security certificate, the payment connection and the software updates, and that cost usually comes back to you as a subscription, a commission or a limit.',
          'That is not a reason to avoid free options. They are a sensible way to check whether people want what you sell before you spend money on a website. The mistake is assuming that a free tool will stay free as you grow, or that it gives you the same control as a store you run yourself. This guide lists the free options one by one, what each costs you in practice, and the point at which a paid store starts to make sense.',
          'One thing to be clear about from the start: Make E Shop is not a free website builder. It offers a {{trial}}-day free trial so you can build and test a store without paying, and after that you choose a paid plan. The prices are listed further down so you can compare them with the free routes on equal terms.',
        ],
      },
      {
        id: 'free-options-compared',
        title: 'What are the free ways to sell online, and what do they cost you later?',
        paragraphs: [
          'The table below compares the common free or near-free routes for an Indian seller. The costs listed are the indirect ones: what you give up or pay per sale rather than as a monthly bill. Exact marketplace commissions and app features change often, so check the current terms of each service before you rely on them.',
          'Notice that the free routes are free to start but not free to run. A marketplace takes a share of every order. A social profile depends on reach you do not control. A free website builder plan usually limits the parts that matter most once orders arrive, such as your own domain, payment options or the number of products.',
        ],
        table: {
          caption: 'Free ways to start selling online in India and their usual trade-offs',
          columns: ['Option', 'Upfront cost', 'What it costs you later', 'Best for'],
          rows: [
            [
              'Marketplace listing',
              'Usually no listing fee',
              'Commission and fees on each sale, marketplace rules, no direct customer relationship; GST rules apply',
              'Reaching shoppers who already search there',
            ],
            [
              'WhatsApp Business catalog',
              'Free app',
              'Manual order taking, manual payment checks, no stock tracking or invoices',
              'Existing customers and local buyers',
            ],
            [
              'Instagram or Facebook posts',
              'Free to post',
              'Reach depends on the platform; orders still happen in messages',
              'Showing products and building an audience',
            ],
            [
              'Free website builder plan',
              'Free tier',
              'Branded subdomain, platform branding, product or feature limits, possible fees on sales',
              'Trying a simple catalog page',
            ],
            [
              'Self-hosted open-source software',
              'Software is free',
              'Hosting, domain, security updates and developer time',
              'Sellers with technical help',
            ],
          ],
        },
      },
      {
        id: 'marketplaces-whatsapp-instagram',
        title: 'Marketplaces, WhatsApp catalogs and Instagram: free, with conditions',
        paragraphs: [
          'Marketplaces give you shoppers and a ready checkout. In return they set the rules: commissions, fees, return policies, listing standards and how your products are ranked. You also do not get the customer relationship in the way you would on your own store. GST is another point to check: marketplace selling has its own registration rules, which are covered in our article on selling online without GST.',
          'A WhatsApp Business catalog costs nothing and works well when your buyers already know you. The limits appear as volume grows. Every order is a conversation, payment is a UPI screenshot you have to match by hand, stock lives in your head or a notebook, and there is no order history a staff member can pick up. Instagram is similar: it is good at showing products and building trust, but the sale itself usually moves into direct messages.',
          'Meta has changed its shopping features for Instagram and Facebook several times over the years, so check what is currently available to your account rather than relying on older guides. Treat these channels as places to be found, not as the only place your business lives.',
        ],
        links: [
          {
            label: 'WhatsApp catalog vs online store',
            href: '/blog/whatsapp-catalog-vs-online-store',
          },
          { label: 'Marketplace vs own store', href: '/blog/marketplace-vs-own-store-india' },
          {
            label: 'Can you sell online without GST?',
            href: '/blog/sell-online-without-gst-india',
          },
        ],
      },
      {
        id: 'free-website-builder-limits',
        title: 'What are the limits of free website builder plans?',
        paragraphs: [
          'Free website builder tiers exist to show you the product and move you to a paid plan, which is fair as long as you know the limits upfront. Common ones are a web address on the builder’s own subdomain, the builder’s branding on your pages, a cap on products or storage, fewer payment options, no custom domain, and in some cases a fee on each sale. Read the plan comparison page, not just the headline that says free.',
          'Self-hosted open-source store software is free to download, but you pay for hosting, a domain, backups and security updates, and often for a developer when a plugin breaks the checkout. For a seller without technical help, the time cost is usually larger than the subscription saved.',
          'Before choosing any free plan, ask three questions. Can I use my own domain? Can I take UPI and card payments into my own account? Can I export my products and orders if I leave? If the answer to any of these is no, the plan is fine for testing but risky as the base of a growing business.',
        ],
        checklist: [
          'Check whether your own domain is allowed on the free tier.',
          'Check which payment methods work and whether there is a fee on each sale.',
          'Check product, storage and staff limits.',
          'Check whether the builder’s branding appears on your store.',
          'Check that you can export products and orders later.',
        ],
      },
      {
        id: 'make-e-shop-price',
        title: 'What does Make E Shop cost after the free trial?',
        paragraphs: [
          'Every new Make E Shop store starts with a {{trial}}-day free trial, and no card is needed to start it. During the trial you can pick a template, add products, connect payments and place test orders. After the trial you choose a paid plan to keep selling. Prices are in Indian rupees, and 18% GST is added at checkout. Your payment gateway’s own processing charges are separate on every plan.',
          'The Standard plan costs {{std.intro}} a month for the first {{std.introPeriod}}, then {{std.price}} a month, or {{std.yearly}} paid yearly. It has a {{std.fee}} platform fee on sales taken through the built-in payments option, and no platform fee on sales through your own gateway or cash on delivery. The Pro plan costs {{pro.price}} a month or {{pro.yearly}} paid yearly, has no platform fee on sales and includes every premium template. Every plan includes 15 free templates; premium designs on Standard start at ₹299, one-time.',
          'Plan prices can change, so treat the pricing page as the source of truth. If you are comparing Make E Shop with a free option, compare the total monthly cost of running the business, including commissions, your time and the sales you lose to a slow manual process, rather than the subscription line alone.',
        ],
        table: {
          caption: 'Make E Shop plans (18% GST added at checkout; gateway charges separate)',
          columns: ['Plan', 'Price', 'Platform fee on sales', 'Templates'],
          rows: [
            [
              'Free trial',
              '₹0 for {{trial}} days, no card needed',
              'Not applicable',
              'Build and test',
            ],
            [
              'Standard',
              '{{std.intro}}/month for {{std.introPeriod}}, then {{std.price}}/month (or {{std.yearly}}/year)',
              '{{std.fee}} on built-in payments; none on your own gateway or COD',
              '15 free; premium from ₹299 one-time',
            ],
            [
              'Pro',
              '{{pro.price}}/month (or {{pro.yearly}}/year)',
              'None',
              'All premium templates included',
            ],
          ],
        },
        links: [
          { label: 'Current plans and pricing', href: '/pricing' },
          { label: 'What an online store costs in India', href: '/blog/online-store-cost-india' },
        ],
      },
      {
        id: 'when-to-move-to-paid-store',
        title: 'When is it worth paying for your own store?',
        paragraphs: [
          'A paid store starts to earn its cost when manual work begins to lose you sales or hours. Typical signs are missed messages, orders taken for items you no longer have in stock, customers asking for a proper invoice, and time spent every evening matching UPI payments to chats. At that point a checkout that takes payment, reduces stock and records the order is worth more than the subscription.',
          'Your own store also gives you things the free routes do not: your own domain, a customer list you can contact with consent, discount codes, abandoned checkout emails and order records your accountant can use. None of this replaces marketing. A new store still needs you to bring visitors from WhatsApp, Instagram, search and word of mouth.',
          'A practical path for many small Indian sellers is to start free on WhatsApp or Instagram, confirm that people buy, then use a free trial to build a store and move repeat customers to it. You keep the social channels for discovery and use the store for checkout.',
        ],
      },
      {
        id: 'free-start-plan',
        title: 'A zero-cost way to start this week',
        paragraphs: [
          'If you have no budget today, you can still prepare everything a store will need later. The work below costs nothing except time, and none of it is wasted when you move to a paid store, because product details, photos and policies carry over directly.',
          'When you are ready, start a free trial and load the products you prepared. Seven days is enough to build a small store and run test orders if your product information is ready before you begin.',
        ],
        checklist: [
          'Set up a WhatsApp Business profile with your hours, address and catalog.',
          'Photograph your products in daylight with your phone.',
          'Write a title, price, sizes and care notes for each product in a spreadsheet.',
          'Decide your delivery area, delivery charge and whether you will accept cash on delivery.',
          'Write a short return and refund policy.',
          'Check whether you need GST registration for the way you plan to sell.',
        ],
        links: [
          { label: 'Product photography with a phone', href: '/blog/product-photography-phone' },
          { label: 'Create your store guide', href: '/guides/create-your-store' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Make E Shop free?',
        a: 'No. Make E Shop has a {{trial}}-day free trial with no card needed. After that you choose a paid plan: Standard at {{std.intro}} a month for the first {{std.introPeriod}} and then {{std.price}} a month (or {{std.yearly}} a year), or Pro at {{pro.price}} a month (or {{pro.yearly}} a year). 18% GST is added at checkout; gateway charges are separate.',
      },
      {
        q: 'What is the cheapest way to sell online in India?',
        a: 'A WhatsApp Business catalog or social media posts cost nothing to start and suit sellers with an existing local audience. They become expensive in time as orders grow, because payments, stock and order records are all handled by hand.',
      },
      {
        q: 'Do free website builders let me use my own domain?',
        a: 'Many free tiers do not, or they put their own branding on the store. Check the plan comparison page of any builder for domain, branding, payment and product limits before you start.',
      },
      {
        q: 'Is selling on a marketplace free?',
        a: 'Listing is often free, but marketplaces charge commissions and fees on sales, and the exact amounts depend on the marketplace and category. GST registration rules for marketplace sellers also apply, so check them before you list.',
      },
      {
        q: 'Can I build my store during the trial and pay later?',
        a: 'Yes. You can set up products, a template, payments and test orders during the {{trial}}-day trial. To keep selling after the trial, you choose a paid plan.',
      },
    ],
    related: [
      'online-store-cost-india',
      'start-online-store-india',
      'marketplace-vs-own-store-india',
      'whatsapp-business-ecommerce-india',
    ],
    cta: { label: 'Start your {{trial}}-day free trial', href: '/pricing' },
  },

  {
    slug: 'create-ecommerce-website-without-coding',
    title: 'Create an Ecommerce Website Without Coding: Step-by-Step Guide',
    description:
      'A step-by-step guide for non-technical Indian business owners to build an ecommerce website without code: products, design, payments, delivery and launch.',
    category: 'Getting started',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'You can create an ecommerce website without writing code by using a hosted store builder: you fill in forms for products, pick a template, connect a payment gateway and set delivery rates. The hard work is preparing product information and deciding how you will take payments and deliver orders. With your products ready, a small store can be built and tested within a few days.',
    takeaways: [
      'A hosted store builder handles hosting, security and checkout, so your work is content and decisions, not code.',
      'Prepare product names, prices, photos and variants before you sign up; that is where most of the time goes.',
      'Connect payments in test mode, place a test order on your phone, then switch to live.',
      'Set delivery rates, policies and GST details before sharing your store link.',
    ],
    sections: [
      {
        id: 'what-no-code-means',
        title: 'What does building a store without coding actually involve?',
        paragraphs: [
          'A no-code store builder is a hosted service where every part of the website is set up through forms and settings. You type a product name, upload photos, choose a price and click save. The builder turns that into a product page, adds it to your catalog and connects it to a checkout. You never edit HTML, install plugins or manage a server.',
          'What you still do yourself is the business work: deciding what to sell, writing clear descriptions, taking good photos, choosing how customers pay and deciding how orders are delivered. Those decisions take more time than the clicks. A store owner who prepares them in advance usually finishes setup much faster than one who starts with an empty spreadsheet.',
          'This guide uses Make E Shop as the example because its setup steps are documented in our guides. The same order of work applies to most hosted builders.',
        ],
      },
      {
        id: 'prepare-before-signup',
        title: 'Step 1: Prepare your products and decisions before you sign up',
        paragraphs: [
          'Start with a spreadsheet. For each product write the title, a short description, price, stock quantity, SKU if you use one, weight in grams if you will charge delivery by weight, and the options it comes in such as size or colour. Keep photos in one folder named by product. If you sell clothing, write a size chart once and reuse it.',
          'Then write down four decisions: which payment gateway you will use (or whether you will start with cash on delivery), where you deliver and what you charge, your return and refund policy, and whether you are registered for GST. Each of these is a setting in the store, and you will be asked for them during setup.',
        ],
        checklist: [
          'Product spreadsheet with title, price, stock, options and weight',
          'Product photos in daylight, at least one clean front view each',
          'Payment choice: your own gateway account, cash on delivery or both',
          'Delivery area and delivery charges',
          'Return, refund and cancellation policy text',
          'GSTIN, legal name and registered address if you are registered',
        ],
        links: [
          {
            label: 'How to write product descriptions',
            href: '/blog/how-to-write-product-descriptions',
          },
        ],
      },
      {
        id: 'create-account-and-store',
        title: 'Step 2: Create your account and store',
        paragraphs: [
          'On Make E Shop, open the sign-up page and enter your name, email and a password of at least 12 characters. A confirmation link arrives by email and stays valid for 24 hours. After confirming, you name your store, choose the store address and add a contact email. Choose the store address carefully: it becomes your store’s web address and is the one thing you cannot change later, although you can connect your own domain on top of it.',
          'Next you pick your currency and answer what you will sell. The store starts with a matching template that you can change any time. Every new store starts with a {{trial}}-day free trial and no card is needed to start.',
        ],
        links: [{ label: 'Guide: create your store', href: '/guides/create-your-store' }],
      },
      {
        id: 'add-products-collections',
        title: 'Step 3: Add products and collections',
        paragraphs: [
          'Go to Products and click Add product. Enter the title and description and leave the status on Draft until the product is ready. If the product comes in sizes or colours, add options; a product can have up to three options, and each combination becomes a variant with its own price, SKU, weight and starting stock. Save the product, then upload images (JPEG, PNG, WebP, GIF or AVIF up to 20 MB) and add alt text that describes each photo.',
          'When a product is ready, set its status to Active so it appears on your storefront. Group products into collections such as New arrivals, Sarees or Gift boxes. A collection can be manual, where you pick products, or automated, where products with a certain tag are included. If you already have products in a spreadsheet from another platform, the Products page has an Import option for CSV files.',
        ],
        links: [
          { label: 'Guide: add products and collections', href: '/guides/add-products' },
          { label: 'Products and inventory features', href: '/features/inventory' },
        ],
      },
      {
        id: 'choose-template-design',
        title: 'Step 4: Choose a template and adjust the design',
        paragraphs: [
          'Templates control how your store looks. Make E Shop includes 15 free templates, one for each of its 15 industries, and premium designs you can buy once per store. You can preview a template before applying it, and switching later keeps your products and wording in place.',
          'After applying a template, adjust colours, fonts, layout and homepage wording from the admin. Templates are made of validated design settings, so changing them cannot break the store. Keep the first version simple: a clear logo, one strong homepage image, your main collections and a short line saying what you sell and where you deliver.',
        ],
        links: [
          { label: 'Browse templates', href: '/templates' },
          { label: 'Guide: apply a template', href: '/guides/apply-a-template' },
        ],
      },
      {
        id: 'connect-payments',
        title: 'Step 5: Connect payments and cash on delivery',
        paragraphs: [
          'Your store needs a way to get paid before it can take orders. In Settings, open the Payments tab. You can connect your own gateway account (Razorpay, PayU, Cashfree, PhonePe, Paytm, Stripe or PayPal) by pasting its API keys and clicking Verify and connect. Start in test mode so no real money moves, then switch to live. Alternatively, stores selling in rupees can set up Razorpay through the platform by entering business, PAN and bank details.',
          'You can also offer cash on delivery. Make E Shop lets you limit COD and, optionally, ask shoppers to confirm cash orders by email; unconfirmed orders are cancelled after 12 hours and their stock is released. That helps reduce fake orders, which matter a lot for small Indian sellers paying return shipping.',
          'Card and UPI details are entered on the gateway’s own secure page, not on the store’s servers. Gateway processing charges are set by your gateway and are separate from your plan.',
        ],
        links: [
          { label: 'Guide: set up payments', href: '/guides/set-up-payments' },
          {
            label: 'How to accept UPI payments on your website',
            href: '/blog/accept-upi-payments-website',
          },
        ],
      },
      {
        id: 'shipping-taxes-policies',
        title: 'Step 6: Set delivery rates, taxes and policies',
        paragraphs: [
          'Until you add a shipping zone, customers get free standard shipping and no tax is charged, so set this up before launch. In Settings, Shipping, create a zone and add rates. Rates can depend on minimum or maximum order value or weight, which lets you offer, for example, free delivery above a certain order value. When you ship an order, you add the courier name and tracking number on the order so the customer can see it.',
          'If you are registered for GST, open Settings, Taxes, enter your GSTIN, legal name and registered address and turn on GST invoices. Give each product its GST rate and HSN code. Paid or shipped orders then get numbered tax invoices with CGST and SGST inside your state and IGST for other states. If you are not registered, do not add GST rates; read our guide on selling without GST first.',
          'Finally, write your pages: About, Contact, Shipping, Returns and Refunds, Terms and Privacy. Policies appear in the footer and at checkout, and they answer the questions that stop first-time buyers.',
        ],
        links: [
          { label: 'Guide: shipping and taxes', href: '/guides/shipping-and-taxes' },
          {
            label: 'Terms and privacy policy for your store',
            href: '/blog/terms-conditions-privacy-policy-store',
          },
        ],
      },
      {
        id: 'test-and-launch',
        title: 'Step 7: Test on your phone, then launch',
        paragraphs: [
          'Most Indian shoppers will see your store on a phone, so test there. Open the store, search for a product, add two items to the cart, apply a discount code if you made one, and pay in test mode. Check that the order appears in your admin, the stock reduced and the confirmation email arrived. Then try a cash on delivery order and cancel it.',
          'You can keep the store behind a password page until you are ready. When you launch, connect your own domain if you have one, share the link on WhatsApp and Instagram, and ask your first few customers for honest feedback about anything that confused them.',
        ],
        checklist: [
          'Place a test order on a phone with a test payment',
          'Confirm stock reduced and the order shows in admin',
          'Check the order confirmation email',
          'Check delivery charges for a small and a large order',
          'Read every policy page once on a phone',
          'Connect your domain and remove the password page',
        ],
        links: [{ label: 'Guide: connect your own domain', href: '/guides/connect-a-domain' }],
      },
    ],
    faqs: [
      {
        q: 'Do I need a developer to create an ecommerce website?',
        a: 'Not for a standard online store. A hosted builder handles hosting, security and checkout through settings and forms. You may want help with photography, copywriting or a custom design, but not with code.',
      },
      {
        q: 'How long does it take to build a store without coding?',
        a: 'Account and store creation take a few minutes. The real time goes into preparing products, photos, policies and payment accounts. With those ready, a small store can be built and tested in a few days.',
      },
      {
        q: 'Can I take UPI payments without coding?',
        a: 'Yes. You connect a payment gateway account by pasting its API keys in the Payments settings. Shoppers then pay by UPI, cards and other methods the gateway supports, on the gateway’s secure page.',
      },
      {
        q: 'Can I change my store design later?',
        a: 'Yes. You can switch templates any time, and your products and wording stay in place. You can also adjust colours, fonts and layout without code.',
      },
      {
        q: 'Can I use my own domain name?',
        a: 'Yes. You add the domain in your admin, create the DNS records shown, verify it and make it primary. The original store address keeps working after you connect your own domain.',
      },
    ],
    related: [
      'start-online-store-india',
      'ecommerce-website-design-tips',
      'domain-vs-hosting-online-store',
      'mobile-optimization-online-store',
    ],
    cta: { label: 'Build your store with a free trial', href: '/pricing' },
  },

  {
    slug: 'ecommerce-website-small-business-india',
    title: 'Ecommerce Website for Small Business in India: A Checklist',
    description:
      'What a small shop, kirana or boutique in India needs from an ecommerce website: catalog, UPI and COD, delivery, GST invoices, stock, plus a checklist.',
    category: 'Store setup',
    photo: 'boutique-interior',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A small business ecommerce website in India needs fewer features than most platforms advertise, but the ones it needs must work well: a clear mobile catalog, UPI and card payments into your own account, controlled cash on delivery, sensible delivery charges, stock that matches your shop, and GST invoices if you are registered. Use the checklist in this article to judge any platform against what your shop actually does every day.',
    takeaways: [
      'Start from your daily routine: how customers order today, how they pay and how goods reach them.',
      'Payments into your own account, controlled COD and accurate stock matter more than fancy design.',
      'A kirana, a boutique and a home business need different delivery and catalog setups.',
      'Check total monthly cost, including gateway charges and any fee on sales, not just the plan price.',
    ],
    sections: [
      {
        id: 'start-from-how-you-sell',
        title: 'What should a small business want from an ecommerce website?',
        paragraphs: [
          'A small shop does not need an enterprise platform. It needs a website that matches how it already sells, removes manual work and does not create new problems. Before comparing platforms, write down how a customer orders from you today, how they pay, how the goods reach them and what goes wrong most often. A neighbourhood store taking phone orders, a boutique sending photos on WhatsApp and a home baker taking festival pre-orders will each give very different answers.',
          'Those answers become your requirements. If most customers pay by UPI, the website needs a reliable UPI checkout into your own account. If many want cash on delivery, you need ways to limit COD risk. If you sell from a shop and a storeroom, stock needs to be tracked in both places. Everything else is secondary until these basics work.',
        ],
      },
      {
        id: 'catalog-and-mobile',
        title: 'A catalog customers can browse on a phone',
        paragraphs: [
          'Most of your visitors will arrive on a phone, often from a link shared in WhatsApp or Instagram. The product page should load quickly, show clear photos, state the price and available sizes or variants, and explain delivery and returns without the customer having to ask. Collections such as Daily essentials, Festive wear or Under ₹500 help shoppers find things fast.',
          'Look for variants (size, colour, weight or pack size) with separate prices and stock, bulk import from a spreadsheet if you have many items, and a search that works. A kirana or grocery store with hundreds of items will rely on CSV import and collections much more than a boutique with forty pieces.',
        ],
        links: [
          {
            label: 'Mobile optimization for online stores',
            href: '/blog/mobile-optimization-online-store',
          },
          {
            label: 'Collection page optimization',
            href: '/blog/collection-page-optimization-ecommerce',
          },
        ],
      },
      {
        id: 'payments-cod',
        title: 'Payments: UPI, cards and cash on delivery',
        paragraphs: [
          'Indian shoppers expect UPI at checkout, and many also use cards, net banking and wallets. The simplest setup is a payment gateway account in your own business name, connected to your store, so money settles directly to your bank account. Check the gateway’s own charges and settlement timelines, as these are separate from any website subscription.',
          'Cash on delivery still matters for first-time buyers and for local orders. It also carries the risk of refused parcels and fake orders. A good small business website should let you turn COD on or off, set limits and ideally confirm COD orders before you ship. On Make E Shop, COD has order limits, each phone number can only hold a few open cash orders, and you can require email confirmation, after which unconfirmed orders are cancelled after 12 hours.',
        ],
        links: [
          { label: 'Payments features', href: '/features/payments' },
          { label: 'COD and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
        ],
      },
      {
        id: 'delivery-and-orders',
        title: 'Delivery rules and order handling',
        paragraphs: [
          'Decide your delivery model before you launch. A local shop might deliver itself within a few kilometres and charge a flat fee, while a boutique shipping across India will use courier aggregators or individual couriers and charge by weight or order value. Your website should let you set delivery rates that match, such as free delivery above a minimum order value, and you should state your delivery area clearly on the site.',
          'Once orders arrive, you need one place to see them, print packing slips, add the courier and tracking number, and handle returns and refunds. Phone and walk-in customers matter too: being able to create an order yourself, sometimes called a draft order, and send an invoice to pay online saves a lot of back-and-forth for a shop that still takes orders by phone.',
        ],
        links: [
          { label: 'Orders features', href: '/features/orders' },
          {
            label: 'Delivery partners for ecommerce in India',
            href: '/blog/delivery-partners-ecommerce-india',
          },
        ],
      },
      {
        id: 'stock-gst-records',
        title: 'Stock, GST invoices and records your accountant can use',
        paragraphs: [
          'If you sell the same items in a shop and online, stock is where problems begin. Selling an item online that just sold at the counter means a cancelled order and an unhappy customer. Look for stock that reduces automatically with online orders and can be tracked across locations such as the shop and a storeroom, and update it as part of your daily closing routine.',
          'If you are GST registered, your website should issue proper tax invoices with your GSTIN, the right rate and HSN code for each product, and CGST and SGST or IGST depending on where the customer is. Credit notes for returns and exports for return preparation save time at month end. Make E Shop prepares GST invoices, credit notes and GSTR-1 and GSTR-3B summaries from your store records; preparation is not automatic filing, and you should review them with your accountant.',
        ],
        links: [
          { label: 'GST invoicing features', href: '/features/gst-invoicing' },
          {
            label: 'Inventory management for small stores',
            href: '/blog/inventory-management-small-online-store',
          },
        ],
      },
      {
        id: 'by-business-type',
        title: 'What changes for a kirana, a boutique or a home business?',
        paragraphs: [
          'The core features are the same, but the priorities differ. The table below shows where each type of small business should focus first. Use it to decide what to set up on day one and what can wait.',
        ],
        table: {
          caption: 'Ecommerce priorities by type of small business',
          columns: ['Business type', 'Focus first', 'Watch out for'],
          rows: [
            [
              'Kirana or grocery store',
              'Many SKUs via spreadsheet import, local delivery charges, phone orders',
              'Stock accuracy, perishable items, delivery area',
            ],
            [
              'Clothing boutique',
              'Variants by size and colour, good photos, size charts, returns process',
              'Exchanges, COD refusals, GST rate by product',
            ],
            [
              'Home business (food, crafts, gifts)',
              'Small curated catalog, clear lead times, pre-orders',
              'Licences for food, delivery packaging, GST status',
            ],
            [
              'Specialty shop (books, electronics, decor)',
              'Detailed product information, search, shipping across India',
              'Breakage in transit, warranty and return terms',
            ],
          ],
        },
        links: [
          { label: 'Sell clothes online in India', href: '/blog/sell-clothes-online-india' },
          {
            label: 'Sell homemade products online',
            href: '/blog/sell-homemade-products-online-india',
          },
        ],
      },
      {
        id: 'cost-and-checklist',
        title: 'The small business ecommerce website checklist',
        paragraphs: [
          'Use this checklist to compare any platform, including ours. A platform that misses one of the first six items will cost you time every day. When comparing prices, add the plan price, any fee the platform takes on sales, gateway charges and paid add-ons such as premium themes. For reference, Make E Shop Standard costs {{std.intro}} a month for the first {{std.introPeriod}} then {{std.price}} a month, with a {{std.fee}} platform fee only on sales through its built-in payments; Pro costs {{pro.price}} a month with no platform fee. 18% GST is added to both, and both start with a {{trial}}-day free trial.',
        ],
        checklist: [
          'Mobile-friendly product pages with variants and clear photos',
          'UPI and card payments into your own account',
          'Cash on delivery with limits or confirmation',
          'Delivery rates by order value or weight, and a clear delivery area',
          'Stock that updates with orders and works across locations',
          'GST tax invoices and credit notes if you are registered',
          'Order management with packing slips, tracking and refunds',
          'A way to create orders for phone customers',
          'Discount codes and abandoned checkout emails',
          'Your own domain and the ability to export your data',
          'Staff accounts with limited permissions',
        ],
        links: [
          { label: 'See all features', href: '/features' },
          { label: 'Pricing', href: '/pricing' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Does a small shop really need an ecommerce website?',
        a: 'Not always. If all your customers walk in or order on WhatsApp and you are not losing sales, a catalog may be enough. A website starts to pay off when manual order taking, payment matching and stock errors cost you time or customers.',
      },
      {
        q: 'Can a kirana store sell online with its own website?',
        a: 'Yes. A kirana store needs bulk product import, local delivery charges and a way to handle phone orders. Stock accuracy and a clear delivery area matter most, especially for perishable items.',
      },
      {
        q: 'Should a small business offer cash on delivery?',
        a: 'Often yes, because many Indian shoppers trust it for a first order. Limit the risk with COD order limits, confirmation of COD orders and a clear policy for refused deliveries.',
      },
      {
        q: 'Do I need GST registration to have an ecommerce website?',
        a: 'Having a website does not by itself require GST registration. What matters is your turnover, whether you supply goods to other states and whether you sell through a marketplace. Check the rules and confirm with a CA.',
      },
    ],
    related: [
      'start-online-store-india',
      'inventory-management-small-online-store',
      'cod-orders-rto-checklist',
      'online-store-cost-india',
    ],
    cta: { label: 'Try it free for {{trial}} days', href: '/pricing' },
  },

  {
    slug: 'whatsapp-catalog-vs-online-store',
    title: 'WhatsApp Catalog vs Online Store: Which Fits Your Business?',
    description:
      'An honest comparison of a WhatsApp Business catalog and your own online store in India: costs, payments, stock, scale and how to use both together.',
    category: 'Platform comparison',
    photo: 'packing-orders',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A WhatsApp Business catalog is free and works well for a small number of orders from customers who already know you. An online store adds a checkout, automatic payment confirmation, stock tracking and order records, which matter once order volume grows or you sell to strangers. Most growing Indian sellers end up using both: WhatsApp for conversations and the store for checkout.',
    takeaways: [
      'WhatsApp catalogs are free and personal, but every order, payment check and stock update is manual.',
      'An online store takes payment, reduces stock and records the order without you in the loop.',
      'Switch when manual work starts losing you sales, not when a tool looks impressive.',
      'Use WhatsApp to answer questions and share product links; let the store handle checkout.',
    ],
    sections: [
      {
        id: 'quick-answer',
        title: 'WhatsApp catalog or online store: the short answer',
        paragraphs: [
          'If you take a handful of orders a day from people who already know you, a WhatsApp Business catalog is often enough. It is free, customers already have the app, and a personal reply builds trust. If you take more orders than you can comfortably reply to, sell to people who have never met you, or need proper invoices and stock tracking, an online store starts to make sense.',
          'The choice is not either or. Many sellers keep WhatsApp for questions and relationships and send customers to a store link when they are ready to buy. The rest of this article explains the differences in detail so you can decide where your business is today.',
        ],
      },
      {
        id: 'how-whatsapp-catalog-works',
        title: 'How does selling through a WhatsApp catalog work?',
        paragraphs: [
          'The WhatsApp Business app lets you create a business profile with your address and hours, and a catalog of products with photos, prices and descriptions. Customers can browse the catalog inside WhatsApp and send you the items they want. You then confirm availability, share payment details, check the payment and arrange delivery, all in the chat.',
          'This works because it is personal. A customer can ask whether a kurta runs small, request another photo or negotiate a bundle. For local shops and home businesses, that conversation is often what closes the sale. The features available in WhatsApp change from time to time and can differ by account, so check what your app currently offers in its business tools.',
          'The weakness is that everything after the conversation is manual. Payments arrive as UPI screenshots you have to match to orders. Stock is tracked separately, if at all. There is no order history a staff member can search, and messages get buried when volume grows.',
        ],
        links: [
          {
            label: 'WhatsApp Business for ecommerce in India',
            href: '/blog/whatsapp-business-ecommerce-india',
          },
        ],
      },
      {
        id: 'side-by-side',
        title: 'WhatsApp catalog vs online store, side by side',
        paragraphs: [
          'The table compares the two on the points that affect a small Indian seller day to day. Neither column is better in every row; the question is which rows matter most to you right now.',
        ],
        table: {
          caption: 'WhatsApp Business catalog compared with your own online store',
          columns: ['Point', 'WhatsApp Business catalog', 'Own online store'],
          rows: [
            [
              'Cost to start',
              'Free app',
              'Subscription; Make E Shop has a {{trial}}-day free trial',
            ],
            ['Checkout', 'In chat, by hand', 'Cart and checkout, any time of day'],
            [
              'Payments',
              'UPI or bank transfer, checked manually',
              'Gateway confirms payment before the order is marked paid',
            ],
            ['Cash on delivery', 'Agreed in chat', 'Setting with limits and optional confirmation'],
            ['Stock', 'Tracked separately', 'Reduces automatically with each order'],
            ['Order records', 'Chat history', 'Searchable orders, exports, packing slips'],
            ['GST invoices', 'Made separately', 'Can be generated from orders if registered'],
            ['Found on search engines', 'No', 'Yes, product pages can be indexed'],
            ['Personal touch', 'Strong', 'Needs good product pages and support'],
            ['Scales with volume', 'Poorly, one chat at a time', 'Well, many checkouts at once'],
          ],
        },
      },
      {
        id: 'when-whatsapp-is-enough',
        title: 'When is a WhatsApp catalog enough?',
        paragraphs: [
          'WhatsApp alone is a reasonable choice when you are testing a product idea, serving a local area, selling made-to-order items that need discussion, or taking only a few orders a day. It is also a good fit when your customers are mostly repeat buyers who prefer to message you directly.',
          'In these cases the manual work is small and the personal service is a real advantage. Spending money on a store before you know people want your product is a common early mistake. Use the free period to learn what customers ask, which products sell and what price works.',
        ],
        checklist: [
          'Fewer orders a day than you can comfortably handle by hand',
          'Customers mostly know you or come by referral',
          'Products need discussion or customisation before ordering',
          'Delivery is local or you ship occasionally',
          'You are still testing what sells',
        ],
      },
      {
        id: 'when-you-need-a-store',
        title: 'When do you need an online store?',
        paragraphs: [
          'The signs are usually practical. You miss messages and lose orders. You sell an item twice because stock was not updated. You spend evenings matching payment screenshots to chats. Customers ask for a proper invoice or want to order at midnight without waiting for a reply. New customers from ads or search do not trust a chat-only business enough to pay upfront.',
          'An online store solves these by doing the routine work automatically. The checkout takes payment through your gateway, the order is marked paid only when the gateway confirms it, stock reduces, and the customer gets a confirmation email. You can add discount codes, send one abandoned checkout reminder email, and export orders for your accountant.',
          'A store also gives you something WhatsApp cannot: pages that can be found on search engines, and a web address you own. That matters if you want growth beyond your existing contacts.',
        ],
        links: [
          { label: 'Checkout features', href: '/features/checkout' },
          { label: 'Marketing features', href: '/features/marketing' },
        ],
      },
      {
        id: 'use-both-together',
        title: 'How to use WhatsApp and an online store together',
        paragraphs: [
          'The most effective setup for many Indian sellers is a split: WhatsApp for conversation, the store for transactions. When a customer asks about a product on WhatsApp, answer the question and share the product link from your store. They can see all sizes and photos, pay by UPI or choose cash on delivery, and you get a complete order without typing it out.',
          'Put your store link in your WhatsApp Business profile and your Instagram bio. Use WhatsApp broadcast lists or status updates, within WhatsApp’s rules on messaging customers, to announce new collections with links to the store. Keep personal service where it adds value, such as sizing advice, custom orders and complaints, and let the store handle the routine.',
          'For customers who still prefer ordering by message, you can create the order yourself in the store admin as a draft order and email them an invoice to pay online, or mark it paid if they paid another way. That keeps every sale in one set of records.',
        ],
        checklist: [
          'Add your store link to your WhatsApp Business profile',
          'Reply to product questions with the product page link',
          'Announce new stock with links, not just photos',
          'Record chat orders as draft orders in the store',
          'Use WhatsApp for sizing help, custom requests and complaints',
        ],
        links: [
          { label: 'Multi-channel selling in India', href: '/blog/multi-channel-selling-india' },
        ],
      },
      {
        id: 'moving-from-whatsapp',
        title: 'Moving from WhatsApp to a store without losing customers',
        paragraphs: [
          'Start by putting the products you already have in your WhatsApp catalog into the store, with the same photos and prices so regular customers recognise them. Tell your regular buyers personally that they can now order and pay on the website any time, and that you are still available on WhatsApp for questions.',
          'Expect some customers to keep messaging for a while. Answer them as before, but share the store link each time. Over a few weeks, most routine orders move to the store, and your chats become shorter and more useful.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is a WhatsApp Business catalog free?',
        a: 'The WhatsApp Business app and its catalog are free to use. Costs appear in your time: taking orders, checking payments and tracking stock by hand. Larger messaging setups through official business messaging services are usually paid.',
      },
      {
        q: 'Can I accept payments through a WhatsApp catalog?',
        a: 'Customers commonly pay by UPI or bank transfer after agreeing the order in chat, and you check the payment yourself. Payment features inside WhatsApp vary by account and change over time, so check what your app currently supports.',
      },
      {
        q: 'Does Make E Shop connect to WhatsApp?',
        a: 'You can share any product or store link in WhatsApp chats, status updates and your business profile. Customers then order and pay on your store. Check the features page for the current list of what the platform includes.',
      },
      {
        q: 'Should I stop using WhatsApp once I have a store?',
        a: 'No. Keep WhatsApp for questions, custom requests and support. Use the store for checkout, payment confirmation and order records.',
      },
    ],
    related: [
      'whatsapp-business-ecommerce-india',
      'instagram-selling-guide-online-store',
      'multi-channel-selling-india',
      'first-100-customers-online-store',
    ],
    cta: { label: 'Start your store free for {{trial}} days', href: '/pricing' },
  },

  {
    slug: 'sell-online-without-gst-india',
    title: 'Can You Sell Online Without GST in India? Rules Explained',
    description:
      'When online sellers in India need GST registration: own website vs marketplace, thresholds, inter-state sales and the 2023 relief for small sellers.',
    category: 'Legal & tax',
    photo: 'checkout-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'In some cases, yes. Under the CGST Act, a seller below the registration threshold who sells goods only within their own state is generally not required to register, and since October 2023 small sellers can supply goods within their state through e-commerce operators without registration if they meet the conditions. Selling goods to buyers in other states generally requires GST registration whatever your turnover. This is general information, not tax advice: rules change, so confirm your situation with a chartered accountant.',
    takeaways: [
      'Below the threshold and selling goods only within your state: registration is generally not compulsory.',
      'Inter-state supply of goods generally requires registration from the first sale, whatever the turnover.',
      'Since 1 October 2023, small suppliers of goods selling within their state through a marketplace can use an enrolment number instead of GST registration, if they meet the conditions.',
      'An unregistered seller must not charge GST to customers.',
      'Rules and thresholds change; check gst.gov.in and CBIC notifications and confirm with a CA before you decide.',
    ],
    sections: [
      {
        id: 'short-answer',
        title: 'Can you sell online without GST registration?',
        paragraphs: [
          'Sometimes. Whether you need to register depends mainly on four things: your aggregate turnover across India, whether you supply goods to buyers in other states, whether you sell through an e-commerce operator such as a marketplace, and what you sell. A seller who sells only within their own state, stays under the threshold and sells taxable goods through their own channels is in a very different position from one who ships across India or lists on a national marketplace.',
          'This article explains the general rules in plain language so you know what questions to ask. It is not tax advice and it cannot tell you what applies to your business. GST law is changed through amendments and notifications, sometimes several times a year, and the details depend on your state and products. Read the official sources linked below and confirm with a chartered accountant (CA) or GST practitioner before deciding not to register.',
        ],
        links: [
          { label: 'GST portal (gst.gov.in)', href: 'https://www.gst.gov.in/' },
          { label: 'CBIC GST information', href: 'https://cbic-gst.gov.in/' },
        ],
      },
      {
        id: 'threshold-rules',
        title: 'What is the GST registration threshold?',
        paragraphs: [
          'Section 22 of the CGST Act sets the basic rule: you must register when your aggregate turnover in a financial year crosses the threshold. For suppliers of goods only, the threshold is ₹40 lakh in most states, following a 2019 notification. It is lower in some states, at ₹20 lakh or ₹10 lakh depending on the state. For suppliers of services, the general threshold is ₹20 lakh, and ₹10 lakh in some special category states.',
          'Aggregate turnover is calculated on your PAN across all of India, and includes taxable, exempt and export supplies and inter-state supplies, excluding the taxes themselves. It is not just your online sales: if you also run a shop, both count. Check the current threshold for your state on the GST portal or with your CA, because the state you operate from matters.',
          'Section 23 also says that a person supplying only goods or services that are wholly exempt from GST, or not taxable, is not liable to register. Whether your products fall in that category depends on their classification, which is exactly the kind of question a CA should confirm.',
        ],
        table: {
          caption:
            'General GST registration thresholds (verify the current figure for your state on gst.gov.in)',
          columns: ['Type of supplier', 'General threshold', 'Lower threshold in some states'],
          rows: [
            ['Goods only', '₹40 lakh', '₹20 lakh or ₹10 lakh, depending on the state'],
            [
              'Services, or goods and services',
              '₹20 lakh',
              '₹10 lakh in some special category states',
            ],
          ],
        },
      },
      {
        id: 'section-24-compulsory',
        title: 'When is GST registration compulsory regardless of turnover?',
        paragraphs: [
          'Section 24 of the CGST Act lists categories of people who must register even if their turnover is below the threshold. Two of them matter most for online sellers. The first is anyone making inter-state taxable supplies. The second is anyone supplying goods or services through an electronic commerce operator who is required to collect tax at source (TCS) under Section 52. E-commerce operators themselves must also register.',
          'There are exceptions that have been added over time through notifications. Suppliers of services making inter-state supplies below the threshold have been exempted from compulsory registration, and service suppliers selling through e-commerce operators below the threshold have a similar exemption, except for certain notified services. In 2023, an exemption was added for small suppliers of goods selling within their own state through e-commerce operators, explained below.',
          'For goods, the inter-state rule is the one that catches most small sellers. If you are not registered and a customer in another state orders a product from you, shipping it to them is generally an inter-state taxable supply that requires registration. At the time of writing we are not aware of a general exemption for small sellers shipping goods to other states, but check for newer notifications before relying on that.',
        ],
        table: {
          caption:
            'Common online selling situations and the usual registration position (general guide only)',
          columns: ['Situation', 'Usual position', 'Check'],
          rows: [
            [
              'Own website, goods, buyers only in your state, below threshold',
              'Registration generally not compulsory',
              'Threshold for your state; how your sales are routed',
            ],
            [
              'Own website, goods shipped to other states',
              'Registration generally required, whatever the turnover',
              'Any newer exemption notification',
            ],
            [
              'Marketplace, goods, only within your state, below threshold',
              'May sell without registration using an enrolment number since 1 October 2023, if conditions are met',
              'Whether the marketplace supports it; conditions',
            ],
            [
              'Marketplace, goods shipped to other states',
              'Registration required',
              'Marketplace seller requirements',
            ],
            [
              'Services below threshold',
              'Exemptions may apply, including for inter-state services',
              'Whether your service is a notified exception',
            ],
          ],
        },
        links: [
          {
            label: 'CBIC central tax notifications',
            href: 'https://cbic-gst.gov.in/central-tax-notifications.html',
          },
        ],
      },
      {
        id: 'own-website',
        title: 'Selling on your own website without GST',
        paragraphs: [
          'When you sell through your own website, you are the supplier and you sell directly to the customer. There is no marketplace collecting TCS on your behalf. So the question is usually the normal one: are you above the threshold for your state, and are you supplying goods to other states? If you are below the threshold and every order is delivered within your own state, registration is generally not compulsory.',
          'In practice this means a small seller who wants to stay unregistered has to keep inter-state orders out. Say clearly on the store which areas you deliver to, set your delivery terms to match, and check each order’s delivery address before accepting it. If an out-of-state order comes in, cancel and refund it rather than shipping it. How your specific setup is treated, including how payments are collected and settled, is a question to confirm with your CA.',
          'Many sellers find that the restriction to one state limits growth more than registration would cost. Voluntary registration lets you sell across India, issue tax invoices to business buyers and claim input tax credit on business purchases, but it also brings returns to file every period. Weigh both with your CA.',
        ],
        checklist: [
          'Confirm the threshold for your state and estimate your aggregate turnover',
          'Decide whether you will deliver only within your state',
          'State your delivery area on the store and in your shipping policy',
          'Check every order’s delivery state before shipping',
          'Do not charge or show GST on prices or receipts while unregistered',
          'Review the decision with a CA as sales grow',
        ],
      },
      {
        id: 'marketplace-2023-relief',
        title: 'Selling on marketplaces: the 2023 relief for small sellers',
        paragraphs: [
          'Before October 2023, anyone supplying goods through an e-commerce operator that collects TCS had to register for GST, even with very small sales. The GST Council recommended relief for small intra-state sellers, and CBIC notifications issued in July 2023, including Notification No. 34/2023-Central Tax, put it into effect from 1 October 2023.',
          'Under this relief, a supplier of goods selling through an e-commerce operator can do so without GST registration if, among other conditions, all their supplies are within one state or union territory, their aggregate turnover is below the registration threshold, they do not make inter-state supplies, and they have a PAN. Instead of a GSTIN, the seller gets an enrolment number from the GST portal, and the marketplace must not allow them to make inter-state supplies. Whether a particular marketplace supports enrolled sellers, and in which categories, is up to that marketplace.',
          'From the same date, sellers under the composition scheme were also allowed to supply goods through e-commerce operators, within their state. Composition is a simpler scheme with a lower tax rate and fewer returns for small businesses, but it does not allow inter-state supplies and has its own conditions. Ask your CA whether it suits you.',
        ],
        links: [
          { label: 'GST portal tutorials and FAQs', href: 'https://tutorial.gst.gov.in/' },
          { label: 'GST Council', href: 'https://gstcouncil.gov.in/' },
        ],
      },
      {
        id: 'what-not-to-do',
        title: 'What you must not do as an unregistered seller',
        paragraphs: [
          'An unregistered seller cannot collect GST from customers. Do not add GST to your prices, do not print GST on a bill, and do not quote a GSTIN you do not hold. If you set up a store before registering, make sure no GST rates are active. In Make E Shop, tax is charged only when you add tax rates, and GST invoices can only be turned on after entering a GSTIN, legal name and registered address.',
          'Do not assume that staying small keeps you safe forever. Track your aggregate turnover across all channels each month, including shop sales. If you approach the threshold, or want to sell to another state, start the registration process in time rather than after the fact. Registration is applied for online on the GST portal.',
        ],
        links: [
          { label: 'Guide: shipping and taxes', href: '/guides/shipping-and-taxes' },
          { label: 'GST invoicing features', href: '/features/gst-invoicing' },
        ],
      },
      {
        id: 'after-registering',
        title: 'What changes once you register?',
        paragraphs: [
          'Once registered, you charge GST at the rate that applies to each product, issue tax invoices with the required details, and file returns such as GSTR-1 and GSTR-3B on time. If you also sell on marketplaces, they collect TCS on your sales there, which you can claim in your returns. You can also claim input tax credit on eligible business purchases.',
          'Make E Shop can help with the records: after you enter your GSTIN, paid or shipped orders get numbered tax invoices with CGST and SGST inside your state and IGST for other states, each product carries its GST rate and HSN code, and the admin prepares GSTR-1 and GSTR-3B summaries from your store records. That is preparation, not automatic filing; review everything with your accountant before you file.',
        ],
        links: [
          {
            label: 'GST registration for online selling',
            href: '/blog/gst-registration-online-selling-india',
          },
          { label: 'GST invoicing for ecommerce', href: '/blog/gst-invoicing-ecommerce-guide' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I sell on my own website without GST in India?',
        a: 'Generally yes, if your aggregate turnover is below the threshold for your state, you sell taxable goods only to buyers within your own state, and no other rule requires registration. Shipping goods to other states generally requires registration. Confirm your situation with a CA.',
      },
      {
        q: 'Can I sell on Amazon or Flipkart without GST?',
        a: 'Since 1 October 2023, small suppliers of goods can sell within their own state through e-commerce operators without registration, using an enrolment number, if they meet the conditions. Whether a marketplace supports this for your category is up to the marketplace. Inter-state marketplace sales require registration.',
      },
      {
        q: 'Do I need GST to ship products to another state?',
        a: 'For goods, inter-state taxable supply generally requires GST registration whatever your turnover, under Section 24 of the CGST Act. Check for newer notifications and confirm with a CA.',
      },
      {
        q: 'What is the GST threshold for online sellers?',
        a: 'The general threshold is ₹40 lakh for suppliers of goods only and ₹20 lakh for services, with lower figures in some states. The compulsory registration rules for inter-state supply and some e-commerce sales can apply below these limits.',
      },
      {
        q: 'Can I charge GST if I am not registered?',
        a: 'No. Only registered persons can collect GST. If you are not registered, your prices and bills should not include GST.',
      },
      {
        q: 'Is this article tax advice?',
        a: 'No. It is general information based on the CGST Act and CBIC notifications as we understand them at the time of writing. Rules change, so check gst.gov.in and CBIC and confirm with a chartered accountant.',
      },
    ],
    related: [
      'gst-registration-online-selling-india',
      'gst-invoicing-ecommerce-guide',
      'ecommerce-legal-requirements-india',
      'ecommerce-tax-filing-india',
    ],
    cta: { label: 'See plans and GST tools', href: '/pricing' },
  },
];
