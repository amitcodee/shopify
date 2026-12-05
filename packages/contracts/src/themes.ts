import {
  type ThemeFont,
  type ThemePreset,
  type ThemeSettings,
  themeSettingsSchema,
} from './settings.js';

/**
 * The storefront template catalog: every industry crossed with every design style. Templates
 * are plain data (validated theme settings), so applying one is just saving a theme.
 */

interface Palette {
  brand: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
}

interface Industry {
  id: string;
  label: string;
  body: ThemeFont;
  heading: ThemeFont;
  /** Three palettes; each style picks one by index. */
  palettes: readonly [Palette, Palette, Palette];
  /** Safe default copy applied with the template. */
  copy: { readonly heroSubtitle: string; readonly heroCta: string; readonly featuredTitle: string };
  /** Shown only in previews (merchants write their own headline and announcement). */
  sample: { readonly heroTitle: string; readonly announcement: string };
  /** One template name per style, in THEME_STYLES order. */
  names: readonly string[];
}

const p = (brand: string, accent: string, background: string, surface: string, text: string) => ({
  brand,
  accent,
  background,
  surface,
  text,
});

export const THEME_INDUSTRIES = [
  {
    id: 'fashion',
    label: 'Fashion & apparel',
    body: 'humanist',
    heading: 'serif',
    palettes: [
      p('#111111', '#c2410c', '#ffffff', '#f5f5f4', '#1c1917'),
      p('#3f2a1e', '#b45309', '#fbf8f3', '#f1ebe1', '#2b211a'),
      p('#1e1b4b', '#db2777', '#ffffff', '#fdf2f8', '#1e1b4b'),
    ],
    copy: {
      heroSubtitle: 'New-season essentials, crafted to last and made to be lived in.',
      heroCta: 'Shop the collection',
      featuredTitle: 'New arrivals',
    },
    sample: { heroTitle: 'Wear what moves you', announcement: 'Free shipping on orders over $75' },
    names: [
      'Atelier',
      'Runway',
      'Tailor',
      'Mode',
      'Silhouette',
      'Loom',
      'Wardrobe',
      'Catwalk',
      'Couture',
      'Edit',
      'Bazaar',
      'Linen',
      'Street',
      'Cashmere',
      'Boulevard',
      'Patchwork',
      'Mannequin',
      'Drape',
      'Limelight',
      'Tandem',
      'Contour',
      'Ribbon',
      'Pompom',
      'Seam',
    ],
  },
  {
    id: 'electronics',
    label: 'Electronics & gadgets',
    body: 'geometric',
    heading: 'geometric',
    palettes: [
      p('#0f172a', '#2563eb', '#ffffff', '#f1f5f9', '#0f172a'),
      p('#111827', '#059669', '#f9fafb', '#e5e7eb', '#111827'),
      p('#1e3a8a', '#d97706', '#ffffff', '#eff6ff', '#172554'),
    ],
    copy: {
      heroSubtitle: 'The latest gadgets, smart devices and accessories, tested and ready to ship.',
      heroCta: 'Shop gadgets',
      featuredTitle: 'Top picks',
    },
    sample: { heroTitle: 'Tech that just works', announcement: '2-year warranty on every device' },
    names: [
      'Circuit',
      'Voltage',
      'Signal',
      'Pixel',
      'Spectrum',
      'Quantum',
      'Gigabyte',
      'Neon',
      'Carbon',
      'Grid',
      'Outlet',
      'Charge',
      'Amp',
      'Titanium',
      'Terminal',
      'Matrix',
      'Prototype',
      'Arcade',
      'Beacon',
      'Dual',
      'Lens',
      'Bandwidth',
      'Gizmo',
      'Kernel',
    ],
  },
  {
    id: 'beauty',
    label: 'Beauty & cosmetics',
    body: 'rounded',
    heading: 'serif',
    palettes: [
      p('#831843', '#db2777', '#fffafb', '#fdf2f8', '#3b0a24'),
      p('#44403c', '#b45309', '#fffbf5', '#f5ede3', '#292524'),
      p('#4c1d95', '#9333ea', '#ffffff', '#f5f3ff', '#2e1065'),
    ],
    copy: {
      heroSubtitle: 'Clean skincare and beauty rituals made with ingredients you can trust.',
      heroCta: 'Discover the range',
      featuredTitle: 'Bestsellers',
    },
    sample: { heroTitle: 'Glow, naturally', announcement: 'Free samples with every order' },
    names: [
      'Bloom',
      'Blush',
      'Velvet',
      'Petal',
      'Radiance',
      'Serum',
      'Glow',
      'Rouge',
      'Orchid',
      'Dewy',
      'Vanity',
      'Aloe',
      'Lipstick',
      'Silk',
      'Counter',
      'Tint',
      'Vitrine',
      'Dew',
      'Glimmer',
      'Duet',
      'Muse',
      'Gloss',
      'Peony',
      'Balm',
    ],
  },
  {
    id: 'home',
    label: 'Home & decor',
    body: 'humanist',
    heading: 'serif',
    palettes: [
      p('#1f2937', '#b45309', '#fdfcfa', '#f3efe8', '#1f2937'),
      p('#14532d', '#4d7c0f', '#fbfdf8', '#ecf3e4', '#1a2e05'),
      p('#334155', '#0f766e', '#ffffff', '#f1f5f9', '#1e293b'),
    ],
    copy: {
      heroSubtitle: 'Furniture, decor and everyday objects for spaces that feel like you.',
      heroCta: 'Shop the home edit',
      featuredTitle: 'Fresh finds',
    },
    sample: {
      heroTitle: 'Make yourself at home',
      announcement: 'Free delivery on furniture over $500',
    },
    names: [
      'Hearth',
      'Haven',
      'Oak',
      'Nest',
      'Loft',
      'Abode',
      'Dwell',
      'Terrace',
      'Ember',
      'Nook',
      'Emporium',
      'Linden',
      'Gable',
      'Marble',
      'Homestore',
      'Tile',
      'Atrium',
      'Archway',
      'Lantern',
      'Parlor',
      'Vista',
      'Hallway',
      'Cushion',
      'Plumb',
    ],
  },
  {
    id: 'food',
    label: 'Food & grocery',
    body: 'rounded',
    heading: 'slab',
    palettes: [
      p('#14532d', '#c2410c', '#fffdf7', '#fef3c7', '#1c1917'),
      p('#7c2d12', '#15803d', '#ffffff', '#fff7ed', '#292524'),
      p('#1e293b', '#dc2626', '#ffffff', '#fef2f2', '#1e293b'),
    ],
    copy: {
      heroSubtitle: 'Small-batch pantry staples, fresh produce and treats delivered to your door.',
      heroCta: 'Start shopping',
      featuredTitle: "This week's favourites",
    },
    sample: { heroTitle: 'Fresh from the source', announcement: 'Same-day delivery before 2pm' },
    names: [
      'Harvest',
      'Pantry',
      'Orchard',
      'Market',
      'Larder',
      'Provisions',
      'Grocer',
      'Basket',
      'Truffle',
      'Crate',
      'Deli',
      'Greengrocer',
      'Spice',
      'Saffron',
      'Aisle',
      'Patch',
      'Tasting',
      'Hearthstone',
      'Smokehouse',
      'Bistro',
      'Farmstand',
      'Butcher',
      'Sprinkle',
      'Ration',
    ],
  },
  {
    id: 'jewelry',
    label: 'Jewelry & accessories',
    body: 'humanist',
    heading: 'serif',
    palettes: [
      p('#1c1917', '#a16207', '#ffffff', '#faf7f0', '#1c1917'),
      p('#312e81', '#a16207', '#fdfdfb', '#f5f3ee', '#1e1b4b'),
      p('#3f3f46', '#be185d', '#ffffff', '#fafafa', '#27272a'),
    ],
    copy: {
      heroSubtitle: 'Fine jewelry in solid gold and sterling silver, finished by hand.',
      heroCta: 'Explore jewelry',
      featuredTitle: 'New pieces',
    },
    sample: { heroTitle: 'Made to be treasured', announcement: 'Complimentary gift wrapping' },
    names: [
      'Aurum',
      'Gilded',
      'Heirloom',
      'Facet',
      'Lustre',
      'Carat',
      'Gemstone',
      'Solitaire',
      'Obsidian',
      'Charm',
      'Bijou',
      'Pearl',
      'Statement',
      'Velour',
      'Vault',
      'Inlay',
      'Cabinet',
      'Cameo',
      'Prism',
      'Filigree',
      'Locket',
      'Sterling',
      'Trinket',
      'Ingot',
    ],
  },
  {
    id: 'sports',
    label: 'Sports & outdoors',
    body: 'geometric',
    heading: 'condensed',
    palettes: [
      p('#0f172a', '#dc2626', '#ffffff', '#f1f5f9', '#0f172a'),
      p('#1e3a8a', '#4d7c0f', '#ffffff', '#eef2ff', '#172554'),
      p('#18181b', '#ea580c', '#fafafa', '#e4e4e7', '#18181b'),
    ],
    copy: {
      heroSubtitle: 'Performance gear and apparel for training, running and the great outdoors.',
      heroCta: 'Gear up',
      featuredTitle: 'Trending now',
    },
    sample: { heroTitle: 'Built for the next rep', announcement: 'Free returns within 60 days' },
    names: [
      'Sprint',
      'Summit',
      'Endurance',
      'Stride',
      'Peak',
      'Trailhead',
      'Velocity',
      'Arena',
      'Blackout',
      'Rally',
      'Locker',
      'Trail',
      'Turbo',
      'Apex',
      'Clubhouse',
      'Scoreboard',
      'Podium',
      'Basecamp',
      'Floodlight',
      'Relay',
      'Ascent',
      'Sideline',
      'Hustle',
      'Tempo',
    ],
  },
  {
    id: 'kids',
    label: 'Kids & toys',
    body: 'rounded',
    heading: 'rounded',
    palettes: [
      p('#1d4ed8', '#d97706', '#fffef7', '#fef9c3', '#1e293b'),
      p('#be185d', '#0f766e', '#ffffff', '#fdf2f8', '#1f2937'),
      p('#15803d', '#dc2626', '#ffffff', '#ecfdf5', '#14532d'),
    ],
    copy: {
      heroSubtitle: 'Toys, clothes and gifts that spark curiosity: safe, sturdy and fun.',
      heroCta: 'Shop toys',
      featuredTitle: "Kids' favourites",
    },
    sample: { heroTitle: 'Made for play', announcement: 'Free gift wrap on every order' },
    names: [
      'Playtime',
      'Confetti',
      'Storybook',
      'Sunny',
      'Rainbow',
      'Doodle',
      'Toybox',
      'Balloon',
      'Starlight',
      'Bubbles',
      'Gumball',
      'Sprout',
      'Kaboom',
      'Lullaby',
      'Playroom',
      'Blocks',
      'Treehouse',
      'Hopscotch',
      'Nightlight',
      'Seesaw',
      'Picturebook',
      'Carousel',
      'Jellybean',
      'Abacus',
    ],
  },
  {
    id: 'books',
    label: 'Books & stationery',
    body: 'serif',
    heading: 'serif',
    palettes: [
      p('#3f2a1e', '#b91c1c', '#fdfaf3', '#f3ecdf', '#292017'),
      p('#1e293b', '#0369a1', '#ffffff', '#f1f5f9', '#1e293b'),
      p('#14532d', '#a16207', '#fcfcf7', '#eef2e6', '#1a2e05'),
    ],
    copy: {
      heroSubtitle: 'Books, notebooks and desk essentials for readers, writers and thinkers.',
      heroCta: 'Browse the shelves',
      featuredTitle: 'Staff picks',
    },
    sample: { heroTitle: 'Stories worth keeping', announcement: 'Free bookmark with every order' },
    names: [
      'Folio',
      'Chapter',
      'Margin',
      'Quill',
      'Paperback',
      'Ledger',
      'Inkwell',
      'Bookmark',
      'Nocturne',
      'Bindery',
      'Bookstall',
      'Fable',
      'Headline',
      'Vellum',
      'Stacks',
      'Bookends',
      'Reading Room',
      'Cloister',
      'Candlelit',
      'Duplex',
      'Anthology',
      'Broadsheet',
      'Comic',
      'Typeset',
    ],
  },
  {
    id: 'pets',
    label: 'Pet supplies',
    body: 'rounded',
    heading: 'rounded',
    palettes: [
      p('#78350f', '#0f766e', '#fffdf8', '#fdf4e3', '#292524'),
      p('#1e40af', '#ea580c', '#ffffff', '#eff6ff', '#1e293b'),
      p('#166534', '#e11d48', '#ffffff', '#f0fdf4', '#14532d'),
    ],
    copy: {
      heroSubtitle: 'Healthy food, cozy beds and toys your pets will actually use.',
      heroCta: 'Shop for your pet',
      featuredTitle: 'Most loved',
    },
    sample: {
      heroTitle: 'Happy pets, happy homes',
      announcement: 'Free delivery on orders over $40',
    },
    names: [
      'Pawprint',
      'Fetch',
      'Whiskers',
      'Burrow',
      'Wagtail',
      'Kennel',
      'Purr',
      'Bark',
      'Moonpaw',
      'Biscuit',
      'Feeder',
      'Meadow',
      'Woof',
      'Mane',
      'Petmart',
      'Patches',
      'Groomer',
      'Den',
      'Campfire',
      'Companion',
      'Snapshot',
      'Zoomies',
      'Squeaky',
      'Collar',
    ],
  },
  {
    id: 'wellness',
    label: 'Health & wellness',
    body: 'humanist',
    heading: 'geometric',
    palettes: [
      p('#134e4a', '#047857', '#fbfdfc', '#e6f4ef', '#134e4a'),
      p('#3f3f46', '#7c3aed', '#ffffff', '#f5f3ff', '#27272a'),
      p('#44403c', '#0e7490', '#fdfcfb', '#f0ede8', '#292524'),
    ],
    copy: {
      heroSubtitle: 'Supplements, self-care and wellness essentials backed by science.',
      heroCta: 'Start your ritual',
      featuredTitle: 'Daily essentials',
    },
    sample: { heroTitle: 'Feel good, every day', announcement: 'Subscribe and save 15%' },
    names: [
      'Vital',
      'Balance',
      'Sage',
      'Calm',
      'Breathe',
      'Aura',
      'Remedy',
      'Zen',
      'Lunar',
      'Ritual',
      'Apothecary',
      'Botanica',
      'Pulse',
      'Serene',
      'Dispensary',
      'Mandala',
      'Retreat',
      'Solace',
      'Aurora',
      'Harmony',
      'Journey',
      'Mantra',
      'Sunbeam',
      'Clarity',
    ],
  },
  {
    id: 'art',
    label: 'Art & handmade',
    body: 'humanist',
    heading: 'geometric',
    palettes: [
      p('#1c1917', '#e11d48', '#ffffff', '#fafaf9', '#1c1917'),
      p('#312e81', '#b45309', '#fffefa', '#f4f1ea', '#1e1b4b'),
      p('#0f766e', '#db2777', '#ffffff', '#f0fdfa', '#134e4a'),
    ],
    copy: {
      heroSubtitle: 'Original prints, handmade goods and supplies for makers.',
      heroCta: 'Explore the studio',
      featuredTitle: 'Fresh from the studio',
    },
    sample: {
      heroTitle: 'Made by hand, made to inspire',
      announcement: 'Every order supports independent artists',
    },
    names: [
      'Canvas',
      'Palette',
      'Studio',
      'Easel',
      'Gallery',
      'Sketch',
      'Kiln',
      'Mosaic',
      'Charcoal',
      'Collage',
      'Artisan',
      'Fresco',
      'Mural',
      'Gilt',
      'Supply',
      'Tessera',
      'Salon',
      'Alcove',
      'Vernissage',
      'Diptych',
      'Portfolio',
      'Gazette',
      'Confection',
      'Bauhaus',
    ],
  },
] as const satisfies readonly Industry[];

export type ThemeIndustryId = (typeof THEME_INDUSTRIES)[number]['id'];

type StyleTokens = Pick<
  ThemeSettings,
  | 'headerStyle'
  | 'cardStyle'
  | 'radius'
  | 'buttonStyle'
  | 'imageRatio'
  | 'gridColumns'
  | 'density'
  | 'footerStyle'
  | 'headingCase'
>;

interface Style {
  id: string;
  label: string;
  description: string;
  preset: ThemePreset;
  palette: 0 | 1 | 2;
  /** Overrides the industry's heading font. */
  headingFont?: ThemeFont;
  /** Light text on a near-black page. */
  dark?: boolean;
  /** A paid style: one-time price in paise (INR), bought once per store. */
  premium?: { price: number };
  tokens: Readonly<StyleTokens>;
}

export const THEME_STYLES = [
  {
    id: 'minimal',
    label: 'Minimal',
    description: 'Light and airy, with a soft hero panel and clean product cards',
    preset: 'minimal',
    palette: 0,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'medium',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'bold',
    label: 'Bold',
    description: 'A full-color hero, big type and punchy cards',
    preset: 'bold',
    palette: 2,
    headingFont: 'geometric',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'classic',
    label: 'Classic',
    description: 'Centered and editorial, with a centered logo and framed products',
    preset: 'classic',
    palette: 1,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'bordered',
      radius: 'small',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'split',
    label: 'Split',
    description: 'Headline beside a featured image, soft buttons and framed cards',
    preset: 'split',
    palette: 0,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'medium',
      buttonStyle: 'soft',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'fullbleed',
    label: 'Full bleed',
    description: 'An edge-to-edge hero, square corners and tall product images',
    preset: 'fullbleed',
    palette: 1,
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'spacious',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'editorial',
    label: 'Editorial',
    description: 'Magazine-style typography with generous whitespace',
    preset: 'editorial',
    palette: 1,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'catalog',
    label: 'Catalog',
    description: 'Products first: collection tiles and a dense five-column grid',
    preset: 'catalog',
    palette: 0,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'bordered',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 5,
      density: 'compact',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'banner',
    label: 'Banner',
    description: 'A gradient banner hero, rounded shapes and wide product images',
    preset: 'banner',
    palette: 2,
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'soft',
      imageRatio: 'landscape',
      gridColumns: 3,
      density: 'comfortable',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'noir',
    label: 'Noir',
    description: 'A dark, high-contrast look with captions over product images',
    preset: 'banner',
    palette: 0,
    dark: true,
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'overlay',
      radius: 'small',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'bento',
    label: 'Bento',
    description: 'A rounded feature card beside soft pastel collection tiles',
    preset: 'banner',
    palette: 2,
    headingFont: 'geometric',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'market',
    label: 'Market',
    description: 'A deal-led promo wall: one big banner, color-blocked offers and a dense grid',
    preset: 'catalog',
    palette: 0,
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'bordered',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 5,
      density: 'compact',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'fresh',
    label: 'Fresh',
    description: 'A deep color band with a curved edge, a round photo and category cards',
    preset: 'banner',
    palette: 1,
    headingFont: 'rounded',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'poster',
    label: 'Poster',
    description: 'Oversized condensed type, an accent rule and a strip of photos',
    preset: 'fullbleed',
    palette: 2,
    headingFont: 'condensed',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'luxe',
    label: 'Luxe',
    description: 'Quiet and warm: a wide photo with soft-faded type and round collection chips',
    preset: 'classic',
    palette: 1,
    headingFont: 'serif',
    premium: { price: 49_900 },
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'spacious',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'rail',
    label: 'Department',
    description: 'A category rail beside a promo banner and offer tiles, built for big catalogs',
    preset: 'catalog',
    palette: 1,
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'bordered',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 5,
      density: 'compact',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'mosaic',
    label: 'Mosaic',
    description: 'A checkerboard of photos and solid color blocks with sharp corners',
    preset: 'fullbleed',
    palette: 2,
    headingFont: 'geometric',
    premium: { price: 59_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'showroom',
    label: 'Showroom',
    description: 'Pieces on a soft gallery wall with small captions and plenty of air',
    preset: 'minimal',
    palette: 0,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'small',
      buttonStyle: 'outline',
      imageRatio: 'square',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'arch',
    label: 'Arch',
    description: 'Stepped arched photo frames on a warm panel, soft and natural',
    preset: 'split',
    palette: 1,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'spotlight',
    label: 'Spotlight',
    description: 'One product glowing center stage on a dark page, with big confident type',
    preset: 'banner',
    palette: 0,
    headingFont: 'geometric',
    dark: true,
    premium: { price: 59_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'duo',
    label: 'Duo',
    description: 'An edge-to-edge split screen: a full photo beside a calm color panel',
    preset: 'split',
    palette: 1,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'lookbook',
    label: 'Lookbook',
    description: 'A staggered strip of tall photos with captions, paced like a printed lookbook',
    preset: 'editorial',
    palette: 1,
    headingFont: 'serif',
    premium: { price: 49_900 },
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'spacious',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'ticker',
    label: 'Ticker',
    description: 'A moving headline band over a big photo, loud and full of energy',
    preset: 'fullbleed',
    palette: 2,
    headingFont: 'condensed',
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'bordered',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'pop',
    label: 'Pop',
    description: 'Tilted photo cards and a round sticker on a bright panel, playful and friendly',
    preset: 'banner',
    palette: 2,
    headingFont: 'rounded',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'pill',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'swiss',
    label: 'Swiss',
    description: 'A strict grid, hairlines and numbered collections, precise and modern',
    preset: 'minimal',
    palette: 0,
    headingFont: 'geometric',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'compact',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'vitrine',
    label: 'Vitrine',
    description:
      'A glass display case: frosted translucent panels over a photo with clean geometric type',
    preset: 'minimal',
    palette: 2,
    headingFont: 'geometric',
    premium: { price: 59_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'medium',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'cascade',
    label: 'Cascade',
    description: 'Layered product cards fanning out with depth shadows, a stacked waterfall feel',
    preset: 'split',
    palette: 2,
    headingFont: 'geometric',
    premium: { price: 69_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'wave',
    label: 'Wave',
    description:
      'An organic wave divider separates a full-color hero from floating product cards below',
    preset: 'banner',
    palette: 1,
    headingFont: 'rounded',
    premium: { price: 69_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'soft',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'marquee',
    label: 'Marquee',
    description:
      'A scrolling product photo strip under bold condensed headlines, full of motion and energy',
    preset: 'fullbleed',
    palette: 0,
    headingFont: 'condensed',
    premium: { price: 69_900 },
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'landscape',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'stack',
    label: 'Stack',
    description:
      'Alternating full-width color bands stacked vertically, each section a bold chapter',
    preset: 'bold',
    palette: 1,
    headingFont: 'geometric',
    premium: { price: 79_900 },
    tokens: {
      headerStyle: 'stacked',
      cardStyle: 'bordered',
      radius: 'medium',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'mono',
    label: 'Mono',
    description:
      'One product centered on a dark stage with oversized serif type, dramatic and focused',
    preset: 'editorial',
    palette: 0,
    headingFont: 'serif',
    dark: true,
    premium: { price: 79_900 },
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'overlay',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'atelier',
    label: 'Atelier',
    description:
      'A couture lookbook: oversized serif headline, a layered photo collage and numbered collections',
    preset: 'editorial',
    palette: 1,
    headingFont: 'serif',
    premium: { price: 149_900 },
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'gallery',
    label: 'Gallery',
    description:
      'A white-wall gallery: one framed hero piece with a museum caption and generous space',
    preset: 'minimal',
    palette: 0,
    headingFont: 'humanist',
    premium: { price: 99_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'cinema',
    label: 'Cinema',
    description:
      'A widescreen, letterboxed hero with condensed titles and a scrolling product reel',
    preset: 'fullbleed',
    palette: 2,
    headingFont: 'condensed',
    dark: true,
    premium: { price: 199_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'overlay',
      radius: 'small',
      buttonStyle: 'solid',
      imageRatio: 'landscape',
      gridColumns: 3,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'magazine',
    label: 'Magazine',
    description:
      'A magazine cover: masthead, issue number and cover lines around one big photo, with a contents strip',
    preset: 'editorial',
    palette: 2,
    headingFont: 'serif',
    premium: { price: 249_900 },
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'studio',
    label: 'Studio',
    description:
      'A product studio: one hero product on a colored stage with feature chips and a shoppable spotlight',
    preset: 'split',
    palette: 0,
    headingFont: 'geometric',
    premium: { price: 299_900 },
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'slideshow',
    label: 'Slideshow',
    description: 'A full-width photo slideshow with centered type, arrows and dots',
    preset: 'fullbleed',
    palette: 0,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'none',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'promo',
    label: 'Promo grid',
    description:
      'A large banner beside two stacked collection promos, like a modern department store',
    preset: 'catalog',
    palette: 1,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'medium',
      buttonStyle: 'soft',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'compact',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'circles',
    label: 'Category circles',
    description:
      'A soft hero with a round product photo and a row of circular collection shortcuts',
    preset: 'bold',
    palette: 2,
    headingFont: 'rounded',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'bordered',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'simple',
      headingCase: 'normal',
    },
  },
  {
    id: 'launch',
    label: 'Launch',
    description:
      'A dark product-launch layout with a tilted photo, glow and quick collection links',
    preset: 'banner',
    palette: 0,
    headingFont: 'geometric',
    dark: true,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'float',
    label: 'Floating cards',
    description: 'A big photo with the headline on a floating card and a small new-in card',
    preset: 'split',
    palette: 1,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'spacious',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'colorblock',
    label: 'Color block',
    description: 'A vivid accent band with a giant outlined wordmark and a tilted photo',
    preset: 'bold',
    palette: 2,
    headingFont: 'geometric',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'shadow',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'panorama',
    label: 'Panorama',
    description: 'A wide cinematic banner over three collection cards',
    preset: 'editorial',
    palette: 0,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'plain',
      radius: 'small',
      buttonStyle: 'outline',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'uppercase',
    },
  },
  {
    id: 'collage',
    label: 'Collage',
    description: 'An asymmetric photo collage around a solid headline block',
    preset: 'minimal',
    palette: 2,
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'plain',
      radius: 'medium',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 3,
      density: 'comfortable',
      footerStyle: 'dark',
      headingCase: 'normal',
    },
  },
  {
    id: 'glow',
    label: 'Glow',
    description:
      'A layered editorial hero: ghost wordmark, arched portrait, floating product card and stamp',
    preset: 'split',
    palette: 2,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
  {
    id: 'board',
    label: 'Board',
    description: 'A split serif headline over a board of collection cards and a promise strip',
    preset: 'editorial',
    palette: 1,
    headingFont: 'serif',
    tokens: {
      headerStyle: 'inline',
      cardStyle: 'bordered',
      radius: 'large',
      buttonStyle: 'soft',
      imageRatio: 'square',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'columns',
      headingCase: 'normal',
    },
  },
] as const satisfies readonly Style[];

export type ThemeStyleId = (typeof THEME_STYLES)[number]['id'];

/** Style groups for browsing by feel: every style in the catalog belongs to exactly one look. */
export const TEMPLATE_LOOKS = [
  {
    id: 'editorial',
    label: 'Editorial & luxury',
    description: 'Serif type, quiet space and a magazine pace',
    styles: ['glow', 'arch', 'float', 'panorama', 'swiss'],
    sample: 'jewelry-panorama',
  },
  {
    id: 'graphic',
    label: 'Bold & graphic',
    description: 'Big type and strong color that stop the scroll',
    styles: ['poster', 'ticker', 'colorblock'],
    sample: 'kids-colorblock',
  },
  {
    id: 'catalog',
    label: 'Big catalogs',
    description: 'Category rails, offers and dense product grids',
    styles: ['promo', 'circles', 'rail', 'market', 'catalog'],
    sample: 'home-promo',
  },
  {
    id: 'soft',
    label: 'Soft & modern',
    description: 'Rounded shapes and a light, friendly feel',
    styles: ['board', 'slideshow', 'collage', 'bento', 'showroom', 'pop'],
    sample: 'fashion-slideshow',
  },
  {
    id: 'dark',
    label: 'Dark & dramatic',
    description: 'High contrast with photos that glow',
    styles: ['launch'],
    sample: 'electronics-launch',
  },
  {
    id: 'value',
    label: 'Value designs',
    description: 'Richer layouts and unique compositions at an accessible price',
    styles: [
      'luxe',
      'lookbook',
      'mosaic',
      'spotlight',
      'vitrine',
      'cascade',
      'wave',
      'marquee',
      'stack',
      'mono',
    ],
    sample: 'fashion-luxe',
  },
  {
    id: 'premium',
    label: 'Premium',
    description: 'The richest layouts, bought once per store',
    styles: ['gallery', 'atelier', 'cinema', 'magazine', 'studio'],
    sample: 'fashion-atelier',
  },
] as const satisfies readonly {
  id: string;
  label: string;
  description: string;
  styles: readonly ThemeStyleId[];
  sample: string;
}[];

export interface ThemeTemplate {
  id: string;
  name: string;
  industry: ThemeIndustryId;
  industryLabel: string;
  style: ThemeStyleId;
  styleLabel: string;
  description: string;
  preset: ThemePreset;
  settings: ThemeSettings;
  /** Placeholder headline and announcement for previews only. */
  sample: { heroTitle: string; announcement: string };
  /** Paid templates only: one-time price in paise (INR) for the whole style, per store. */
  premium: { price: number; currency: 'INR' } | null;
}

/** Names for the newer styles, which sit past the end of each industry's `names` list. */
const MORE_NAMES: Partial<Record<string, string>> = {
  'fashion-slideshow': 'Runway',
  'fashion-float': 'Drift',
  'fashion-panorama': 'Horizon',
  'fashion-collage': 'Patchwork',
  'electronics-launch': 'Ignite',
  'beauty-float': 'Petalia',
  'beauty-circles': 'Halo',
  'home-promo': 'Hearth',
  'home-panorama': 'Vista',
  'home-collage': 'Loft',
  'food-circles': 'Pantry',
  'jewelry-slideshow': 'Gleam',
  'jewelry-panorama': 'Solstice',
  'jewelry-float': 'Lustre',
  'sports-launch': 'Sprint',
  'kids-colorblock': 'Crayon',
  'books-promo': 'Margin',
  'books-collage': 'Scrapbook',
  'books-colorblock': 'Bold Type',
  'pets-circles': 'Pawprint',
  'wellness-slideshow': 'Serene',
  'wellness-promo': 'Daybreak',
  'art-colorblock': 'Primary',
  'art-launch': 'Easel',
  'beauty-glow': 'Radiance',
  'sports-glow': 'Stride',
  'kids-glow': 'Sunny',
  'food-board': 'Harvest',
  'pets-board': 'Wagtail',
  'kids-board': 'Playdate',
};

function buildTemplate(industry: Industry, style: Style, index: number): ThemeTemplate {
  const palette = industry.palettes[style.palette];
  const dark = style.dark === true;
  const settings = themeSettingsSchema.parse({
    ...style.tokens,
    template: `${industry.id}-${style.id}`,
    brandColor: dark ? '#fafafa' : palette.brand,
    accentColor: palette.accent,
    backgroundColor: dark ? '#0b0b0e' : palette.background,
    surfaceColor: dark ? '#18181d' : palette.surface,
    textColor: dark ? '#ededf0' : palette.text,
    font: industry.body,
    headingFont: style.headingFont ?? industry.heading,
    ...industry.copy,
  });
  return {
    id: `${industry.id}-${style.id}`,
    name: style.premium
      ? `${industry.label.split(' & ')[0]} ${style.label}`
      : (MORE_NAMES[`${industry.id}-${style.id}`] ??
        industry.names[index] ??
        `${industry.label.split(' & ')[0]} ${style.label}`),
    industry: industry.id as ThemeIndustryId,
    industryLabel: industry.label,
    style: style.id as ThemeStyleId,
    styleLabel: style.label,
    description: `${style.description}.`,
    preset: style.preset,
    settings,
    sample: industry.sample,
    premium: style.premium ? { price: style.premium.price, currency: 'INR' } : null,
  };
}

/**
 * Each industry's hand-picked lead designs, in order. The first is free and is the default for
 * new stores in that industry. Every other active style follows them (see THEME_TEMPLATES).
 */
const FEATURED: { readonly [K in ThemeIndustryId]: readonly ThemeStyleId[] } = {
  fashion: [
    'slideshow',
    'float',
    'panorama',
    'collage',
    'swiss',
    'lookbook',
    'luxe',
    'marquee',
    'atelier',
  ],
  electronics: [
    'catalog',
    'launch',
    'rail',
    'swiss',
    'ticker',
    'spotlight',
    'mono',
    'stack',
    'cinema',
  ],
  beauty: ['glow', 'float', 'arch', 'bento', 'circles', 'vitrine', 'wave', 'luxe', 'gallery'],
  home: [
    'showroom',
    'promo',
    'panorama',
    'bento',
    'collage',
    'mosaic',
    'cascade',
    'vitrine',
    'studio',
  ],
  food: ['board', 'market', 'circles', 'poster', 'pop', 'wave', 'cascade', 'marquee'],
  jewelry: ['slideshow', 'panorama', 'arch', 'float', 'luxe', 'vitrine', 'spotlight', 'atelier'],
  sports: ['glow', 'poster', 'ticker', 'launch', 'rail', 'stack', 'marquee', 'cinema'],
  kids: ['board', 'pop', 'bento', 'colorblock', 'glow', 'wave', 'mosaic', 'lookbook'],
  books: ['promo', 'collage', 'swiss', 'colorblock', 'catalog', 'lookbook', 'mono', 'magazine'],
  pets: ['board', 'circles', 'market', 'pop', 'showroom', 'cascade', 'mosaic', 'stack'],
  wellness: ['slideshow', 'showroom', 'promo', 'arch', 'rail', 'spotlight', 'mono', 'gallery'],
  art: ['poster', 'launch', 'colorblock', 'ticker', 'market', 'catalog', 'studio', 'magazine'],
};

/** Styles added most recently, badged "New" in the template store. */
export const NEW_STYLES: readonly ThemeStyleId[] = [
  'glow',
  'board',
  'slideshow',
  'promo',
  'circles',
  'launch',
  'float',
  'colorblock',
  'panorama',
  'collage',
];

/**
 * Plain early styles kept only so stores that still use them render; no longer offered as
 * templates.
 */
export const RETIRED_STYLES: readonly ThemeStyleId[] = [
  'minimal',
  'classic',
  'split',
  'fullbleed',
  'banner',
  'duo',
  'noir',
  'editorial',
  'bold',
  'fresh',
];

/** An industry's styles in catalog order: its featured designs, then every other active style. */
function catalogStyles(industry: ThemeIndustryId): ThemeStyleId[] {
  const featured = FEATURED[industry];
  const others = THEME_STYLES.map((s) => s.id as ThemeStyleId).filter(
    (id) => !featured.includes(id) && !RETIRED_STYLES.includes(id),
  );
  return [...featured, ...others];
}

/**
 * Every template: each industry in every active style. Grouped by industry; within one, free
 * before paid, featured designs first.
 */
export const THEME_TEMPLATES: readonly ThemeTemplate[] = THEME_INDUSTRIES.flatMap((industry) =>
  catalogStyles(industry.id).map((styleId) => {
    const index = THEME_STYLES.findIndex((s) => s.id === styleId);
    return buildTemplate(industry, THEME_STYLES[index]!, index);
  }),
).sort(
  (a, b) =>
    THEME_INDUSTRIES.findIndex((i) => i.id === a.industry) -
      THEME_INDUSTRIES.findIndex((i) => i.id === b.industry) ||
    (a.premium?.price ?? 0) - (b.premium?.price ?? 0),
);

const BY_ID = new Map(THEME_TEMPLATES.map((t) => [t.id, t]));

export function findThemeTemplate(id: string): ThemeTemplate | undefined {
  return BY_ID.get(id);
}

/** Paid styles (each covers all industries), in catalog order. */
export const PREMIUM_STYLES = THEME_STYLES.filter(
  (s): s is Extract<(typeof THEME_STYLES)[number], { premium: { price: number } }> =>
    'premium' in s,
);
export type PremiumStyleId = (typeof PREMIUM_STYLES)[number]['id'];

/** The lowest premium price in paise, for "from ₹…" copy. */
export const PREMIUM_FROM_PRICE = Math.min(...PREMIUM_STYLES.map((s) => s.premium.price));

/** Templates any store can apply without buying anything. */
export const FREE_TEMPLATE_COUNT = THEME_TEMPLATES.filter((t) => t.premium === null).length;
/** Paid templates (premium styles x industries). */
export const PREMIUM_TEMPLATE_COUNT = THEME_TEMPLATES.length - FREE_TEMPLATE_COUNT;

/** The premium style a template id or `settings.template` value belongs to, if it is paid. */
export function premiumStyleOf(templateId: string): PremiumStyleId | null {
  const style = PREMIUM_STYLES.find((s) => templateId.endsWith(`-${s.id}`));
  return style ? style.id : null;
}

/** The template a new store in this industry starts with. */
export function defaultTemplateFor(industry: string): ThemeTemplate | undefined {
  const first = (FEATURED as Record<string, readonly string[] | undefined>)[industry]?.[0];
  return first ? findThemeTemplate(`${industry}-${first}`) : undefined;
}

/** The look a template controls; everything else (sections, words, links) stays the merchant's. */
const DESIGN_FIELDS = [
  'template',
  'brandColor',
  'accentColor',
  'backgroundColor',
  'surfaceColor',
  'textColor',
  'font',
  'headingFont',
  'headingCase',
  'radius',
  'buttonStyle',
  'headerStyle',
  'cardStyle',
  'imageRatio',
  'gridColumns',
  'density',
  'footerStyle',
] as const satisfies readonly (keyof ThemeSettings)[];

/** Template copy used only where the merchant has not written their own. */
const COPY_FIELDS = ['heroSubtitle', 'heroCta', 'featuredTitle'] as const;

function isTemplateCopy(field: (typeof COPY_FIELDS)[number], value: string): boolean {
  return THEME_INDUSTRIES.some((industry) => industry.copy[field] === value);
}

/** The theme a store gets when it applies `template` over its current settings. */
export function applyThemeTemplate(
  template: ThemeTemplate,
  current: ThemeSettings,
): { preset: ThemePreset; settings: ThemeSettings } {
  const settings: ThemeSettings = { ...current };
  for (const field of DESIGN_FIELDS) {
    (settings as Record<string, unknown>)[field] = template.settings[field];
  }
  for (const field of COPY_FIELDS) {
    // Text that came from a template is not the merchant's own words, so it follows the new one.
    if (!current[field] || isTemplateCopy(field, current[field])) {
      settings[field] = template.settings[field];
    }
  }
  return { preset: template.preset, settings };
}

/**
 * Storefront query parameter that previews a template without saving it, e.g.
 * `/?theme_preview=fashion-bold` (`off` ends the preview). Only catalog ids are honoured.
 */
export const THEME_PREVIEW_PARAM = 'theme_preview';
