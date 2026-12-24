/**
 * Copy for the `/templates/<industry>` hub pages: one indexable page per industry, so search
 * engines see 15 useful pages instead of ~500 near-identical design pages (those are noindex).
 * Keep claims to what the product does; legal notes point merchants to check, not advise.
 */

export interface TemplateIndustryCopy {
  /** THEME_INDUSTRIES id, also the URL segment. */
  id: string;
  /** H1, phrased the way people search. */
  heading: string;
  seoTitle: string;
  /** Meta description, at most ~155 characters. */
  description: string;
  intro: string;
  /** What a store in this niche needs, and how the builder covers it. */
  needs: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  /** Related blog post slug (`/blog/<slug>`). */
  guide?: { slug: string; label: string };
}

const VARIANTS = {
  title: 'Sizes, colours and stock per variant',
  body: 'Add options like size and colour to one product. Each combination gets its own price, SKU and stock count, and sold-out choices are shown as unavailable on the product page.',
};
const COD = {
  title: 'UPI, cards and cash on delivery',
  body: 'Connect your own Razorpay, PayU, Cashfree, PhonePe or Paytm account for UPI and cards, and turn on cash on delivery with an optional maximum order value.',
};
const GST = {
  title: 'GST-ready invoices',
  body: 'Add your GSTIN and HSN codes, and every order gets a GST invoice with CGST/SGST or IGST worked out from the delivery state.',
};
const SALE = {
  title: 'Sale prices and discount codes',
  body: 'Show a crossed-out MRP with a compare-at price, and run percentage, fixed-amount or free-shipping codes with limits and end dates.',
};
const REVIEWS = {
  title: 'Product reviews',
  body: 'Turn on the free Product reviews app so buyers can rate what they bought. Ratings show on product pages and product cards.',
};
const WHATSAPP = {
  title: 'WhatsApp chat button',
  body: 'Add a WhatsApp button so shoppers can ask questions before they buy, straight from your store.',
};

export const TEMPLATE_INDUSTRY_COPY: TemplateIndustryCopy[] = [
  {
    id: 'fashion',
    heading: 'Fashion & clothing store templates',
    seoTitle: 'Fashion & Clothing Website Templates for Indian Stores',
    description:
      'Clothing and fashion ecommerce templates for Indian brands: size and colour variants, lookbook layouts, UPI and COD. One free design, preview all.',
    intro:
      'A clothing store sells on photos and fit. These designs put large product images first, keep size and colour choices clear, and leave room for a lookbook or new-arrivals row on the home page. Pick one, swap in your photos and colours, and every design works on phones, where most fashion orders in India are placed.',
    needs: [
      VARIANTS,
      {
        title: 'Collections for every drop',
        body: 'Group products into collections such as New arrivals, Kurtas or Under ₹999, and put them in a dropdown or mega menu.',
      },
      COD,
      SALE,
    ],
    faqs: [
      {
        q: 'Which template is best for a clothing store?',
        a: 'Choose a layout with large images and a strong collection grid, such as a slideshow, lookbook or gallery design. If you post new drops often, a design with a New arrivals row on the home page helps returning shoppers find what changed.',
      },
      {
        q: 'Can I add a size guide?',
        a: 'Yes. Put the size chart in the product description or on a separate page and link to it from your menu or product pages.',
      },
      {
        q: 'Do I need GST registration to sell clothes online?',
        a: 'Sellers on ecommerce marketplaces generally need GST registration. Selling through your own website, the turnover thresholds usually apply instead. Check with a tax adviser for your case.',
      },
    ],
    guide: { slug: 'sell-clothes-online-india', label: 'How to sell clothes online in India' },
  },
  {
    id: 'electronics',
    heading: 'Electronics & gadget store templates',
    seoTitle: 'Electronics Store Website Templates for India',
    description:
      'Ecommerce templates for electronics and gadget stores in India: spec-friendly product pages, variants, GST invoices with HSN codes, UPI and COD.',
    intro:
      'Electronics shoppers compare specs, prices and warranty before they buy. These designs give product pages room for detailed descriptions and clean pricing, and keep categories like phones, accessories and audio easy to browse.',
    needs: [
      {
        title: 'Detailed product pages',
        body: 'Write full specifications and warranty terms in the description, and add custom fields to products for details you want to keep structured.',
      },
      VARIANTS,
      GST,
      COD,
    ],
    faqs: [
      {
        q: 'Do electronics need certification to sell in India?',
        a: 'Many electronics categories need BIS registration under the Compulsory Registration Scheme before they can be sold. Check the current BIS list for your products before you list them.',
      },
      {
        q: 'Can I limit cash on delivery for expensive items?',
        a: 'Yes. You can set a maximum order value for cash on delivery, so high-value orders are paid online.',
      },
      {
        q: 'Which template suits a gadget store?',
        a: 'Clean grid and catalogue layouts work well when you have many similar products. Launch or spotlight designs suit a store built around a few hero products.',
      },
    ],
    guide: {
      slug: 'sell-electronics-online-india',
      label: 'How to sell electronics online in India',
    },
  },
  {
    id: 'beauty',
    heading: 'Beauty & cosmetics store templates',
    seoTitle: 'Beauty & Cosmetics Website Templates for Indian Brands',
    description:
      'Skincare, makeup and cosmetics ecommerce templates for Indian D2C brands. Soft, photo-led designs, shade variants, reviews, UPI and COD.',
    intro:
      'Beauty brands sell on trust: ingredients, results and reviews. These designs give room for close-up product photos and longer descriptions, and look calm and premium without heavy custom work.',
    needs: [
      {
        title: 'Shades and pack sizes',
        body: 'List shades or pack sizes as variants of one product, each with its own price, photo and stock.',
      },
      REVIEWS,
      SALE,
      COD,
    ],
    faqs: [
      {
        q: 'Do I need a licence to sell cosmetics online in India?',
        a: 'Manufacturing cosmetics needs a licence from your state drug control authority, and imported cosmetics need registration with CDSCO. Resellers should keep supplier documents. Check the current rules for your products.',
      },
      {
        q: 'Can I show ingredients and how-to-use steps?',
        a: 'Yes. Add them to the product description, or as custom fields if you want them in the same place on every product.',
      },
      {
        q: 'Which template is best for a skincare brand?',
        a: 'Minimal, glow or luxe styles with soft colours suit skincare. Bolder designs suit makeup brands that sell many shades and launch often.',
      },
    ],
    guide: {
      slug: 'sell-beauty-cosmetics-online-india',
      label: 'How to sell beauty products online in India',
    },
  },
  {
    id: 'home',
    heading: 'Home decor & furniture store templates',
    seoTitle: 'Home Decor & Furniture Website Templates for India',
    description:
      'Ecommerce templates for home decor, furnishing and furniture stores in India: room-style imagery, variants, weight-based shipping rates, UPI and COD.',
    intro:
      'Home decor sells when shoppers can picture it in their room. These designs lead with wide lifestyle photos and calm layouts, and keep categories like cushions, lighting and wall art easy to find.',
    needs: [
      {
        title: 'Big, wide product photos',
        body: 'Upload several photos per product, including room shots, and choose a layout with full-width images.',
      },
      {
        title: 'Shipping for heavy items',
        body: 'Set shipping rates by weight, so large pieces cost more to ship than small ones.',
      },
      VARIANTS,
      COD,
    ],
    faqs: [
      {
        q: 'Can I charge more shipping for furniture?',
        a: 'Yes. Add each product’s weight and set weight-based shipping rates.',
      },
      {
        q: 'Which template suits a home decor brand?',
        a: 'Showroom, panorama and gallery designs give room to lifestyle photography. A catalogue layout suits stores with many small items.',
      },
      {
        q: 'Can I sell custom sizes?',
        a: 'List the standard sizes as variants. For made-to-order sizes, ask shoppers to contact you on WhatsApp or by email before ordering.',
      },
    ],
    guide: {
      slug: 'sell-home-decor-online-india',
      label: 'How to sell home decor online in India',
    },
  },
  {
    id: 'food',
    heading: 'Food, bakery & grocery store templates',
    seoTitle: 'Food, Grocery & Bakery Website Templates for India',
    description:
      'Ecommerce templates for food brands, home bakers, snacks, sweets and groceries in India: pack-size variants, delivery zones, UPI and COD.',
    intro:
      'Food sells on appetite and freshness. These designs use warm colours and large photos, and keep pack sizes, prices and delivery areas clear before checkout.',
    needs: [
      {
        title: 'Pack sizes and weights',
        body: 'Sell 250 g, 500 g and 1 kg as variants of one product, each with its own price and stock.',
      },
      {
        title: 'Clear delivery charges',
        body: 'Set shipping rates by order value or weight, with free delivery above an amount you choose.',
      },
      COD,
      WHATSAPP,
    ],
    faqs: [
      {
        q: 'Do I need an FSSAI licence to sell food online?',
        a: 'Yes. Food businesses in India need FSSAI registration or a licence depending on turnover, and the number should be shown to customers. Read our FSSAI guide before you start.',
      },
      {
        q: 'Can I sell only in my city?',
        a: 'Yes. In Settings > Shipping > Delivery & PIN codes choose to deliver only to the PIN codes you list (a prefix such as 1100 covers a whole area). Shoppers can check their PIN on the product page, and checkout refuses addresses outside your list.',
      },
      {
        q: 'Which template suits a home bakery?',
        a: 'Warm, photo-led designs like market, board or circles work well for bakeries and sweets. Catalogue layouts suit grocery stores with many items.',
      },
    ],
    guide: {
      slug: 'sell-food-online-india-fssai',
      label: 'How to sell food online in India (FSSAI)',
    },
  },
  {
    id: 'jewelry',
    heading: 'Jewellery store templates',
    seoTitle: 'Jewellery (Jewelry) Website Templates for Indian Stores',
    description:
      'Elegant ecommerce templates for jewellery stores in India: close-up product photos, size and metal variants, GST invoices, UPI and COD limits.',
    intro:
      'Jewellery needs close-up photos and a sense of trust. These designs use elegant type, generous spacing and large images, so each piece looks as good as it does in a showroom.',
    needs: [
      {
        title: 'Metal, size and finish options',
        body: 'Offer ring sizes, metals or finishes as variants, each with its own price and stock.',
      },
      GST,
      {
        title: 'Cash on delivery limits',
        body: 'Set a maximum order value for cash on delivery, so expensive pieces are paid online.',
      },
      SALE,
    ],
    faqs: [
      {
        q: 'Is hallmarking needed to sell gold jewellery online?',
        a: 'Hallmarking with a HUID is mandatory for most gold jewellery sold in India. Silver and artificial jewellery follow different rules. Check the current BIS rules for what you sell.',
      },
      {
        q: 'Which template suits a jewellery brand?',
        a: 'Luxe, atelier, arch and spotlight designs suit fine jewellery. Brighter grid designs suit fashion and artificial jewellery with many products.',
      },
      {
        q: 'Can I show prices that change with the gold rate?',
        a: 'Prices are set per variant. When the rate moves, update prices in bulk with a product CSV import.',
      },
    ],
    guide: { slug: 'sell-jewelry-online-india', label: 'How to sell jewellery online in India' },
  },
  {
    id: 'sports',
    heading: 'Sports & fitness store templates',
    seoTitle: 'Sports & Fitness Store Website Templates for India',
    description:
      'Energetic ecommerce templates for sportswear, fitness gear and supplements in India: size variants, launch banners, UPI and COD.',
    intro:
      'Sports and fitness brands sell energy and performance. These designs use bold type, strong colours and action photos, with room for launch banners and bestseller rows.',
    needs: [VARIANTS, SALE, COD, REVIEWS],
    faqs: [
      {
        q: 'Do supplements need a licence?',
        a: 'Health supplements are regulated as food in India, so you need an FSSAI licence or registration. Check the label and licence rules for your products.',
      },
      {
        q: 'Which template suits sportswear?',
        a: 'Bold designs like launch, poster, ticker and rail suit sportswear and gear. Clean grids suit stores with large catalogues.',
      },
      {
        q: 'Can I run a launch sale?',
        a: 'Yes. Set compare-at prices for the sale, add a discount code with an end date and use the announcement bar to promote it.',
      },
    ],
    guide: {
      slug: 'sell-fitness-supplements-online-india',
      label: 'How to sell fitness products online in India',
    },
  },
  {
    id: 'kids',
    heading: 'Kids, baby & toy store templates',
    seoTitle: 'Kids & Toy Store Website Templates for India',
    description:
      'Friendly ecommerce templates for kidswear, baby products and toy stores in India: age and size variants, gift-ready layouts, UPI and COD.',
    intro:
      'Parents shop fast and want clear information. These designs are bright and friendly, with simple navigation by age or category and room for safety and material details.',
    needs: [
      {
        title: 'Age and size options',
        body: 'Sell age ranges or sizes as variants, each with its own stock count.',
      },
      {
        title: 'Shop by age or category',
        body: 'Create collections like 0–2 years or Learning toys and put them in your menu.',
      },
      COD,
      REVIEWS,
    ],
    faqs: [
      {
        q: 'Do toys need BIS certification in India?',
        a: 'Yes. Toys sold in India must meet BIS standards and carry the ISI mark under the Toys quality control order. Check that your supplier’s products are certified.',
      },
      {
        q: 'Which template suits a kids store?',
        a: 'Bright, rounded designs like pop, circles, colorblock and board suit kidswear and toys.',
      },
      {
        q: 'Can I offer gift cards?',
        a: 'Yes. Gift cards are built in, which suits birthday and festival gifting.',
      },
    ],
    guide: {
      slug: 'sell-toys-kids-products-online-india',
      label: 'How to sell toys and kids products online',
    },
  },
  {
    id: 'books',
    heading: 'Bookstore & stationery templates',
    seoTitle: 'Bookstore & Stationery Website Templates for India',
    description:
      'Ecommerce templates for bookstores, publishers and stationery brands in India: catalogue layouts, collections by genre, UPI and COD.',
    intro:
      'Book and stationery stores have many products that need to be easy to browse. These designs use clean catalogue grids and readable type, with collections by genre, author or category.',
    needs: [
      {
        title: 'Large catalogues',
        body: 'Import products in bulk from a CSV, and group them into collections by genre, class or brand.',
      },
      {
        title: 'Store search',
        body: 'Shoppers can search your products by name from any page of your store.',
      },
      COD,
      SALE,
    ],
    faqs: [
      {
        q: 'Is there GST on books in India?',
        a: 'Printed books are generally exempt from GST, while many stationery items are taxed. Set the right GST rate and HSN code on each product.',
      },
      {
        q: 'Which template suits a bookstore?',
        a: 'Catalogue, magazine and swiss designs suit large catalogues. Lookbook or gallery layouts suit independent publishers with fewer titles.',
      },
      {
        q: 'Can I sell ebooks?',
        a: 'The store is built for physical products. Sell ebooks through a dedicated digital download service and link to it.',
      },
    ],
    guide: {
      slug: 'sell-books-stationery-online-india',
      label: 'How to sell books and stationery online',
    },
  },
  {
    id: 'pets',
    heading: 'Pet store templates',
    seoTitle: 'Pet Store Website Templates for Indian Sellers',
    description:
      'Friendly ecommerce templates for pet food, accessories and grooming stores in India: pack-size variants, repeat-buyer friendly layouts, UPI and COD.',
    intro:
      'Pet parents buy often and come back for the same food and supplies. These designs are warm and friendly, with clear categories by pet and room for product photos that show size and use.',
    needs: [
      {
        title: 'Pack sizes and flavours',
        body: 'Sell pack sizes and flavours as variants of one product, each with its own price and stock.',
      },
      {
        title: 'Customer accounts',
        body: 'Shoppers can create an account to see past orders, which makes reordering easier.',
      },
      COD,
      REVIEWS,
    ],
    faqs: [
      {
        q: 'Which template suits a pet store?',
        a: 'Friendly designs like circles, market and pop suit pet stores. Catalogue layouts work well when you stock many brands.',
      },
      {
        q: 'Can I charge more to ship heavy bags of food?',
        a: 'Yes. Add each product’s weight and set weight-based shipping rates, so a 10 kg bag costs more to ship than a toy.',
      },
      {
        q: 'Can I group products by pet?',
        a: 'Yes. Create collections like Dogs, Cats and Birds and add them to your menu as a dropdown.',
      },
    ],
    guide: {
      slug: 'sell-pet-products-online-india',
      label: 'How to sell pet products online in India',
    },
  },
  {
    id: 'wellness',
    heading: 'Wellness, ayurveda & organic store templates',
    seoTitle: 'Wellness & Ayurveda Website Templates for India',
    description:
      'Calm ecommerce templates for wellness, ayurvedic, organic and natural product brands in India: ingredient-friendly pages, variants, UPI and COD.',
    intro:
      'Wellness brands sell trust and calm. These designs use natural colours, readable type and space for ingredients, benefits and how-to-use details.',
    needs: [
      {
        title: 'Ingredient and usage details',
        body: 'Add ingredients, benefits and usage to each product description, or as custom fields shown in the same place every time.',
      },
      {
        title: 'Pack sizes',
        body: 'Sell different quantities as variants with their own price and stock.',
      },
      REVIEWS,
      COD,
    ],
    faqs: [
      {
        q: 'Do ayurvedic products need a licence?',
        a: 'Ayurvedic medicines need a licence from the state AYUSH licensing authority. Organic food products need FSSAI registration and should meet organic labelling rules. Check what applies to your products.',
      },
      {
        q: 'Which template suits a wellness brand?',
        a: 'Minimal, glow, arch and studio designs suit wellness and ayurveda brands.',
      },
      {
        q: 'Can I make health claims on my store?',
        a: 'Be careful: medicinal claims are regulated in India. Describe ingredients and traditional use accurately and avoid promising cures.',
      },
    ],
    guide: {
      slug: 'sell-organic-products-online-india',
      label: 'How to sell organic products online in India',
    },
  },
  {
    id: 'art',
    heading: 'Art, prints & handicraft store templates',
    seoTitle: 'Art & Handicraft Website Templates for Indian Artists',
    description:
      'Gallery-style ecommerce templates for artists, illustrators and handicraft makers in India: large artwork images, size variants, UPI and COD.',
    intro:
      'Art and handmade work deserve a gallery, not a crowded shop. These designs give each piece space, with large images and room for the story behind it.',
    needs: [
      {
        title: 'Gallery-style images',
        body: 'Upload several images per piece, including close-ups and room shots, in layouts that let the work breathe.',
      },
      {
        title: 'Print sizes',
        body: 'Sell different print sizes or frames as variants of one artwork.',
      },
      {
        title: 'Your story on the home page',
        body: 'Use text and image sections to tell visitors about you and your process.',
      },
      COD,
    ],
    faqs: [
      {
        q: 'Which template suits an artist?',
        a: 'Gallery, atelier, studio and mono designs keep the focus on the work.',
      },
      {
        q: 'Can I sell one-of-a-kind pieces?',
        a: 'Yes. Set stock to 1, and the piece shows as sold out after it sells.',
      },
      {
        q: 'Can I take commissions?',
        a: 'Add a contact page or WhatsApp button so buyers can ask about commissions before ordering.',
      },
    ],
    guide: {
      slug: 'sell-handicrafts-online-india',
      label: 'How to sell handicrafts online in India',
    },
  },
  {
    id: 'ethnic',
    heading: 'Ethnic wear & saree store templates',
    seoTitle: 'Saree Templates: Ethnic Wear Website Designs for India',
    description:
      'Ecommerce templates for saree, kurta, lehenga and ethnic wear stores in India: rich photo layouts, festive banners, variants, UPI and COD.',
    intro:
      'Ethnic wear sells on drape, fabric and colour. These designs use rich, photo-led layouts with room for festive collections and detailed fabric information.',
    needs: [
      {
        title: 'Fabric and colour details',
        body: 'Show several photos per product and list fabric, work and care details in the description.',
      },
      {
        title: 'Festive collections',
        body: 'Create collections like Wedding, Diwali or Silk sarees and promote them with a sale and announcement bar.',
      },
      VARIANTS,
      COD,
    ],
    faqs: [
      {
        q: 'Which template suits a saree store?',
        a: 'Festive, panorama, lookbook and luxe designs suit sarees and ethnic wear.',
      },
      {
        q: 'Can I sell unstitched and stitched options?',
        a: 'Yes. Make them variants of one product, each with its own price.',
      },
      {
        q: 'Do I need GST to sell sarees online?',
        a: 'If you sell through marketplaces you generally need GST registration. On your own website the turnover thresholds usually apply. Check with a tax adviser.',
      },
    ],
    guide: { slug: 'sell-sarees-online-india', label: 'How to sell sarees online in India' },
  },
  {
    id: 'footwear',
    heading: 'Footwear & shoe store templates',
    seoTitle: 'Shoe & Footwear Store Website Templates for India',
    description:
      'Ecommerce templates for shoe and footwear brands in India: size variants with stock per size, bold product photos, UPI and COD.',
    intro:
      'Shoe shoppers check size availability first. These designs keep sizes clear and photos bold, with launch and bestseller rows on the home page.',
    needs: [
      {
        title: 'Stock per size',
        body: 'Each size and colour has its own stock, so shoppers only see sizes you can ship.',
      },
      SALE,
      COD,
      REVIEWS,
    ],
    faqs: [
      {
        q: 'Which template suits a footwear brand?',
        a: 'Launch, spotlight and rail designs suit footwear with strong product photos.',
      },
      {
        q: 'How do I handle size exchanges?',
        a: 'Publish a clear return and exchange policy, and process returns from the order page in your admin.',
      },
      {
        q: 'Can I show UK and EU sizes?',
        a: 'Yes. Name your size options the way your customers know them, for example “UK 8 / EU 42”.',
      },
    ],
    guide: { slug: 'sell-shoes-footwear-online-india', label: 'How to sell shoes online in India' },
  },
  {
    id: 'gifts',
    heading: 'Gift shop templates',
    seoTitle: 'Gift Shop Website Templates for Indian Sellers',
    description:
      'Ecommerce templates for gift shops, hampers and personalised gifts in India: festive layouts, gift cards, UPI and COD.',
    intro:
      'Gift shoppers browse by occasion and budget. These designs make it easy to group gifts by festival, recipient or price, with festive banners for peak seasons.',
    needs: [
      {
        title: 'Shop by occasion and budget',
        body: 'Create collections like Diwali, Birthday or Under ₹999 and put them in a dropdown menu.',
      },
      {
        title: 'Gift cards',
        body: 'Sell gift cards that buyers can send to someone else to spend in your store.',
      },
      SALE,
      COD,
    ],
    faqs: [
      {
        q: 'Which template suits a gift shop?',
        a: 'Festive, circles, board and promo designs suit gift shops, especially around festivals.',
      },
      {
        q: 'Can I take personalisation details?',
        a: 'Ask shoppers to send the name or message on WhatsApp or by email after ordering, and confirm it before you make the gift.',
      },
      {
        q: 'Can I run a festive sale?',
        a: 'Yes. Set compare-at prices, create a discount code with an end date and announce it in the announcement bar.',
      },
    ],
    guide: {
      slug: 'sell-custom-gifts-online-india',
      label: 'How to sell custom gifts online in India',
    },
  },
];

const BY_ID = new Map(TEMPLATE_INDUSTRY_COPY.map((c) => [c.id, c]));

export function findTemplateIndustry(id: string): TemplateIndustryCopy | undefined {
  return BY_ID.get(id);
}
