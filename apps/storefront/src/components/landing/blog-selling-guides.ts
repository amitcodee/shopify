import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-06T09:00:00+05:30';

export const SELLING_GUIDES: MarketingArticle[] = [
  {
    slug: 'what-is-make-e-shop',
    title: 'What Is Make E Shop? A Guide to Building Your First Store',
    description:
      'Learn how Make E Shop works, what to prepare before creating a store, and how to evaluate templates, products, payments and your first order.',
    category: 'Getting started',
    photo: 'laptop-shop-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Make E Shop is a hosted ecommerce website builder for Indian businesses. It brings a branded storefront, product catalog and order management into one platform. MakeeShop and makeeshop.in refer to the same product. This guide walks through a small store example so you can decide what to prepare and what to test before launching.',
    takeaways: [
      'Your storefront is where customers shop; your admin is where you maintain products and process orders.',
      'Prepare product information and fulfillment rules before choosing the final design.',
      'Evaluate the complete buying workflow with your own products and check current plan details before subscribing.',
    ],
    sections: [
      {
        id: 'how-it-works',
        title: 'How does Make E Shop work?',
        paragraphs: [
          'A hosted store builder provides the website software and hosting for your store. You configure the catalog, appearance and operating settings through an admin. Your customer visits the storefront, chooses a product and uses checkout. Your team then manages the resulting order. These are connected parts of running a shop, rather than separate websites you need to build yourself.',
          'For example, imagine a small business selling ceramic mugs. Its storefront needs photographs, capacity, care instructions, price and delivery information. Its admin needs a separate SKU and accurate stock for each sellable mug. A beautiful homepage does not replace these details: the customer needs enough information to choose, and the person packing needs to know exactly which item was ordered.',
        ],
        links: [{ label: 'Explore the Make E Shop feature overview', href: '/features' }],
      },
      {
        id: 'prepare-products',
        title: 'Prepare a small catalog you can actually fulfill',
        paragraphs: [
          'Start with a few products you already understand. Write down the product name, selling price, SKU, available quantity and any size or color options. Photograph the actual item and explain what is included. For the mug example, capacity, material, dimensions and whether the listing is a single mug or a set all affect the purchase decision.',
          'In Make E Shop, create products in the admin and group them into collections. Keep unfinished products as drafts while checking their information. Use the Inventory page for stock changes after creation. Avoid advertising a broad assortment before you have checked each combination: a blue mug and a white mug may have very different quantities available.',
        ],
        checklist: [
          'Prepare one complete listing before copying its structure to other products.',
          'Use distinct SKUs for items that must be counted separately.',
          'Check your descriptions and photos against the stock you will ship.',
        ],
        links: [
          { label: 'Add products and collections step by step', href: '/guides/add-products' },
        ],
      },
      {
        id: 'design-and-address',
        title: 'Choose a design and a store address',
        paragraphs: [
          'Preview templates with the kind of products you sell. Check whether a long title remains readable, whether the first image shows the product clearly and how easily a visitor reaches a collection on a phone. Make the menu useful: a small ceramics shop might start with mugs, sets and care information instead of many nearly empty categories.',
          'Your store address lets you begin checking the storefront. If you want your own branded domain, use the domain setup guide and the DNS values shown in your admin. Keep domain account access with the business and record renewal details. A custom address helps customers recognize the store, but connecting it does not by itself create search traffic.',
        ],
        links: [
          { label: 'Browse storefront templates', href: '/templates' },
          { label: 'Understand domains and hosting', href: '/blog/domain-vs-hosting-online-store' },
        ],
      },
      {
        id: 'payments-and-orders',
        title: 'Connect payments and rehearse the order workflow',
        paragraphs: [
          'Review the supported payment options and configure the method that suits your business. Gateway approval, available payment methods and provider charges depend on your account. Follow the supported test process before using live payments. If offering cash on delivery, decide how your team confirms and fulfills those orders.',
          'Walk through the full mug purchase as a customer. Select the right variant, review shipping costs and finish the supported test checkout. Then switch to the admin: verify the product, quantity, delivery address and payment status, and follow the packing workflow. Also test a cancelled payment and an unavailable item so you know what customers see when the happy path ends.',
        ],
        links: [
          { label: 'Set up payments', href: '/guides/set-up-payments' },
          { label: 'Plan cash-on-delivery operations', href: '/blog/cod-orders-rto-checklist' },
        ],
      },
      {
        id: 'evaluate-fit',
        title: 'Decide whether the platform fits your business',
        paragraphs: [
          'Use the current pricing page to check subscription terms and included features. Add your domain, photography, payment processing, packing and delivery costs to your own budget. Ask about any essential external integration before relying on it; an integration needed for your existing workflow should be demonstrated with the actual service you use.',
          'Keep a short acceptance list: a customer can understand the item, choose the right variant, see delivery terms, place an order and contact the business. Your team can identify the order and fulfill it correctly. Once those basics work, expand the catalog and improve the pages using real customer questions.',
        ],
        links: [
          { label: 'Review current Make E Shop plans', href: '/pricing' },
          { label: 'Contact Make E Shop with a workflow question', href: '/contact' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Are Make E Shop and MakeeShop the same platform?',
        a: 'Yes. Make E Shop is the brand name; MakeeShop and makeeshop.in are alternate references to the same platform. Use makeeshop.in to find the product, plans and setup guides.',
      },
      {
        q: 'Does creating a store automatically bring customers?',
        a: 'No. You still need useful product pages, a dependable buying experience and a plan to reach customers. Publishing a store or adding a custom domain does not guarantee search rankings or sales.',
      },
    ],
    related: [
      'start-online-store-india',
      'online-store-cost-india',
      'inventory-management-small-online-store',
    ],
    cta: { label: 'Follow the store creation guide', href: '/guides/create-your-store' },
  },
  {
    slug: 'sell-clothes-online-india',
    title: 'How to Sell Clothes Online in India: A Small Catalog Playbook',
    description:
      'Prepare a clothing store with clear size charts, accurate variants, useful photos and an exchange workflow. Includes a sample launch checklist.',
    category: 'Selling online',
    photo: 'boutique-interior',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'An online clothing store needs to answer questions a shopper would normally settle in a fitting room: how it fits, how the fabric feels, what the color looks like and what happens if the size is wrong. Start with a focused collection and make those answers visible before expanding your range.',
    takeaways: [
      'Treat every sellable size and color combination as its own stock item.',
      'Explain how measurements were taken; a size label alone is not a fit guide.',
      'Test your product page, packing process and exchange instructions together.',
    ],
    sections: [
      {
        id: 'choose-first-collection',
        title: '1. Choose a focused first collection',
        paragraphs: [
          'Define one customer need you can serve well, such as everyday cotton shirts or relaxed workwear. Then choose a manageable group of products with dependable supply. A small catalog lets you photograph the full range, verify measurements and answer customer questions consistently. Buying many styles before checking demand creates more listings and stock combinations to maintain.',
          'Suppose your first shirt comes in three sizes and two colors. That creates six combinations to count and describe. Three styles with the same options create eighteen. Record each actual combination before uploading products, including combinations you do not sell. Do not leave an unavailable size looking purchasable simply because it was generated from a list of options.',
        ],
        table: {
          caption: 'Illustrative stock sheet for one shirt style',
          columns: ['SKU', 'Color and size', 'Sellable pieces'],
          rows: [
            ['SH01-BLU-S', 'Blue / S', '4'],
            ['SH01-BLU-M', 'Blue / M', '0'],
            ['SH01-BLU-L', 'Blue / L', '3'],
          ],
        },
      },
      {
        id: 'explain-fit',
        title: '2. Write a size guide that answers real questions',
        paragraphs: [
          'State whether your chart shows body measurements or garment measurements. Explain the measurement method and use consistent units. For a shirt measured flat, a chest width is not the same number as the circumference around a person. Tell the shopper which measurement to compare and provide the information your supplier can support.',
          'Add useful fit context: relaxed or close fitting, garment length, sleeve length and whether the fabric has stretch. If a model is shown, include relevant model measurements and the size worn when you have that information and permission to publish it. Avoid claiming a universal fit or copying a generic chart that does not match the garment.',
        ],
        checklist: [
          'Check measurements on a sample from each style.',
          'Label units and explain whether measurements are flat or around the body.',
          'Place fit, fabric and care information on the product page.',
          'Review repeated fit questions and improve the description.',
        ],
      },
      {
        id: 'show-details',
        title: '3. Photograph the details shoppers cannot inspect',
        paragraphs: [
          'Use a consistent front view for collection browsing, then show the back, fabric texture, fastenings and relevant details. A flat lay can explain shape; a worn image can explain drape. If a belt or accessory is only used for styling, say whether it is included. Photograph each color you sell rather than assuming a heavily edited image will represent it accurately.',
          'Check the finished images beside the physical garment under neutral light. Screen settings can change perceived color, but that is a reason to be careful with editing, not a reason to use exaggerated saturation. Make sure text about the fabric and the photographed label agree. Keep original files so you can adjust crops without repeatedly compressing an already compressed image.',
        ],
        links: [
          {
            label: 'Plan a product photography session at home',
            href: '/blog/product-photography-phone',
          },
        ],
      },
      {
        id: 'build-product-pages',
        title: '4. Build and check the clothing product pages',
        paragraphs: [
          'In Make E Shop, use product options for size and color, and give each variant its own SKU and starting stock. After creation, maintain quantities through Inventory. Group products into useful collections such as shirts or co-ord sets. Avoid a collection for every imaginable search phrase: navigation should reflect real shopping choices and available products.',
          'Use a specific product title that describes the garment, material and distinguishing feature without repeating keywords. Read the page on a phone. Choose each available size, add the product to the cart and verify that the selected variant is clear. Check a sold-out size as well, and make sure its status is understandable before someone reaches checkout.',
        ],
        links: [
          { label: 'Create products and variants in Make E Shop', href: '/guides/add-products' },
          {
            label: 'Improve product page search information',
            href: '/blog/product-page-seo-checklist',
          },
        ],
      },
      {
        id: 'dispatch-and-exchanges',
        title: '5. Prepare dispatch and exchanges before promotion',
        paragraphs: [
          'Write clear dispatch and exchange information that matches how your business operates. Explain how a customer contacts you, what information helps identify an order and how an exchange request is reviewed. Keep these instructions accessible from the product page or store navigation. Check applicable obligations separately; a template policy is not a substitute for understanding them.',
          'During packing, compare the order SKU, garment label and physical size. Set returned pieces aside for inspection before making them available again. Record the reason for exchanges in a simple working log. If one style repeatedly generates the same question or fit complaint, investigate its chart, description and actual measurements before promoting it further.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How many products should an online clothing store launch with?',
        a: 'There is no fixed minimum. Start with a collection you can photograph, measure, count and fulfill reliably. Count size and color combinations as operational work, even when they belong to one product page.',
      },
      {
        q: 'Should sizes be separate products or variants?',
        a: 'Sizes of the same garment usually work as variants so shoppers can compare them on one page. Keep each sellable combination identifiable with its own SKU and stock quantity.',
      },
    ],
    related: [
      'product-photography-phone',
      'inventory-management-small-online-store',
      'cod-orders-rto-checklist',
    ],
    cta: { label: 'Explore templates for your clothing store', href: '/templates' },
  },
  {
    slug: 'domain-vs-hosting-online-store',
    title: 'Domain vs Hosting: What Your Online Store Actually Needs',
    description:
      'Understand domains, hosting and store software. Learn how to prepare a branded store address and check DNS, HTTPS and links before launch.',
    category: 'Store setup',
    photo: 'team-planning',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A domain is the address customers use to reach your store. Hosting runs the website, and ecommerce software provides the catalog and checkout. With a hosted platform such as Make E Shop, the store software and hosting come together, while a custom domain still needs its own registration and connection.',
    takeaways: [
      'Separate the domain registration, DNS service and store platform in your planning.',
      'Use the DNS records shown for your own store rather than copying another merchant\'s settings.',
      'Check the final HTTPS address and important links before putting it in ads or packaging.',
    ],
    sections: [
      {
        id: 'three-parts',
        title: 'Understand the three parts of a store website',
        paragraphs: [
          'Think of your store address, website infrastructure and shopping tools as three responsibilities. They may be purchased together or from different providers. Owning a domain does not create a product catalog, and buying generic hosting does not automatically create a checkout. Start by identifying which parts your chosen platform provides.',
          'For a hosted Make E Shop storefront, you configure the shop within the platform rather than installing the store application on a separate hosting account. If you also own a branded domain, its registrar controls the registration and renewal. Your DNS provider holds the records that direct the address to the store. The registrar and DNS provider may be the same company, but that is not required.',
        ],
        table: {
          caption: 'What each part does',
          columns: ['Part', 'Purpose', 'What to keep track of'],
          rows: [
            [
              'Domain',
              'A memorable address such as shop.example.com',
              'Registration owner, renewal and access',
            ],
            [
              'DNS',
              'Directs the address to the right service',
              'Active provider and required records',
            ],
            [
              'Hosting and store software',
              'Runs the storefront, catalog and checkout',
              'Subscription, account access and supported features',
            ],
          ],
        },
      },
      {
        id: 'choose-address',
        title: 'Choose an address you can use consistently',
        paragraphs: [
          'Prefer a name that customers can recognize, spell and repeat. Check that the name fits your business before paying for it, and consider the renewal cost as well as the first purchase price. Avoid choosing a long string of product keywords only because you hope it will rank. The address also has to work in conversations, emails and printed materials.',
          'A subdomain such as shop.example.com can be useful if your main domain already hosts another website. Decide which address you want customers to use before changing records. Keep the domain account under business control, document who can renew it and use the account protection options available from the provider.',
        ],
      },
      {
        id: 'connect-domain',
        title: 'Connect a custom domain in Make E Shop',
        paragraphs: [
          'Open Settings, then Domains in your store admin. Add the address you want to connect. The admin provides a TXT record for ownership verification and a CNAME record for routing. Copy the values shown for your store into the active DNS provider. Follow that provider\'s instructions for its record-name field; some interfaces add the base domain automatically.',
          'Use Verify after saving the records. If verification remains pending, check that you edited the authoritative DNS provider, entered the correct hostname and copied the complete value. Existing records or an accidentally repeated domain name can point to the wrong destination. Allow time for changes to become visible, then verify again. Once connected, choose Make primary for the address you want the platform to use.',
        ],
        checklist: [
          'Record the current DNS settings before editing.',
          'Change only the records needed for the store connection.',
          'Keep unrelated mail and verification records intact.',
          'Use the current values shown in your own admin.',
        ],
        links: [
          { label: 'Follow the custom domain setup guide', href: '/guides/connect-a-domain' },
        ],
      },
      {
        id: 'check-live-address',
        title: 'Check the customer journey on the final address',
        paragraphs: [
          'Open the connected HTTPS address in a fresh browser session and confirm it shows the correct store without a certificate warning. Visit a product, collection and contact page, then test the supported checkout flow. A working homepage does not establish that all the links a customer will use are correct.',
          'Check the addresses in navigation and newly generated customer communications. Keep links consistent with the primary domain. If replacing an existing store, make a list of valuable old product and collection URLs and plan their destinations before switching. Domain connection alone does not recreate old content or prove that every previous link redirects correctly.',
        ],
        links: [
          {
            label: 'Review the ecommerce SEO launch checklist',
            href: '/blog/ecommerce-seo-checklist-india',
          },
        ],
      },
      {
        id: 'avoid-mixups',
        title: 'Keep domain, email and store support responsibilities clear',
        paragraphs: [
          'A custom website address does not automatically create a mailbox such as hello@example.com. If you need branded email, check the email service separately and preserve the DNS records it requires. Do not delete mail records while troubleshooting a storefront connection. Keeping a simple account inventory can prevent an urgent domain fix from interrupting another service.',
          'Record the registrar, DNS provider, store platform and email provider in your operating notes, along with the account owner for each. Store credentials in your password manager rather than in a shared planning sheet. When asking for help, share the affected hostname and error message through the appropriate support channel without sending passwords or private account tokens.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need separate web hosting for a Make E Shop storefront?',
        a: 'Make E Shop is a hosted store platform, so you do not need to install its storefront on a separate web hosting account. Check the current plan terms, and manage any custom domain registration separately.',
      },
      {
        q: 'Will a keyword in my domain guarantee Google rankings?',
        a: 'No. Choose an address that represents the business clearly. Useful pages, discoverable links and a working store still matter; a keyword domain is not a ranking guarantee.',
      },
    ],
    related: ['what-is-make-e-shop', 'start-online-store-india', 'ecommerce-seo-checklist-india'],
    cta: { label: 'Connect your store domain', href: '/guides/connect-a-domain' },
  },
  {
    slug: 'product-photography-phone',
    title: 'Product Photography With a Phone: A Home Shoot Checklist',
    description:
      'Create useful product photos at home with a phone. Plan lighting, angles, scale, editing and mobile checks for clearer online store listings.',
    category: 'Product content',
    photo: 'product-photography',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Useful product photography helps a shopper understand exactly what they will receive. A phone, stable setup and repeatable shot list can be enough to begin. Prioritize accurate color, visible detail and consistent framing before adding elaborate styling or effects.',
    takeaways: [
      'Photograph the actual sellable product, including differences between variants.',
      'Use each image to answer a different buying question.',
      'Check the exported photos on the product page, not only in the camera gallery.',
    ],
    sections: [
      {
        id: 'plan-shot-list',
        title: 'Plan the questions your photos need to answer',
        paragraphs: [
          'Before arranging a shoot, list what a customer cannot learn from the product title. A ceramic mug needs a clear view of its shape, handle, surface and size. A fabric pouch needs its opening, lining and closure shown. Choose images that resolve these uncertainties instead of taking many nearly identical front views.',
          'Prepare the product itself: remove dust, smooth packaging and check that the sample matches what you will sell. Keep a note of which props are included and which are only for styling. Use one straightforward lead image for easy recognition in a collection, then add details and context on the product page.',
        ],
        table: {
          caption: 'Example shot list for a ceramic mug',
          columns: ['Image', 'Question it answers', 'Check before saving'],
          rows: [
            [
              'Front or three-quarter view',
              'What does the whole product look like?',
              'Handle and base are visible',
            ],
            ['Surface close-up', 'What is the finish like?', 'Detail is sharp and representative'],
            ['Top view', 'What does the opening look like?', 'Rim and interior are clear'],
            ['Scale or in-use view', 'How large is it?', 'Pair with written dimensions'],
            ['Pack contents', 'What will arrive?', 'Only included items are presented as included'],
          ],
        },
      },
      {
        id: 'set-up-light',
        title: 'Build a repeatable lighting setup',
        paragraphs: [
          'Start beside a window with indirect daylight and a plain backdrop. Move the product or soften the light if harsh shadows hide important detail. A sheet of white card opposite the window can reflect light into the darker side. Avoid mixing strongly different light sources when they create inconsistent colors across the product.',
          'Clean the phone lens, stabilize the phone on a stand and mark the positions of the product and camera. This makes it easier to photograph the next item at the same angle. Take a test image and zoom in to check focus on the product itself. For reflective materials, adjust the position of the light and background before trying to fix distracting reflections through editing.',
        ],
        checklist: [
          'Keep the background and camera distance consistent within a collection.',
          'Check highlights on shiny surfaces and detail in shadows.',
          'Use the phone timer if touching the shutter moves the camera.',
          'Repeat the same setup for each color variant.',
        ],
      },
      {
        id: 'capture-honestly',
        title: 'Capture scale, texture and variant differences',
        paragraphs: [
          'Use a normal camera view when possible and step back enough to avoid obvious distortion. A very close wide-angle image can exaggerate the nearest edge. Include a close-up for texture, but keep at least one full view so shoppers can relate the detail to the whole object. Show relevant imperfections for unique or handmade pieces.',
          'A lifestyle image can make scale easier to understand, but it should not replace written measurements. If a product is a set of two, make that explicit in the text and imagery. For different colors or patterns, photograph representative variants and make the selection clear. Do not use recoloring or generative edits to imply a finish or included accessory that the real product does not have.',
        ],
      },
      {
        id: 'edit-and-export',
        title: 'Edit for clarity and keep the originals',
        paragraphs: [
          'Crop consistently, straighten the image and make restrained exposure and white-balance adjustments. Compare the edited result with the item under neutral light. Removing a stray piece of dust is different from hiding a feature the buyer will receive. Avoid aggressive sharpening and filters that change the apparent material or color.',
          'Keep the original image separately from the web export. Use a supported image format and choose a size that remains sharp at the storefront\'s displayed dimensions without uploading unnecessarily large files. There is no single ideal file size for every product photo: inspect both the visual result and how quickly the page loads on a phone. Use descriptive filenames to keep your own media organized.',
        ],
      },
      {
        id: 'publish-and-check',
        title: 'Check images inside the storefront',
        paragraphs: [
          'Upload images to the product in Make E Shop and add short, useful alt text describing what the image shows. For example, "blue ceramic mug with a curved handle, side view" is more informative than a string of sales keywords. Avoid repeating the entire product description in every image label.',
          'Review the collection thumbnail, main product image and gallery on a phone. Look for clipped handles, unreadable details and crops that make two variants look identical. Ask someone unfamiliar with the product to explain what is included and estimate its size. If the photos suggest something different from the written specifications, adjust the imagery or explanation before sharing the page.',
        ],
        links: [
          { label: 'Upload product images in Make E Shop', href: '/guides/add-products' },
          {
            label: 'Complete the rest of your product page',
            href: '/blog/product-page-seo-checklist',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need a professional camera for product photos?',
        a: 'You can begin with a phone if the photos clearly show the real product. Lighting, stable framing, accurate detail and a complete shot list matter more than buying equipment before you have tested your setup.',
      },
      {
        q: 'How many images should I use on a product page?',
        a: 'Use enough images to answer the buying questions for that item. A full view, important details, scale and included contents are useful starting points. Extra images should add information rather than repeat the same angle.',
      },
    ],
    related: [
      'sell-clothes-online-india',
      'product-page-seo-checklist',
      'ecommerce-sxo-checklist-store-experience',
    ],
    cta: { label: 'Build your first product listing', href: '/guides/add-products' },
  },
  {
    slug: 'inventory-management-small-online-store',
    title: 'Inventory Management for a Small Online Store: A Practical Guide',
    description:
      'Organize SKUs, count sellable stock and plan replenishment for a small online store. Includes stock examples, a reorder calculation and review routines.',
    category: 'Store operations',
    photo: 'packing-orders',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Inventory management means knowing what you can sell, where it is and when to replenish it. For a small online store, begin with clear SKUs and a reliable physical count. Then define how orders, cancellations, returns and sales outside the website change the quantity you can promise to customers.',
    takeaways: [
      'Count sellable variants rather than treating every version of a product as interchangeable.',
      'Investigate discrepancies instead of repeatedly overwriting the quantity without a record.',
      'Use replenishment calculations as planning examples and adjust them to your actual demand and supplier reliability.',
    ],
    sections: [
      {
        id: 'organize-skus',
        title: 'Give each sellable item a clear identity',
        paragraphs: [
          'A SKU is the identifier you use to distinguish stock items. It should let the person counting or packing connect a physical item to the correct product variant. A shirt in blue and size M needs a different identity from the same shirt in size L. Use a consistent naming system, and avoid reusing an old SKU for a different product.',
          'Label shelves or storage boxes so the same SKU appears in your catalog and packing workflow. If you sell products in bundles, document how components are allocated. Two gift boxes cannot both promise the same final mug. Do not assume your software automatically coordinates bundles or outside sales unless that behavior has been configured and tested.',
        ],
        links: [{ label: 'Create products and variant SKUs', href: '/guides/add-products' }],
      },
      {
        id: 'count-sellable-stock',
        title: 'Separate physical stock from what you can promise',
        paragraphs: [
          'A shelf count is not always the quantity available for a new order. Some units may be damaged, awaiting inspection or already committed. Define these categories for your business before entering starting quantities. Keep reserved or unsellable pieces clearly separated so a hurried packing decision does not undo an accurate count.',
          'For example, a count of 20 mugs might include two chipped pieces and three pieces already set aside for confirmed orders. That leaves 15 uncommitted, sellable mugs in this simplified example. This is an operating worksheet, not a statement of how every software stock field is calculated. Check whether a displayed platform quantity already deducts commitments before making an adjustment, or you may subtract the same items twice.',
        ],
        table: {
          caption: 'Illustrative physical-count reconciliation',
          columns: ['Category', 'Units', 'Action'],
          rows: [
            ['Physical count', '20', 'Check all pieces of this SKU'],
            ['Damaged', '2', 'Remove from sellable storage'],
            ['Committed to orders', '3', 'Keep linked to their orders'],
            ['Uncommitted and sellable', '15', 'Reconcile against the platform\'s stock definition'],
          ],
        },
      },
      {
        id: 'record-movements',
        title: 'Define who records each stock movement',
        paragraphs: [
          'Decide who updates quantities when new stock arrives, an item is damaged or a sale happens outside the website. In Make E Shop, enter starting stock when creating variants and use the Inventory page for later changes. Keep your physical count and adjustment reason together in an operating log so another team member can understand what changed.',
          'Test how your actual order and payment workflow affects stock before relying on assumptions. Review a successful order, a cancellation and a return through the supported process. Returned stock should be inspected before it is offered again. If you also sell through a physical shop or social messages, use a consistent reconciliation routine unless you have verified synchronization for those channels.',
        ],
        checklist: [
          'Assign an owner for receiving and counting each delivery.',
          'Match packing decisions to the SKU on the order.',
          'Record the reason for manual quantity changes.',
          'Keep returns awaiting inspection outside sellable bins.',
        ],
      },
      {
        id: 'plan-replenishment',
        title: 'Use a simple replenishment worksheet',
        paragraphs: [
          'A starting calculation is expected demand during supplier lead time plus a buffer. Suppose a stable item sells about two units per day and replenishment usually takes seven days. Expected lead-time demand is 14 units. With an illustrative six-unit buffer, the planning trigger would be 20 units. This is a worked example, not a recommended buffer for every store.',
          'Before placing an order, consider stock already on the way, committed demand, supplier minimum quantities and the cash tied up in inventory. A festival promotion, a delayed shipment or a newly launched product can make a historical daily average misleading. Review the assumptions whenever demand or lead time changes rather than treating the formula as an automatic purchasing instruction.',
        ],
      },
      {
        id: 'review-routine',
        title: 'Build a small, repeatable stock review',
        paragraphs: [
          'Count a manageable group of products regularly, with extra attention to fast-moving items and products that have shown discrepancies. Choose a quiet period or document movements that happen during the count. Compare the physical result with the platform quantity and investigate receiving errors, wrong-variant packing or unrecorded damage before correcting it.',
          'Review unavailable products, aging stock and repeated customer cancellations together. They answer different questions: a stockout may indicate delayed replenishment, while slow-moving stock may need better information or a smaller future order. Keep the process simple enough that the team actually follows it. Accurate stock for a small catalog is more useful than a complex spreadsheet nobody maintains.',
        ],
        links: [
          { label: 'Plan a reliable store launch', href: '/blog/start-online-store-india' },
          { label: 'Review Make E Shop inventory features', href: '/features/inventory' },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can a spreadsheet help manage stock for a small store?',
        a: 'A spreadsheet can help with counts and replenishment planning if someone maintains it consistently. Keep the storefront quantity accurate too, and do not assume a spreadsheet automatically synchronizes with the shop.',
      },
      {
        q: 'Should returned products immediately go back into available stock?',
        a: 'Inspect the item and confirm it is complete and sellable first. Record the outcome, then follow the appropriate stock adjustment process so damaged or incomplete returns are not promised to another customer.',
      },
    ],
    related: ['sell-clothes-online-india', 'cod-orders-rto-checklist', 'online-store-cost-india'],
    cta: { label: 'Explore inventory management in Make E Shop', href: '/features/inventory' },
  },
];
