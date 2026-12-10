import type { MarketingArticle } from './blog-data';

// Editorial release date; do not replace with a request-time timestamp.
const RELEASE_DATE = '2026-12-09T09:00:00+05:30';

export const MORE_NICHE_ARTICLES: MarketingArticle[] = [
  {
    slug: 'sell-sarees-online-india',
    title: 'How to Sell Sarees Online in India: Listings, Photos and Trust',
    description:
      'Sell sarees and ethnic wear online in India: fabric and weave claims, blouse options, drape photos, festive planning, COD limits and an honest returns policy.',
    category: 'Industry guides',
    photo: 'boutique-interior',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'To sell sarees online in India, list each saree with exact fabric, weave, length, blouse details and care instructions, photograph the full drape, pallu, border and fabric close-up in daylight, and only make origin or purity claims you can document. Run the store with clear blouse options as variants, a written return policy for unworn sarees, and stock planned around the wedding and festive calendar.',
    takeaways: [
      'Write fabric, weave, length and blouse details as facts, not adjectives. "Pure silk" and handloom claims need proof.',
      'Photograph five views of every saree: full drape, pallu, border, body, and a fabric close-up in daylight.',
      'Use variants for real choices such as blouse stitching, not for different sarees that each deserve their own page.',
      'Plan stock and dispatch around wedding and festive seasons, and limit cash on delivery for high-value pieces.',
    ],
    sections: [
      {
        id: 'what-makes-sarees-different',
        title: 'What makes selling sarees online different from other clothing?',
        paragraphs: [
          'A saree is a single length of fabric whose value sits in details a phone screen struggles to show: the weave, the weight of the silk, the zari, the way the border meets the pallu and the colour in natural light. Shoppers cannot touch the fabric, so the product page has to do the work a shop assistant does when they unfold a saree on the counter. Most returns in this category come from a mismatch between what the shopper imagined and what arrived, especially in colour and fabric feel.',
          'Sarees also carry more trust risk than everyday clothing. Many are bought for weddings, festivals and gifting, the price per piece is often higher, and buyers have heard of "silk" sarees that turned out to be blends. A new online saree store earns trust by being precise and modest in its claims, showing the product honestly and making its policies easy to find before checkout.',
          'Finally, demand is seasonal. Wedding seasons, Diwali, Durga Puja, Onam, Pongal and regional festivals shift what sells and when. A store that plans its catalog and dispatch capacity around these dates will do better than one that adds stock reactively.',
        ],
      },
      {
        id: 'product-page-facts',
        title: 'What should every saree product page include?',
        paragraphs: [
          'Write the facts first and the mood second. A shopper comparing two Kanjeevaram-style sarees wants to know fabric, weave type, length, whether a blouse piece is included, the zari type and how to care for it. Put these in the same order on every page so returning shoppers can scan quickly. In Make E Shop the product "Description" is plain text, so use short labelled lines such as "Fabric:", "Length:" and "Blouse:" rather than relying on formatting.',
          'Be careful with regulated or certified claims. Terms such as "pure silk", "handloom", "Silk Mark" or a GI-tagged name like Banarasi or Kanchipuram suggest a specific origin or certification. Use them only when your supplier can document the claim, and keep the paperwork. If a saree is a silk blend or power-loom woven, say so plainly; honest labelling reduces returns and complaints more than it reduces sales.',
          'Measurements matter even for a free-size garment. State the saree length and the blouse piece length separately, because shoppers often confirm both before buying. Measure your own stock rather than copying a typical figure, since lengths vary by weaver and style.',
        ],
        table: {
          caption: 'Saree product page fields and why shoppers need them',
          columns: ['Field', 'Example', 'Why it matters'],
          rows: [
            ['Fabric', 'Silk-cotton blend', 'Sets expectations on feel, weight and price'],
            [
              'Weave or work',
              'Handloom, woven zari border',
              'Explains price and care; must be accurate',
            ],
            [
              'Length',
              'Saree and blouse piece listed separately',
              'Shoppers check draping styles and tailoring',
            ],
            [
              'Blouse',
              'Unstitched piece included, or stitched option',
              'Prevents the most common pre-sale question',
            ],
            [
              'Care',
              'Dry clean only; store folded in cotton',
              'Reduces damage complaints after delivery',
            ],
            ['Colour note', 'Shot in daylight; screens vary', 'Reduces colour-mismatch returns'],
          ],
        },
      },
      {
        id: 'variants-and-catalog',
        title: 'How should you structure sarees, blouses and variants?',
        paragraphs: [
          'Most sarees are one-of-a-kind or small-batch pieces, so each design usually deserves its own product with its own photos. Do not group ten different sarees under one product as "colour" variants if each has a different border, pallu or weave; shoppers need to see each piece. Use variants for genuine choices on the same saree, such as an unstitched blouse piece versus a stitched blouse in a set of sizes.',
          'Make E Shop products can have up to three options, and each variant gets its own price, SKU, weight and stock. A practical setup for a saree with a stitching service is one option called Blouse with values such as "Unstitched" and "Stitched", and a second option for blouse size if you offer stitched blouses. Keep the stitched variants’ stock tied to your actual tailoring capacity, not just fabric availability.',
          'Group sarees into collections that match how people shop: by fabric (silk, cotton, georgette), by occasion (wedding, festive, office wear) and by price band. Automated collections that include products by tag save time once your catalog grows, because a new saree tagged "wedding" appears in the right collection without manual work.',
        ],
        checklist: [
          'One product per unique saree design, with its own photos.',
          'Variants only for real choices on the same piece, such as blouse stitching and size.',
          'A SKU on every variant that matches the label on the physical stock.',
          'Weight entered per variant so shipping rates based on weight are correct.',
          'Collections by fabric, occasion and price band, using tags where possible.',
        ],
        links: [
          { label: 'Add products and collections', href: '/guides/add-products' },
          { label: 'Products and inventory features', href: '/features/inventory' },
        ],
      },
      {
        id: 'saree-photography',
        title: 'How do you photograph sarees so they sell and are not returned?',
        paragraphs: [
          'Shoot every saree in the same set of views so your catalog looks consistent: a full drape on a model or mannequin, the pallu spread flat, the border, the body fabric, and a close-up that shows weave and zari texture. A short folded shot also helps, because it is how the saree will arrive. Daylight near a window, without direct sun, gives the most honest colour; mixed indoor bulbs shift reds and golds noticeably.',
          'Colour accuracy is the biggest returns lever in this category. Compare each final photo against the physical saree on a phone screen before publishing. If a shade is hard to capture, say so in the description, for example "deep maroon that photographs slightly brighter". Avoid heavy filters; a beautiful but inaccurate photo trades a sale today for a return and a poor review next week.',
          'Make E Shop accepts JPEG, PNG, WebP, GIF or AVIF images up to 20 MB each, and every image has an "Alt text" field. Use alt text to describe the view plainly, such as "Pallu of a green silk-cotton saree with gold zari border". It helps shoppers using screen readers and gives search engines a clear description of the image.',
        ],
        links: [
          { label: 'Product photography with a phone', href: '/blog/product-photography-phone' },
        ],
      },
      {
        id: 'pricing-cod-and-payments',
        title: 'How should a saree store handle pricing, UPI and cash on delivery?',
        paragraphs: [
          'Price on the full delivered cost: fabric or purchase price, blouse stitching if offered, fall and pico work, packaging that protects zari, shipping, the payment gateway’s charges and a realistic allowance for returns. Sarees that need dry cleaning or reprocessing after a return cost more than the shipping alone, so build that into your margin rather than discovering it later.',
          'Indian shoppers expect UPI and often ask for cash on delivery. Make E Shop connects to your own gateway, such as Razorpay, PayU, Cashfree, PhonePe or Paytm, so UPI and cards settle into your account, and cash on delivery can run alongside. For high-value silk sarees, use the cash on delivery "Largest order" limit so expensive orders are paid online, and consider ticking "Shoppers confirm by email (cancels fake orders after 12 hours)" to reduce orders placed casually.',
          'Discount codes and gift cards suit this category well, especially around festivals and weddings when people buy for family members. Decide your festive offers early, and test each code on the live checkout before announcing it.',
        ],
        links: [
          { label: 'Set up payments', href: '/guides/set-up-payments' },
          { label: 'Payments features', href: '/features/payments' },
        ],
      },
      {
        id: 'returns-and-exchanges',
        title: 'What return policy works for sarees?',
        paragraphs: [
          'A clear, fair policy protects both you and the shopper. Most saree sellers accept returns only for unused sarees with tags and packaging intact, exclude sarees where fall, pico or blouse stitching has been done to order, and ask for an unboxing video or photos for damage claims. Whatever you decide, publish it on a policy page, link it from product pages and keep the wording consistent with what you actually do.',
          'In Make E Shop, customers can request a return from their account within 30 days of the order. You approve the request, receive the item, and refund fully or partly with optional restock. Restock only after inspecting the saree; a piece that needs cleaning or repair should not go straight back into sellable inventory.',
          'Inspect returned sarees in good light for perfume, makeup marks, pulled threads and zari damage before refunding. Record the reason for every return. If the same saree keeps coming back for "colour different from photo", the fix is new photos, not a stricter policy.',
        ],
        links: [{ label: 'Fulfil orders and handle refunds', href: '/guides/fulfil-and-refund' }],
      },
      {
        id: 'festive-planning',
        title: 'How do you prepare a saree store for weddings and festivals?',
        paragraphs: [
          'Work backwards from the dates your shoppers care about. A buyer who needs a saree for a wedding in three weeks also needs time for blouse stitching and delivery. Publish realistic dispatch times and a last order date for each festival, and keep them visible on product pages during peak weeks.',
          'Stock the sarees you can reorder or that represent your strongest designs, and avoid buying deep into untested styles just before a festival. Use the inventory list’s low-stock filter to see which pieces are running out, and pause or mark sold-out designs promptly so shoppers do not order what you cannot send.',
          'Ethnic wear sells heavily through Instagram and WhatsApp. Use those channels for discovery and conversations, and send shoppers to your store for checkout, so orders, payments and GST invoices stay in one place instead of being tracked across chats.',
        ],
        checklist: [
          'Publish dispatch times and last order dates for each festival.',
          'Prepare packaging that protects zari and folds before the peak arrives.',
          'Test discount codes and gift cards on the live checkout.',
          'Review low-stock sarees weekly during the season.',
          'Keep tailoring capacity in mind before accepting stitched-blouse orders.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need GST registration to sell sarees online?',
        a: 'Rules on GST registration for online sellers depend on your turnover, the type of goods and how you sell, and they change from time to time. Many sellers who supply goods through ecommerce need registration. Check the current position with a GST practitioner or on the official GST portal before you start, and keep invoices for every sale.',
      },
      {
        q: 'Can I call my sarees "pure silk" or "handloom"?',
        a: 'Only if you can document it. Purity, handloom origin, Silk Mark and GI-tagged names such as Banarasi or Kanchipuram suggest specific facts about the product. If your supplier cannot provide proof, describe the saree by its actual fabric and weave instead.',
      },
      {
        q: 'Should each saree be a separate product or a variant?',
        a: 'Each unique saree design should usually be its own product with its own photos. Use variants for real choices on the same saree, such as an unstitched blouse piece versus a stitched blouse in different sizes.',
      },
      {
        q: 'Should I offer cash on delivery on expensive sarees?',
        a: 'Many saree stores offer cash on delivery for lower-priced pieces and ask for online payment above a limit. In Make E Shop you can set the largest order amount allowed for cash on delivery and optionally require shoppers to confirm cash orders by email.',
      },
      {
        q: 'How do I reduce colour-related returns?',
        a: 'Shoot in indirect daylight, compare the photo to the real saree on a phone screen, avoid filters, and add a short colour note in the description when a shade is hard to capture.',
      },
    ],
    related: [
      'sell-clothes-online-india',
      'product-photography-phone',
      'festive-season-ecommerce-india',
      'instagram-selling-guide-online-store',
    ],
    cta: { label: 'Browse store templates', href: '/templates' },
  },

  {
    slug: 'sell-groceries-online-kirana',
    title: 'Take Your Kirana Store Online: Local Delivery, COD and Stock',
    description:
      'A practical guide to taking a kirana or grocery store online in India: pack-size catalog, local delivery area, COD rules, stock accuracy and daily order flow.',
    category: 'Industry guides',
    photo: 'checkout-counter',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'A kirana store goes online successfully when it starts with the items regular customers reorder, lists them by pack size with accurate prices, delivers only within an area it can serve the same day or next day, and keeps online stock in step with the shelf. Cash on delivery and UPI both matter, so set clear COD limits and a simple daily routine for packing, delivery and payment checks.',
    takeaways: [
      'Start with 100 to 300 fast-moving items your regular customers already buy, not your whole shelf.',
      'List each pack size as a variant with its own price, SKU and stock.',
      'Define a delivery area and minimum order you can actually serve, and state it clearly on the store.',
      'Update stock daily; an online order for an item that is not on the shelf costs you a customer.',
      'Use COD limits and confirmation to reduce fake or abandoned cash orders.',
    ],
    sections: [
      {
        id: 'why-go-online',
        title: 'Why should a kirana store go online?',
        paragraphs: [
          'Your existing customers already know you and trust your prices. An online store lets them order from home, at any hour, without calling or sending a list on WhatsApp that you then have to read, price and confirm by hand. It also gives new families in the neighbourhood a way to find you and see what you stock.',
          'The goal is not to compete with national quick-commerce apps on speed or range. A kirana store competes on relationships, reliable local delivery, credit-like familiarity and the specific brands its area prefers. An online store should make those strengths easier to use, not copy a model that needs warehouses and riders on every street.',
          'Going online also gives you records. Every online order has the customer’s details, items and payment status in one place, which makes reorders, stock planning and GST invoicing easier than a notebook and a phone gallery of order screenshots.',
        ],
      },
      {
        id: 'catalog-pack-sizes',
        title: 'Which products should you list first, and how?',
        paragraphs: [
          'Start with the items that move fastest: staples such as atta, rice, dal, oil, sugar and salt, everyday packaged foods, cleaning supplies and personal care. A focused list of a few hundred items your customers reorder is more useful than thousands of listings you cannot keep accurate. Add categories gradually once the daily routine works.',
          'List the same product in different pack sizes as variants rather than separate products. In Make E Shop a product can have up to three options, and each variant has its own price, SKU, weight in grams and stock. For example, a product "Toor Dal" with an option called Pack size and values "500 g, 1 kg, 5 kg" gives shoppers one page and gives you separate stock counts.',
          'Packaged goods carry an MRP and manufacturer details on the pack, and loose items are sold by weight. Keep your online price at or below MRP, and for loose items describe exactly what the customer gets, such as "packed in 1 kg sealed pouches". If you sell food you prepare or repack yourself, check FSSAI requirements before listing.',
        ],
        table: {
          caption: 'Example kirana catalog structure',
          columns: ['Collection', 'Example product', 'Option', 'Variant values'],
          rows: [
            ['Staples', 'Toor Dal', 'Pack size', '500 g, 1 kg, 5 kg'],
            ['Oils and ghee', 'Groundnut Oil', 'Pack size', '1 L, 5 L'],
            ['Snacks', 'Namkeen Mixture', 'Pack size', '200 g, 400 g'],
            ['Household', 'Dishwash Liquid', 'Pack size', '500 ml, 1 L refill'],
            ['Personal care', 'Bath Soap', 'Pack', 'Single, Pack of 4'],
          ],
        },
        links: [
          { label: 'Add products and collections', href: '/guides/add-products' },
          { label: 'Selling food online and FSSAI', href: '/blog/sell-food-online-india-fssai' },
        ],
      },
      {
        id: 'local-delivery',
        title: 'How do you set up local delivery for a grocery store?',
        paragraphs: [
          'Decide your delivery area before you announce the store. Most kirana stores serve a radius they can cover with their own delivery person or a local partner in a few hours. Write the area down as a list of localities or PIN codes and put it on the home page, a delivery policy page and in product descriptions if needed. A customer outside the area should know before they place an order, not after.',
          'In Make E Shop, shipping is set up as zones and rates. Zones are defined by country, so the neighbourhood boundary is something you state on the store and check on each order address before packing. Within the zone, add rates with conditions: for example a delivery charge for small orders and a free delivery rate that applies above a minimum order value. Shipping rates can also use weight, which helps when heavy staples make small-basket delivery expensive.',
          'Set a delivery promise you can keep on your busiest day, such as same-day delivery for orders placed before a certain time and next-day delivery after it. Publish the cut-off clearly. Mark each order fulfilled when it leaves the shop so the customer’s order status page shows progress.',
        ],
        checklist: [
          'List your delivery localities or PIN codes on the home page and a policy page.',
          'Create a shipping zone and add rates with minimum order value conditions.',
          'Decide and publish a daily order cut-off time.',
          'Check every order address against your area before packing.',
          'Mark orders fulfilled when they leave the shop.',
        ],
        links: [{ label: 'Set up shipping and taxes', href: '/guides/shipping-and-taxes' }],
      },
      {
        id: 'cod-and-upi',
        title: 'How should a kirana store handle COD and UPI payments?',
        paragraphs: [
          'Local customers will ask for cash on delivery, and many will want to pay by UPI at the door or online. Connect your own payment gateway, such as Razorpay, PhonePe, Paytm, Cashfree or PayU, so online UPI and card payments settle directly into your account. Cash on delivery runs alongside, and you mark the cash received on each order.',
          'Cash orders carry a risk of fake or abandoned orders, which cost a grocery store packed goods and delivery time. Make E Shop limits each phone number to at most 3 cash orders waiting for delivery. You can also set a "Largest order" amount for cash on delivery and tick "Shoppers confirm by email (cancels fake orders after 12 hours)" so unconfirmed cash orders are cancelled and their stock is released.',
          'Reconcile payments every day. Match the cash collected by the delivery person against the cash orders delivered, and match gateway settlements against paid online orders. Small daily checks prevent month-end confusion.',
        ],
        links: [
          { label: 'Set up payments', href: '/guides/set-up-payments' },
          { label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' },
        ],
      },
      {
        id: 'stock-accuracy',
        title: 'How do you keep online stock in step with the shelf?',
        paragraphs: [
          'The quickest way to lose an online grocery customer is to accept an order and then call to say half the items are out of stock. Online stock must match the shelf closely, which means one person updates counts at a fixed time every day, after receiving deliveries from distributors and before the morning order rush.',
          'Make E Shop reserves stock when an order is placed and does not let stock go negative unless you allow backorders for that product. Use the inventory list’s low-stock filter each morning to see what needs reordering. Purchase orders and suppliers are built in, so you can record what you ordered from each distributor and receive it into stock when it arrives.',
          'For items whose supply is unpredictable, keep a small buffer: list a lower stock count online than you physically have. It is better to show an item as sold out a little early than to disappoint a customer at the door.',
        ],
        links: [
          {
            label: 'Inventory management for a small store',
            href: '/blog/inventory-management-small-online-store',
          },
        ],
      },
      {
        id: 'daily-routine',
        title: 'What does a daily online order routine look like?',
        paragraphs: [
          'A repeatable routine keeps an online kirana manageable alongside the counter. The table below is a simple starting point; adjust times to your area and staff.',
          'If customers still prefer to phone or WhatsApp their list, you can create a draft order for them in the admin with catalog items, then email an invoice to pay online or mark it paid when cash arrives. That keeps every order, including phone orders, in the same system.',
        ],
        table: {
          caption: 'Sample daily routine for an online kirana store',
          columns: ['Time', 'Task', 'Why'],
          rows: [
            [
              'Opening',
              'Update stock after distributor deliveries',
              'Online shoppers see what is actually available',
            ],
            [
              'Morning',
              'Review new orders and check addresses',
              'Catch orders outside your delivery area early',
            ],
            ['Late morning', 'Pick, pack and print packing slips', 'Fewer missing items per order'],
            [
              'Afternoon',
              'Dispatch and mark orders fulfilled',
              'Customers see progress on their status page',
            ],
            ['Evening', 'Reconcile cash and UPI collections', 'Errors are found the same day'],
          ],
        },
      },
      {
        id: 'promotion',
        title: 'How do you get your existing customers to order online?',
        paragraphs: [
          'Tell the people who already shop with you. A printed card with the store address at the billing counter, a message to customers who already order on WhatsApp, and a notice on the shop board usually bring the first online orders. A small first-order discount code can encourage a trial, but keep it modest and time-limited.',
          'Repeat orders matter more than the first one. Deliver on time, pack carefully and include the exact items ordered. A customer who receives the right brand of atta on time every week becomes a regular online customer far faster than one attracted by a large discount.',
        ],
        links: [
          {
            label: 'WhatsApp Business for ecommerce',
            href: '/blog/whatsapp-business-ecommerce-india',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I limit delivery to my neighbourhood only?',
        a: 'Yes. In Make E Shop, go to Settings → Shipping → Delivery & PIN codes and list the PIN codes you deliver to. Shoppers can check their PIN code on each product page, and checkout refuses addresses outside your list. Also publish your delivery area on the home page and use shipping rates with minimum order conditions.',
      },
      {
        q: 'How do I list the same product in different weights?',
        a: 'Create one product and add an option such as Pack size with values like 500 g, 1 kg and 5 kg. Each variant gets its own price, SKU, weight and stock.',
      },
      {
        q: 'Can I take phone or WhatsApp orders in the same system?',
        a: 'Yes. Create a draft order in the admin with catalog or custom items, then email the customer an invoice to pay online or mark it paid when you collect payment.',
      },
      {
        q: 'How do I stop fake cash on delivery orders?',
        a: 'Each phone number can have at most 3 cash orders waiting for delivery. You can also set a maximum order amount for cash on delivery and require shoppers to confirm cash orders by email; unconfirmed orders are cancelled after 12 hours.',
      },
      {
        q: 'Do I need FSSAI registration to sell groceries online?',
        a: 'Food businesses in India generally need FSSAI registration or a licence depending on their size and activity. Check the current requirements on the official FSSAI website or with an adviser before selling food online.',
      },
    ],
    related: [
      'sell-food-online-india-fssai',
      'cod-orders-rto-checklist',
      'inventory-management-small-online-store',
      'whatsapp-business-ecommerce-india',
    ],
    cta: { label: 'See plans and pricing', href: '/pricing' },
  },

  {
    slug: 'sell-shoes-footwear-online-india',
    title: 'How to Sell Shoes and Footwear Online in India',
    description:
      'Sell shoes online in India with fewer returns: size variants, a foot-length size chart, photos that show fit and sole, exchange rules and stock by size.',
    category: 'Industry guides',
    photo: 'product-photography',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Selling footwear online in India works when every shoe has accurate size variants with stock per size, a size chart based on foot length in centimetres, and photos that show the sole, heel, toe shape and fit. Most footwear returns are about size, so a clear size guide, a simple exchange process and careful inspection of returned pairs protect your margin.',
    takeaways: [
      'Create Size and Colour as options so every combination has its own SKU and stock.',
      'Publish a size chart by foot length in centimetres and say which sizing system you use.',
      'Show the sole, heel, toe shape, inside lining and a worn view in every listing.',
      'Write a return policy that requires unworn pairs in the original box, and inspect before restocking.',
    ],
    sections: [
      {
        id: 'why-footwear-is-hard',
        title: 'Why is footwear harder to sell online than other products?',
        paragraphs: [
          'Shoes have to fit. A shopper who would happily keep a slightly loose kurta will return a shoe that pinches, and sizes are not consistent across brands, lasts and styles. That makes size the single largest driver of footwear returns, followed by comfort and colour differences.',
          'Footwear also multiplies inventory. One design in five colours and eight sizes is forty sellable units, each with its own stock. Without disciplined variant setup, a store quickly shows sizes it does not have or hides ones it does.',
          'Shipping costs are higher than for flat garments because a shoe box is bulky, and returns cost the same again. Every avoidable return comes straight out of margin, so the product page has to answer fit questions before the order is placed.',
        ],
      },
      {
        id: 'size-variants',
        title: 'How should you set up size and colour variants?',
        paragraphs: [
          'In Make E Shop a product can have up to three options, and the "Variants" table lists every combination with its own price, SKU, weight and starting stock. For footwear, use Size and Colour as the two main options. A third option can cover width or material if you genuinely offer that choice on the same design.',
          'Name size values consistently and include the system, such as "UK 7" or "IND 7", rather than a bare number. If you sell imported styles in EU sizes, use EU values on those products and convert in the size chart. Shoppers ordering the wrong size because a bare "7" was ambiguous is a preventable return.',
          'Give every variant a SKU that matches the label on the box, for example "SNK-RUN-BLK-UK7". When a return arrives or stock is counted, staff can match boxes to variants without guessing. Enter the packed weight per variant so weight-based shipping rates stay accurate.',
        ],
        table: {
          caption: 'Example variant setup for one shoe design',
          columns: ['Option', 'Values', 'Tip'],
          rows: [
            [
              'Size',
              'UK 6, UK 7, UK 8, UK 9, UK 10',
              'Always include the sizing system in the value',
            ],
            ['Colour', 'Black, White, Navy', 'Photograph each colour separately'],
            ['Width (optional)', 'Regular, Wide', 'Only if you stock both for this design'],
          ],
        },
        links: [
          { label: 'Add products and collections', href: '/guides/add-products' },
          { label: 'Products and inventory features', href: '/features/inventory' },
        ],
      },
      {
        id: 'size-chart',
        title: 'What should a footwear size chart include?',
        paragraphs: [
          'The most reliable size chart is based on foot length in centimetres, because it is something every shopper can measure at home with paper and a ruler. Explain how to measure: stand on paper, mark the heel and longest toe, measure the distance, and use the larger foot.',
          'Measure your own products rather than copying a generic chart. The same nominal size can fit differently across your designs, and a note such as "runs half a size small; choose one size up if between sizes" on a specific product is more useful than a perfect generic table.',
          'Put the size chart on a page and link it from every footwear product description, and repeat the key fit note in the description itself. Shoppers on a phone will not hunt for a chart on another page.',
        ],
        checklist: [
          'Foot length in centimetres for each size you sell.',
          'The sizing system used: UK, India or EU.',
          'Step-by-step instructions to measure at home.',
          'Product-specific fit notes, such as narrow toe box or runs small.',
          'What to do between sizes.',
        ],
      },
      {
        id: 'footwear-photography',
        title: 'Which photos does a shoe listing need?',
        paragraphs: [
          'Shoot the same set of angles for every design: side profile, front, back heel, top-down view showing toe shape, the sole, the inside lining and a close-up of material and stitching. Add a worn photo, on a person, so shoppers see the shape on a foot and the height of the shoe relative to the ankle.',
          'The sole photo is often skipped and often decides the purchase. It shows grip pattern, thickness and whether the sole is stitched or glued. For heels, show the heel height with a ruler or state it in centimetres in the description.',
          'Photograph each colour separately rather than recolouring images digitally. Use plain backgrounds and consistent lighting so the catalog looks like one brand. Add alt text to each image describing the view, such as "Sole of black running shoe showing grip pattern".',
        ],
        links: [
          { label: 'Product photography with a phone', href: '/blog/product-photography-phone' },
        ],
      },
      {
        id: 'returns-exchanges',
        title: 'How should you handle footwear returns and exchanges?',
        paragraphs: [
          'Write a policy that matches how shoes are tried: returns accepted for unworn pairs, tried indoors only, with tags attached and in the original undamaged box. State the time window, who pays return shipping and how exchanges work. Publish it on a policy page and link it from product pages and checkout.',
          'In Make E Shop, customers can request a return from their account within 30 days of the order; you approve, receive and refund fully or partly, with optional restock. For a size exchange, a common approach is to process the return and refund, then let the customer reorder the right size, or create a draft order for the replacement so the new size is reserved from stock.',
          'Inspect every returned pair before restocking. Check soles for wear, the box for damage and the insole for marks. A pair that has been worn outdoors should not go back into sellable stock. Record the return reason so you can spot designs with a consistent sizing problem.',
        ],
        links: [
          { label: 'Fulfil orders and handle refunds', href: '/guides/fulfil-and-refund' },
          {
            label: 'Returns and refunds policy guide',
            href: '/blog/returns-refunds-policy-ecommerce',
          },
        ],
      },
      {
        id: 'stock-shipping-payments',
        title: 'How do stock, shipping and payments work for a shoe store?',
        paragraphs: [
          'Popular sizes sell out first, so review stock by variant, not by design. The inventory list’s low-stock filter shows which size-colour combinations need reordering. If you sell from a shop as well as online, track stock per location and set the location priority, since online orders take stock from locations in that order.',
          'Pack shoes in their box inside an outer carton or a sturdy mailer, so the brand box arrives undamaged; many buyers treat a crushed box as a reason to return. Use weight-based shipping rates if you sell both light sandals and heavy boots.',
          'Connect your own gateway for UPI and cards, and decide whether cash on delivery is worth it for higher-priced pairs. Cash on delivery can be limited by maximum order amount, which helps keep expensive orders on prepaid payment.',
        ],
        links: [{ label: 'Set up payments', href: '/guides/set-up-payments' }],
      },
    ],
    faqs: [
      {
        q: 'Should I use UK or Indian shoe sizes on my store?',
        a: 'Use the system printed on your products and say which one it is in every size value, such as "UK 7". Add a size chart by foot length in centimetres so shoppers can choose correctly whatever system they know.',
      },
      {
        q: 'How many variants can one shoe have in Make E Shop?',
        a: 'A product can have up to three options, such as Size, Colour and Width. The variants table lists every combination, each with its own price, SKU, weight and stock.',
      },
      {
        q: 'How do I reduce size-related returns?',
        a: 'Publish a foot-length size chart, add product-specific fit notes such as "runs small", show worn photos, and answer sizing questions before purchase on WhatsApp or by email.',
      },
      {
        q: 'Can customers exchange shoes for a different size?',
        a: 'Customers can request a return from their account within 30 days. A simple exchange process is to approve the return and refund it, then have the customer order the new size, or create a draft order for the replacement pair.',
      },
    ],
    related: [
      'returns-refunds-policy-ecommerce',
      'product-photography-phone',
      'inventory-management-small-online-store',
      'sell-clothes-online-india',
    ],
    cta: { label: 'Start building your store', href: '/templates' },
  },

  {
    slug: 'sell-toys-kids-products-online-india',
    title: 'How to Sell Toys and Kids Products Online in India',
    description:
      'Sell toys and kids products online in India responsibly: BIS certification, age labels, safety warnings, honest listings, packaging and festive planning.',
    category: 'Industry guides',
    photo: 'phone-shopping',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'Before selling toys online in India, confirm that each toy meets the applicable Bureau of Indian Standards (BIS) requirements, since toys for children have been covered by a quality control order requiring BIS certification. Then list every product with a clear age grade, safety warnings, materials and dimensions, photograph it honestly, and keep supplier documents for each item you sell.',
    takeaways: [
      'Check the current BIS requirements for toys on bis.gov.in and ask suppliers for proof of certification before listing.',
      'Show a clear age grade and any choking or small-parts warning on every product page.',
      'Describe materials, dimensions, batteries and what is in the box accurately.',
      'Keep supplier invoices and certification documents for every product.',
    ],
    sections: [
      {
        id: 'why-toys-need-care',
        title: 'Why do toys need more care than other products?',
        paragraphs: [
          'Toys are used by children, which raises the stakes for every claim you make. A wrong age grade, a missing small-parts warning or an uncertified product can cause real harm and serious legal trouble for the seller. Parents also read toy listings closely and share bad experiences widely.',
          'The good news is that careful sellers have an advantage. A store that clearly states the age grade, materials, safety information and certification status of each toy is easier for parents to trust than a marketplace listing with a stock photo and a one-line description.',
          'This guide covers practical steps for a small toy or kids products store. It is general information, not legal advice. Regulations change, so confirm the current rules for your specific products with official sources or a qualified adviser.',
        ],
      },
      {
        id: 'bis-certification',
        title: 'Do toys sold in India need BIS certification?',
        paragraphs: [
          'Toys for children in India are covered by a quality control order issued by the government, which brought toys under compulsory BIS certification. In practice this means many toys must conform to the relevant Indian Standards and carry the BIS Standard Mark under a licence before they are sold, whether they are made in India or imported. Electric toys are covered by their own standard.',
          'The exact scope, the standards that apply and any exemptions are set by the official order and can be amended. Do not rely on a blog summary, including this one. Check the current quality control orders on the Bureau of Indian Standards website, and ask every supplier for the BIS licence details or certificate for the products you buy from them.',
          'Practical rule: if a supplier cannot show that a toy is certified where certification is required, do not list it. Keep copies of licences, test reports and invoices for every product, organised by SKU, so you can answer a parent or an authority quickly.',
        ],
        checklist: [
          'Check the current BIS quality control orders that apply to toys on bis.gov.in.',
          'Ask each supplier for BIS licence or certificate details for each product.',
          'Confirm the BIS Standard Mark appears on the product or packaging where required.',
          'Store certificates, test reports and invoices against each SKU.',
          'Re-check requirements before adding a new product type, such as electric or ride-on toys.',
        ],
        links: [
          { label: 'Bureau of Indian Standards (official site)', href: 'https://www.bis.gov.in/' },
        ],
      },
      {
        id: 'age-labels-warnings',
        title: 'How should you show age grades and safety warnings?',
        paragraphs: [
          'Every toy listing should state the age grade the manufacturer assigns, such as "3 years and above", near the price, not hidden at the bottom of the description. Use the manufacturer’s grade, not your own guess. If a toy contains small parts, magnets, cords, batteries or projectiles, repeat the warning in the description in plain words.',
          'Use your catalog structure to help parents choose. Collections by age band, such as 0 to 2 years, 3 to 5 years and 6 to 8 years, make browsing easier, and tagging products by age lets automated collections fill themselves. Make sure the collection matches the age grade on the pack; a toy marked 3+ should never appear in a baby collection.',
          'Packaged goods sold online in India also have labelling and disclosure expectations, such as the manufacturer or importer name, country of origin and price details. Show the same information on the product page that appears on the pack.',
        ],
        table: {
          caption: 'Safety information to show on toy product pages',
          columns: ['Information', 'Where it comes from', 'Where to show it'],
          rows: [
            [
              'Age grade',
              'Manufacturer packaging',
              'Near the title or price, and in the description',
            ],
            [
              'Small parts or choking warning',
              'Packaging and manufacturer',
              'Description, in plain words',
            ],
            ['BIS Standard Mark', 'Product or packaging', 'A clear photo of the label'],
            ['Batteries', 'Product specification', 'Type, number and whether included'],
            ['Materials', 'Supplier specification', 'Description, without unverified claims'],
            ['Country of origin', 'Packaging or importer', 'Description'],
          ],
        },
      },
      {
        id: 'honest-listings',
        title: 'What should a trustworthy toy listing include?',
        paragraphs: [
          'Parents want to know exactly what arrives. List the dimensions of the toy and the box, the number of pieces, what is included and what is not, especially batteries. Photograph the actual product from several angles, show it next to a common object for scale, and include a photo of the packaging showing the age grade and certification mark.',
          'Avoid claims you cannot support. Words such as "non-toxic", "BPA-free", "organic" or "educational" should come from supplier documentation, not marketing copy. If a toy builds a specific skill, describe the activity plainly rather than promising developmental outcomes.',
          'Product reviews help parents decide. Make E Shop includes product reviews, so encourage customers to review after delivery, and respond to concerns about quality or safety promptly and seriously.',
        ],
        links: [
          {
            label: 'How to write product descriptions',
            href: '/blog/how-to-write-product-descriptions',
          },
        ],
      },
      {
        id: 'catalog-and-stock',
        title: 'How should you organise a toy catalog and stock?',
        paragraphs: [
          'Use variants for real choices on the same toy, such as colour or set size, with up to three options per product and a SKU and stock count on each variant. Use separate products for different age grades or different item counts that change safety information.',
          'Toy demand peaks around Diwali, Christmas, birthdays and school holidays, and popular items sell out quickly. Review the inventory list’s low-stock filter regularly, record supplier orders as purchase orders, and avoid allowing backorders on items whose resupply is uncertain.',
          'If you sell kids clothing, school supplies or nursery products alongside toys, keep collections separate and clear. Each category has its own sizing, safety and labelling considerations.',
        ],
        links: [{ label: 'Products and inventory features', href: '/features/inventory' }],
      },
      {
        id: 'packaging-gifting',
        title: 'How do you pack and ship toys safely?',
        paragraphs: [
          'Ship toys in their original retail packaging inside an outer carton, so the pack arrives intact; a damaged toy box often reads as "used" to a gift buyer. Pad fragile or electronic toys and keep batteries separate if the product instructions require it.',
          'Gift buying is common in this category. Gift cards suit last-minute buyers. If you offer gift wrapping, say clearly in the description what it includes and how to request it. Publish dispatch times and festive last order dates, so a birthday or festival gift arrives in time.',
        ],
        links: [
          { label: 'Ecommerce packaging guide', href: '/blog/ecommerce-packaging-guide-india' },
        ],
      },
      {
        id: 'returns-policy-toys',
        title: 'What return policy suits a toy store?',
        paragraphs: [
          'A common approach is to accept returns for unopened toys in original packaging and to replace or refund items that arrive damaged or defective, with photos or an unboxing video as evidence. Hygiene-sensitive items such as teethers or bath toys are often excluded once opened. State all of this in a policy page linked from product pages.',
          'In Make E Shop, customers can request a return from their account within 30 days; you approve, receive and refund fully or partly, with optional restock. Treat any report of a safety defect seriously: stop selling the item, inspect remaining stock and contact the supplier.',
        ],
        links: [
          {
            label: 'Consumer protection rules for ecommerce',
            href: '/blog/consumer-protection-ecommerce-india',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is BIS certification mandatory for toys sold online in India?',
        a: 'Toys for children in India are covered by a quality control order that requires BIS certification for many products, including imported ones. The scope and any exemptions are set by the official order, so check the current rules on bis.gov.in and ask suppliers for certification details before listing.',
      },
      {
        q: 'Who decides the age grade of a toy?',
        a: 'Use the age grade assigned by the manufacturer and printed on the packaging. Do not change it to widen your market. Show it clearly on the product page and keep collections consistent with it.',
      },
      {
        q: 'Can I describe toys as non-toxic or educational?',
        a: 'Only with supporting documentation from the supplier. Unverified safety or developmental claims can mislead parents. Describe materials and activities plainly when you lack proof.',
      },
      {
        q: 'What documents should a toy seller keep?',
        a: 'Keep supplier invoices, BIS licence or certificate details, test reports where available and product specifications, organised by SKU so you can retrieve them quickly.',
      },
      {
        q: 'Should toys be returnable once opened?',
        a: 'Many stores accept returns only for unopened toys, and replace or refund items that arrive damaged or defective. Hygiene-sensitive items are often excluded once opened. Publish whatever you decide on a policy page.',
      },
    ],
    related: [
      'consumer-protection-ecommerce-india',
      'ecommerce-legal-requirements-india',
      'ecommerce-packaging-guide-india',
      'festive-season-ecommerce-india',
    ],
    cta: { label: 'Explore store features', href: '/features' },
  },

  {
    slug: 'razorpay-setup-online-store',
    title: 'How to Connect Razorpay to Your Make E Shop Store',
    description:
      'Step by step: create Razorpay API keys, connect them in Make E Shop Settings, add the webhook, test with test keys, switch to live keys and turn on checkout.',
    category: 'Payments',
    photo: 'card-payment',
    publishedAt: RELEASE_DATE,
    updatedAt: RELEASE_DATE,
    summary:
      'To connect Razorpay to a Make E Shop store, generate API keys in the Razorpay Dashboard, then open Settings, choose the Payments tab, click "Connect Razorpay" under "Ways to get paid", paste the Key ID, Key secret and a Webhook secret, and click "Verify and connect". Add the webhook URL shown in your admin to Razorpay, test with test keys, then replace them with live keys and click "Use for checkout".',
    takeaways: [
      'Your own Razorpay keys mean payments settle into your Razorpay account, with no platform fee added by Make E Shop.',
      'Make E Shop reads test or live mode from the Key ID: rzp_test_ keys are test, rzp_live_ keys are live.',
      'The webhook is required; it lets the store confirm payments and refunds from Razorpay.',
      'Saving keys is not enough. Click "Use for checkout" so shoppers actually pay with Razorpay.',
      'No Razorpay account of your own? Stores selling in rupees can get paid through the platform’s Razorpay option instead.',
    ],
    sections: [
      {
        id: 'two-ways',
        title: 'What are the two ways to use Razorpay with Make E Shop?',
        paragraphs: [
          'Make E Shop offers two separate routes, and they appear in different places on the Payments tab. The first is your own Razorpay account, connected with your API keys under "Ways to get paid". Money goes straight to your Razorpay account, and no platform fee is added. Razorpay’s own processing charges apply under your agreement with Razorpay.',
          'The second is getting paid through the platform, under "Or get paid through the platform". Stores selling in Indian rupees can use the "Razorpay" card there: you fill in your business, PAN and bank details and click "Set up Razorpay", and payouts go to your Indian bank account through Razorpay Route. This route carries a platform fee on your plan, shown on that card and on the pricing page.',
          'This guide focuses on the first route, connecting your own Razorpay account, because it is what most established sellers with a Razorpay account will use. The platform route is covered briefly near the end.',
        ],
        table: {
          caption: 'Own Razorpay account vs Razorpay through the platform',
          columns: ['', 'Your own Razorpay keys', 'Through the platform'],
          rows: [
            ['Where in admin', '"Ways to get paid"', '"Or get paid through the platform"'],
            [
              'What you provide',
              'Key ID, Key secret, Webhook secret',
              'Business, PAN and bank details',
            ],
            [
              'Where money settles',
              'Your Razorpay account',
              'Your bank account via Razorpay Route',
            ],
            ['Platform fee on sales', 'None', 'Depends on your plan; see pricing'],
            ['Currency', 'Store currency supported by Razorpay', 'Indian rupees'],
          ],
        },
        links: [{ label: 'Compare plans and fees', href: '/pricing' }],
      },
      {
        id: 'razorpay-account',
        title: 'What do you need to do on the Razorpay side first?',
        paragraphs: [
          'Create a Razorpay account and complete its KYC and activation process. Razorpay asks for business and bank details and reviews them; the exact documents depend on your business type, so follow the steps in your Razorpay Dashboard. Razorpay also reviews your website details before live payments are enabled, so publish your store with real products, contact details and policy pages before applying.',
          'Razorpay has two modes. Test mode is a simulation for trying the payment flow without real money; you can generate test keys while your account is still being activated. Live mode takes real payments and becomes available once Razorpay has activated your account.',
          'API keys are generated in the Razorpay Dashboard under Account & Settings, then API Keys. Select test or live mode first, then generate a key. Razorpay shows the key secret only when it is generated, so copy it straight into your Make E Shop admin. Only users with the right role in your Razorpay account can access API keys.',
        ],
        checklist: [
          'Razorpay account created and KYC submitted.',
          'Store published with products, contact page and policy pages for Razorpay’s website review.',
          'Test mode API key generated in Account & Settings, then API Keys.',
          'Key secret copied safely at the time of generation.',
        ],
        links: [
          {
            label: 'Razorpay docs: API keys',
            href: 'https://razorpay.com/docs/payments/dashboard/account-settings/api-keys/',
          },
          { label: 'Razorpay documentation', href: 'https://razorpay.com/docs/' },
        ],
      },
      {
        id: 'connect-keys',
        title: 'How do you connect Razorpay keys in Make E Shop?',
        paragraphs: [
          'In your Make E Shop admin, go to "Settings" and choose the "Payments" tab. Under "Ways to get paid", the India section lists Razorpay along with other Indian gateways. Click "Connect Razorpay". Make E Shop opens your Razorpay dashboard’s API keys page in a new tab and a side panel in your admin, so you only need to copy and paste.',
          'The panel asks for three values: "Key ID" (it starts with rzp_test_ or rzp_live_), "Key secret", and "Webhook secret". The webhook secret is a value you choose yourself and type again when you create the webhook in Razorpay, so pick a long random string and note it down for the next step. Click "Verify and connect". Make E Shop checks the keys with Razorpay, stores them encrypted and never shows the secrets again.',
          'You do not choose test or live mode separately for Razorpay. The mode is read from the Key ID: a rzp_test_ key shows a "Test keys" badge on the Razorpay card, and a rzp_live_ key shows "Live keys". Only the store owner can change gateways.',
        ],
        checklist: [
          'Open "Settings" and choose the "Payments" tab.',
          'Under "Ways to get paid", click "Connect Razorpay".',
          'Paste the "Key ID" and "Key secret" from the Razorpay tab.',
          'Enter a "Webhook secret" you choose and note it down.',
          'Click "Verify and connect".',
        ],
        links: [{ label: 'Guide: Set up payments', href: '/guides/set-up-payments' }],
      },
      {
        id: 'webhook',
        title: 'How do you add the Razorpay webhook?',
        paragraphs: [
          'The webhook lets Razorpay tell your store when a payment succeeds, a payment link expires or a refund is processed. Make E Shop checks each event’s signature, ignores duplicates and confirms the amount before marking an order paid, so the webhook matters for accurate order status.',
          'In the Razorpay card’s connect panel, Make E Shop shows the webhook URL for your store with a "Copy webhook URL" button. In Razorpay, open Account & Settings, then Webhooks, and add that URL. Enter the same secret you typed in the "Webhook secret" field, and turn on these events: payment_link.paid, payment_link.expired, payment_link.cancelled, refund.processed, refund.failed and the payment.dispute events.',
          'Webhooks are set separately for test and live mode in Razorpay, so add the webhook in the mode that matches the keys you connected. When you later switch to live keys, add the webhook again in live mode.',
        ],
        table: {
          caption: 'Razorpay webhook events to enable',
          columns: ['Event', 'What it tells your store'],
          rows: [
            ['payment_link.paid', 'The shopper completed payment'],
            ['payment_link.expired', 'The payment link expired unpaid'],
            ['payment_link.cancelled', 'The payment link was cancelled'],
            ['refund.processed', 'A refund was completed'],
            ['refund.failed', 'A refund did not go through'],
            ['payment.dispute events', 'A chargeback or dispute was raised or updated'],
          ],
        },
        links: [{ label: 'Razorpay docs: Webhooks', href: 'https://razorpay.com/docs/webhooks/' }],
      },
      {
        id: 'test-then-live',
        title: 'How do you test payments and then go live?',
        paragraphs: [
          'With test keys connected, click "Use for checkout" on the Razorpay card. The status at the top of "Ways to get paid" changes to "Checkout takes payments with Razorpay" and notes that only test payments go through. Place a test order on your storefront using Razorpay’s test payment methods, then check that the order appears as paid in your admin.',
          'Test the cases that cause real problems: a successful payment, a cancelled payment where the shopper closes the payment page, and a refund from the order page. Confirm that each one shows correctly on the order timeline before you take real money.',
          'When Razorpay has activated your account, generate live keys in live mode. In Make E Shop, click "Update keys" on the Razorpay card, paste the live "Key ID" and "Key secret", and click "Verify and save". A saved secret can be left blank to keep it, but live keys come with a new secret, so paste it. Add the webhook in Razorpay’s live mode with your webhook secret. The badge changes to "Live keys", and real payments settle in your Razorpay account.',
        ],
        checklist: [
          'Click "Use for checkout" and confirm the badge reads "Taking payments".',
          'Place a successful test order and check it shows as paid.',
          'Try a cancelled payment and a refund.',
          'Generate live keys once Razorpay activates your account.',
          'Click "Update keys", paste live keys and click "Verify and save".',
          'Add the live-mode webhook and place one small real order.',
        ],
      },
      {
        id: 'cod-alongside',
        title: 'Can you offer cash on delivery alongside Razorpay?',
        paragraphs: [
          'Yes. Cash on delivery is a separate card on the same Payments tab and runs alongside any gateway. Tick "Offer cash on delivery", optionally set a "Largest order" amount and tick "Shoppers confirm by email (cancels fake orders after 12 hours)", then click "Save". Each phone number can have at most 3 cash orders waiting for delivery.',
          'Only one gateway is used for checkout at a time. You can save keys for several gateways, but the one with "Use for checkout" active is the one shoppers pay with. To switch, click "Deactivate" on the current gateway and "Use for checkout" on another.',
        ],
        links: [{ label: 'COD orders and RTO checklist', href: '/blog/cod-orders-rto-checklist' }],
      },
      {
        id: 'platform-route-troubleshooting',
        title: 'What if you do not have a Razorpay account, or something fails?',
        paragraphs: [
          'Without a Razorpay account of your own, use "Or get paid through the platform". If your own gateway is active, that section shows it is not in use until you deactivate your gateway. On the "Razorpay" card, fill in your legal business name, business type, contact details, PAN, registered address and bank account details, and click "Set up Razorpay". When the review is complete the badge shows "Active"; if it says "Action required", click "Continue setup".',
          'If "Verify and connect" fails, check that the Key ID and Key secret came from the same mode and were copied without spaces. If a test order stays unpaid, check that the webhook URL is exactly the one shown in your admin, the secret matches, the listed events are enabled, and the webhook was added in the same mode as your keys. If keys were saved but shoppers see no Razorpay option, check whether "Use for checkout" was clicked.',
          'To stop using Razorpay, click "Deactivate", or "Remove keys" to delete the saved keys. Rotate keys in Razorpay if you think a secret has been exposed, then update them in Make E Shop.',
        ],
        links: [{ label: 'Payments features', href: '/features/payments' }],
      },
    ],
    faqs: [
      {
        q: 'Where do I find my Razorpay API keys?',
        a: 'In the Razorpay Dashboard under Account & Settings, then API Keys. Choose test or live mode first, then generate a key. Copy the key secret immediately because Razorpay shows it only at generation.',
      },
      {
        q: 'Does Make E Shop charge a fee on Razorpay payments?',
        a: 'Not when you connect your own Razorpay account with your API keys: no platform fee is added and money settles in your Razorpay account. Razorpay’s own charges still apply. The separate "get paid through the platform" route has a platform fee that depends on your plan.',
      },
      {
        q: 'How do I switch from test mode to live mode?',
        a: 'Generate live keys in Razorpay, click "Update keys" on the Razorpay card in Make E Shop, paste the live Key ID and Key secret and click "Verify and save". Then add the webhook in Razorpay’s live mode. The card shows a "Live keys" badge.',
      },
      {
        q: 'What is the webhook secret?',
        a: 'A secret you choose yourself. You enter it in the "Webhook secret" field in Make E Shop and type the same value when creating the webhook in Razorpay, so the store can verify that events really come from Razorpay.',
      },
      {
        q: 'Do shoppers enter card or UPI details on my store?',
        a: 'No. Shoppers pay on Razorpay’s hosted payment page, so card and UPI details are entered with Razorpay and never touch Make E Shop servers.',
      },
      {
        q: 'Can I keep cash on delivery while using Razorpay?',
        a: 'Yes. Cash on delivery is a separate option on the Payments tab and works alongside your active gateway.',
      },
    ],
    related: [
      'best-payment-gateway-ecommerce-india',
      'accept-upi-payments-website',
      'payment-reconciliation-online-store',
      'cod-orders-rto-checklist',
    ],
    cta: { label: 'Read the payments setup guide', href: '/guides/set-up-payments' },
  },
];
