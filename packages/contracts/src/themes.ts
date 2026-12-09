import { type SectionDesign, type ThemeBlock, themeBlockSchema } from './blocks.js';
import {
  type HomeSection,
  type HomeSlot,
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
  {
    id: 'ethnic',
    label: 'Ethnic wear & sarees',
    body: 'humanist',
    heading: 'serif',
    palettes: [
      p('#7f1d1d', '#b45309', '#fffbf5', '#fbefe3', '#2a1410'),
      p('#14532d', '#b45309', '#fdfcf7', '#f1efe3', '#1a2e1f'),
      p('#4a044e', '#db2777', '#fffafc', '#fbeef5', '#2e0a2f'),
    ],
    copy: {
      heroSubtitle: 'Handwoven sarees, kurtas and festive wear, made by artisans across India.',
      heroCta: 'Shop the edit',
      featuredTitle: 'New in ethnic',
    },
    sample: {
      heroTitle: 'Woven with tradition',
      announcement: 'Free shipping across India on orders over ₹1,499',
    },
    names: [
      'Banarasi',
      'Chanderi',
      'Kanjivaram',
      'Zari',
      'Ikat',
      'Bandhani',
      'Phulkari',
      'Paithani',
      'Chikan',
      'Jamdani',
      'Kalamkari',
      'Patola',
      'Mulmul',
      'Angrakha',
      'Dupatta',
      'Kurti',
      'Lehenga',
      'Anarkali',
      'Mirror Work',
      'Gota',
      'Ajrakh',
      'Tussar',
      'Leheriya',
      'Sozni',
    ],
  },
  {
    id: 'footwear',
    label: 'Footwear & bags',
    body: 'geometric',
    heading: 'condensed',
    palettes: [
      p('#111827', '#ea580c', '#ffffff', '#f3f4f6', '#111827'),
      p('#1f2937', '#0d9488', '#fafaf9', '#efeeea', '#1c1917'),
      p('#0c4a6e', '#e11d48', '#ffffff', '#f0f7fb', '#0b2537'),
    ],
    copy: {
      heroSubtitle: 'Sneakers, sandals and everyday bags, built for comfort and made to keep up.',
      heroCta: 'Find your pair',
      featuredTitle: 'Fresh drops',
    },
    sample: { heroTitle: 'Every step, sorted', announcement: 'Easy size exchanges within 15 days' },
    names: [
      'Stepwell',
      'Sole',
      'Lace',
      'Heel',
      'Loafer',
      'Kolhapuri',
      'Mojari',
      'Trek',
      'Strap',
      'Buckle',
      'Tote',
      'Satchel',
      'Duffel',
      'Suede',
      'Insole',
      'Pace',
      'Gait',
      'Footnote',
      'Cobbler',
      'Sling',
      'Clog',
      'Saddle',
      'Brogue',
      'Espadrille',
    ],
  },
  {
    id: 'gifts',
    label: 'Gifts & festive',
    body: 'rounded',
    heading: 'serif',
    palettes: [
      p('#831843', '#ca8a04', '#fffbfb', '#fcf0f3', '#2b0d1a'),
      p('#7c2d12', '#15803d', '#fffdf7', '#f7efe1', '#2a160b'),
      p('#1e3a8a', '#d97706', '#ffffff', '#eff3fb', '#0f1d40'),
    ],
    copy: {
      heroSubtitle:
        'Hampers, keepsakes and festive gifts, wrapped with care and delivered on time.',
      heroCta: 'Find a gift',
      featuredTitle: 'Gifts they will love',
    },
    sample: { heroTitle: 'Made to be given', announcement: 'Free gift wrap on every order' },
    names: [
      'Hamper',
      'Ribbon',
      'Diya',
      'Rangoli',
      'Keepsake',
      'Toran',
      'Mithai',
      'Wrap',
      'Bouquet',
      'Confetti',
      'Lantern',
      'Marigold',
      'Petal',
      'Tinsel',
      'Garland',
      'Sparkle',
      'Treasure',
      'Token',
      'Bow',
      'Festoon',
      'Cherish',
      'Thali',
      'Kumkum',
      'Utsav',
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
  {
    id: 'festive',
    label: 'Festive',
    description:
      'An ornate festive frame: a scalloped arch photo, a centered serif headline, a motif border and gold accents',
    preset: 'classic',
    palette: 0,
    headingFont: 'serif',
    premium: { price: 89_900 },
    tokens: {
      headerStyle: 'centered',
      cardStyle: 'framed',
      radius: 'large',
      buttonStyle: 'solid',
      imageRatio: 'portrait',
      gridColumns: 4,
      density: 'comfortable',
      footerStyle: 'dark',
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
    label: 'Rich layouts',
    description: 'Unique compositions with depth, motion and layered photos',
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
    id: 'festive',
    label: 'Festive & Indian',
    description: 'Ornate frames, warm golds and serif type for festive and ethnic stores',
    styles: ['festive'],
    sample: 'ethnic-festive',
  },
  {
    id: 'premium',
    label: 'Signature',
    description: 'Our most elaborate designs, each a complete look',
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
  /**
   * Preview-only content: a placeholder headline and announcement, and sample blocks that show
   * how a homepage in this industry can look. Applying a template never adds them to a store.
   */
  sample: { heroTitle: string; announcement: string; blocks: ThemeBlock[] };
  /** Paid templates only: one-time price in paise (INR) for the whole style, per store. */
  premium: { price: number; currency: 'INR' } | null;
}

// ── What sets templates apart beyond colors and fonts ──────────────────────────

type SectionLook = Partial<Record<HomeSection, Partial<SectionDesign>>>;

const band = (
  background: SectionDesign['background'],
  padding: SectionDesign['padding'] = 'lg',
  width: SectionDesign['width'] = 'contained',
): Partial<SectionDesign> => ({ background, padding, width });

const EDITORIAL_LOOK: SectionLook = {
  brandStory: band('surface'),
  newsletter: band('surface'),
};
const GRAPHIC_LOOK: SectionLook = {
  trustBar: band('dark', 'sm', 'full'),
  newsletter: band('accent', 'xl', 'full'),
};
const CATALOG_LOOK: SectionLook = {
  trustBar: band('surface', 'sm'),
  collections: { spacing: 'sm' },
  newsletter: band('dark'),
};
const DARK_LOOK: SectionLook = {
  trustBar: band('surface', 'sm'),
  newsletter: band('surface'),
};

/**
 * Each style's homepage rhythm: which built-in sections sit on a color band, how wide and how
 * airy. Together with the hero layout this is what makes two templates feel different.
 */
const STYLE_SECTIONS: Partial<Record<ThemeStyleId, SectionLook>> = {
  glow: EDITORIAL_LOOK,
  arch: { ...EDITORIAL_LOOK, featuredProducts: { spacing: 'lg' } },
  float: { newsletter: band('brand') },
  panorama: { ...EDITORIAL_LOOK, trustBar: band('surface', 'sm', 'full') },
  swiss: { trustBar: { spacing: 'sm' }, newsletter: band('dark', 'md') },
  luxe: EDITORIAL_LOOK,
  lookbook: { brandStory: band('surface', 'xl', 'full'), newsletter: band('surface') },
  atelier: { brandStory: band('dark', 'xl', 'full'), newsletter: band('surface') },
  gallery: { featuredProducts: { spacing: 'lg' }, newsletter: band('surface', 'xl') },
  magazine: { trustBar: band('dark', 'sm', 'full'), brandStory: band('surface', 'xl') },
  festive: {
    trustBar: band('brand', 'sm', 'full'),
    brandStory: band('surface'),
    newsletter: band('brand', 'xl'),
  },
  poster: GRAPHIC_LOOK,
  ticker: GRAPHIC_LOOK,
  colorblock: { ...GRAPHIC_LOOK, featuredProducts: band('surface', 'lg', 'full') },
  marquee: { ...GRAPHIC_LOOK, trustBar: band('brand', 'sm', 'full') },
  promo: CATALOG_LOOK,
  circles: { ...CATALOG_LOOK, newsletter: band('accent') },
  rail: CATALOG_LOOK,
  market: { ...CATALOG_LOOK, trustBar: band('accent', 'sm', 'full') },
  catalog: CATALOG_LOOK,
  board: { brandStory: band('surface'), newsletter: band('brand') },
  slideshow: { trustBar: band('surface', 'sm', 'full'), newsletter: band('surface') },
  collage: { newsletter: band('accent', 'lg') },
  bento: { featuredProducts: band('surface', 'md'), newsletter: band('brand') },
  showroom: { featuredProducts: { spacing: 'lg' }, newsletter: band('surface', 'xl') },
  pop: { trustBar: band('accent', 'sm', 'full'), newsletter: band('accent', 'xl') },
  launch: DARK_LOOK,
  spotlight: DARK_LOOK,
  mono: { ...DARK_LOOK, brandStory: band('surface', 'xl', 'full') },
  cinema: { ...DARK_LOOK, trustBar: band('surface', 'sm', 'full') },
  mosaic: { trustBar: band('dark', 'sm', 'full'), newsletter: band('brand') },
  vitrine: { newsletter: band('surface', 'xl') },
  cascade: { featuredProducts: band('surface', 'lg'), newsletter: band('brand') },
  wave: { newsletter: band('brand', 'xl', 'full') },
  stack: {
    trustBar: band('brand', 'sm', 'full'),
    featuredProducts: band('surface', 'lg', 'full'),
    brandStory: band('brand', 'lg', 'full'),
    newsletter: band('accent', 'lg', 'full'),
  },
  studio: { brandStory: band('accent'), newsletter: band('surface') },
};

type SampleBlock = Record<string, unknown> & { type: ThemeBlock['type'] };

const marquee = (...items: string[]): SampleBlock => ({
  type: 'marquee',
  items: items.map((text) => ({ text })),
  design: band('dark', 'sm', 'full'),
});
const steps = (title: string, ...items: [string, string][]): SampleBlock => ({
  type: 'steps',
  title,
  items: items.map(([t, text]) => ({ title: t, text })),
});
const features = (title: string, ...items: [string, string][]): SampleBlock => ({
  type: 'features',
  title,
  items: items.map(([t, text]) => ({ title: t, text })),
});
const quote = (text: string, author: string): SampleBlock => ({
  type: 'quote',
  text,
  author,
  design: band('surface'),
});

/** Preview-only sample blocks per industry: the first goes after the trust bar, the second
 * after the latest products. */
const SAMPLE_BLOCKS: Record<ThemeIndustryId, readonly [SampleBlock, SampleBlock]> = {
  fashion: [
    marquee('New season styles', 'Easy 7-day returns', 'Cash on delivery'),
    quote('The fit is perfect and the fabric feels even better in person.', 'Priya, Pune'),
  ],
  electronics: [
    marquee('Genuine products', 'Brand warranty', 'Fast delivery'),
    features(
      'Why shop with us',
      ['Brand warranty', 'Every product comes with the maker’s warranty.'],
      ['Checked before dispatch', 'Tested and sealed before it ships.'],
      ['Easy EMI', 'Pay in instalments on most cards.'],
    ),
  ],
  beauty: [
    steps(
      'Your three-step routine',
      ['Cleanse', 'A gentle wash that keeps skin soft.'],
      ['Treat', 'A serum for what your skin needs today.'],
      ['Protect', 'Moisturise and finish with sunscreen.'],
    ),
    quote('My skin has never felt this calm.', 'Ananya, Bengaluru'),
  ],
  home: [
    marquee('Handpicked for your home', 'Safe, sturdy packaging', 'Easy returns'),
    quote('Every piece arrived perfectly packed and looks even better at home.', 'Rohan, Delhi'),
  ],
  food: [
    steps(
      'How it works',
      ['Pick your groceries', 'Fresh produce, staples and treats.'],
      ['We pack them fresh', 'Chilled and sorted the same day.'],
      ['Delivered to your door', 'In a slot that suits you.'],
    ),
    marquee('Farm fresh', 'Same-day delivery', 'No preservatives'),
  ],
  jewelry: [
    quote('Delicate, beautifully finished and exactly as pictured.', 'Meera, Jaipur'),
    features(
      'Made to last',
      ['Hallmarked metals', 'Solid gold and sterling silver.'],
      ['Finished by hand', 'Polished and checked piece by piece.'],
      ['Gift ready', 'Every order arrives in a keepsake box.'],
    ),
  ],
  sports: [
    marquee('Built for performance', 'Free shipping over ₹999', 'Easy returns'),
    features(
      'Gear that keeps up',
      ['Tested outdoors', 'Made for real training, not just the shelf.'],
      ['Right size, first time', 'Clear size guides on every product.'],
      ['Easy exchanges', 'Swap sizes without the hassle.'],
    ),
  ],
  kids: [
    features(
      'Made for little ones',
      ['Safe materials', 'Non-toxic, child-friendly finishes.'],
      ['Right for their age', 'Every toy lists the ages it suits.'],
      ['Gift wrapping', 'Add a note and we wrap it for you.'],
    ),
    {
      type: 'faq',
      title: 'Parents ask',
      items: [
        {
          question: 'Are the toys safe for toddlers?',
          answer: 'Each product lists its age range.',
        },
        { question: 'Can I send it as a gift?', answer: 'Yes, add gift wrap at checkout.' },
      ],
    },
  ],
  books: [
    quote('A room without books is like a body without a soul.', 'Marcus Tullius Cicero'),
    features(
      'For every reader',
      ['Handpicked shelves', 'New releases and timeless classics.'],
      ['Carefully packed', 'Books arrive in mint condition.'],
      ['Gift a book', 'Add a note and we wrap it.'],
    ),
  ],
  pets: [
    steps(
      'Food plans in three steps',
      ['Tell us about your pet', 'Breed, age and what they love.'],
      ['We pick the right food', 'Portions that suit their needs.'],
      ['Delivered every month', 'Pause or change any time.'],
    ),
    quote('Our dog waits by the door for every delivery now.', 'Kabir, Mumbai'),
  ],
  wellness: [
    steps(
      'Start your ritual',
      ['Choose your goal', 'Sleep, energy, calm or focus.'],
      ['Try it for a month', 'Small daily habits that add up.'],
      ['Feel the difference', 'Adjust as you go.'],
    ),
    {
      type: 'faq',
      title: 'Good to know',
      items: [
        {
          question: 'Are your products vegetarian?',
          answer: 'Each product lists its ingredients.',
        },
        {
          question: 'How soon will I see results?',
          answer: 'It varies; most routines take weeks.',
        },
      ],
    },
  ],
  art: [
    quote('Art enables us to find ourselves and lose ourselves at the same time.', 'Thomas Merton'),
    steps(
      'Commission a piece',
      ['Share your idea', 'Tell us the size, colors and mood.'],
      ['See a sketch', 'Approve the draft before we paint.'],
      ['Receive your art', 'Framed, packed and delivered.'],
    ),
  ],
  ethnic: [
    marquee('Handwoven by artisans', 'Free shipping over ₹1,499', 'Easy 7-day returns'),
    features(
      'Made the traditional way',
      ['Pure fabrics', 'Silk, cotton and linen, true to the weave.'],
      ['Artisan made', 'Woven and embroidered by hand.'],
      ['Ready to wear', 'Blouse stitching and fall-pico on request.'],
    ),
  ],
  footwear: [
    marquee('Free size exchange', 'Cash on delivery', 'Fresh drops every week'),
    features(
      'Comfort, sorted',
      ['Cushioned soles', 'All-day comfort, from the first wear.'],
      ['True to size', 'A size chart on every pair.'],
      ['Easy exchanges', 'Wrong size? Swap it within 15 days.'],
    ),
  ],
  gifts: [
    steps(
      'Gifting made easy',
      ['Choose a gift', 'Hampers, keepsakes and festive boxes.'],
      ['Add a message', 'We print your note on a card.'],
      ['We wrap and deliver', 'On the date you pick.'],
    ),
    marquee('Free gift wrap', 'Personal message card', 'Delivery on your date'),
  ],
};

function sampleBlocks(industry: ThemeIndustryId): ThemeBlock[] {
  return SAMPLE_BLOCKS[industry].map((block, i) =>
    themeBlockSchema.parse({ ...block, id: `b-sample0${i + 1}` }),
  );
}

/**
 * Settings for previewing a template on a store: its sample blocks are shown only when the
 * store has no blocks of its own, placed after the trust bar and after the latest products.
 */
export function withSampleBlocks(settings: ThemeSettings, template: ThemeTemplate): ThemeSettings {
  if (settings.blocks.length > 0) return settings;
  const [first, second] = template.sample.blocks;
  const order: HomeSlot[] = [];
  for (const id of settings.sectionOrder) {
    order.push(id);
    if (id === 'trustBar' && first) order.push(first.id as HomeSlot);
    if (id === 'featuredProducts' && second) order.push(second.id as HomeSlot);
  }
  return { ...settings, blocks: template.sample.blocks, sectionOrder: order };
}

/** Folder of preview photos for an industry (newer industries borrow a close match). */
export function templateMediaFolder(industry: string): string {
  return TEMPLATE_MEDIA[industry] ?? industry;
}
const TEMPLATE_MEDIA: Record<string, string> = {
  ethnic: 'fashion',
  footwear: 'sports',
  gifts: 'home',
};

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

function buildTemplate(
  industry: Industry,
  style: Style,
  index: number,
  free: boolean,
): ThemeTemplate {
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
    sectionStyles: STYLE_SECTIONS[style.id as ThemeStyleId] ?? {},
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
    sample: { ...industry.sample, blocks: sampleBlocks(industry.id as ThemeIndustryId) },
    premium: free ? null : { price: stylePrice(style.id as ThemeStyleId), currency: 'INR' },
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
  ethnic: ['festive', 'slideshow', 'arch', 'panorama', 'luxe', 'lookbook', 'glow', 'atelier'],
  footwear: ['launch', 'rail', 'poster', 'float', 'ticker', 'spotlight', 'stack', 'marquee'],
  gifts: ['circles', 'festive', 'board', 'pop', 'promo', 'bento', 'cascade', 'wave'],
};

/** Styles added most recently, badged "New" in the template store. */
export const NEW_STYLES: readonly ThemeStyleId[] = [
  'festive',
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
const RETIRED_STYLE_IDS = [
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
] as const satisfies readonly ThemeStyleId[];
export const RETIRED_STYLES: readonly ThemeStyleId[] = RETIRED_STYLE_IDS;

/**
 * Style and industry pairs left out of the catalog because the design works against the
 * products: dark, dramatic or loud layouts for kids, pets and calm wellness stores, poster
 * type for fine jewelry, and so on. 15 industries x 36 styles - these 10 = 530 templates.
 */
export const EXCLUDED_TEMPLATES: readonly string[] = [
  'kids-launch',
  'kids-cinema',
  'kids-mono',
  'pets-launch',
  'pets-cinema',
  'wellness-ticker',
  'jewelry-poster',
  'jewelry-ticker',
  'books-launch',
  'food-mono',
];

/** An industry's styles in catalog order: its featured designs, then every other active style. */
function catalogStyles(industry: ThemeIndustryId): ThemeStyleId[] {
  const featured = FEATURED[industry];
  const others = THEME_STYLES.map((s) => s.id).filter(
    (id) => !featured.includes(id) && !RETIRED_STYLES.includes(id),
  );
  return [...featured, ...others].filter((id) => !EXCLUDED_TEMPLATES.includes(`${industry}-${id}`));
}

/**
 * The free templates: each industry's lead design (also the default for new stores in that
 * industry). Every other template is paid; buying a style unlocks it in every industry.
 */
export const FREE_TEMPLATE_IDS: readonly string[] = THEME_INDUSTRIES.map(
  (industry) => `${industry.id}-${FEATURED[industry.id][0]}`,
);

/**
 * One-time prices (paise, INR) for styles that were free before every template but the 15
 * industry defaults became paid. Richer layouts cost more; signature styles keep their price.
 */
const ESSENTIAL_PRICES: Partial<Record<ThemeStyleId, number>> = {
  catalog: 29_900,
  market: 29_900,
  poster: 29_900,
  rail: 29_900,
  showroom: 29_900,
  arch: 29_900,
  ticker: 29_900,
  pop: 29_900,
  swiss: 29_900,
  bento: 29_900,
  slideshow: 39_900,
  promo: 39_900,
  circles: 39_900,
  launch: 39_900,
  float: 39_900,
  colorblock: 39_900,
  panorama: 39_900,
  collage: 39_900,
  glow: 39_900,
  board: 39_900,
};

/** A style's one-time price in paise. */
function stylePrice(id: ThemeStyleId): number {
  const style = THEME_STYLES.find((s) => s.id === id) as Style | undefined;
  return style?.premium?.price ?? ESSENTIAL_PRICES[id] ?? 29_900;
}

/**
 * Every template: each industry in every active style that suits it. Grouped by industry; within
 * one, the free design first, then featured designs, then the rest.
 */
export const THEME_TEMPLATES: readonly ThemeTemplate[] = THEME_INDUSTRIES.flatMap((industry) =>
  catalogStyles(industry.id).map((styleId) => {
    const index = THEME_STYLES.findIndex((s) => s.id === styleId);
    const id = `${industry.id}-${styleId}`;
    return buildTemplate(industry, THEME_STYLES[index]!, index, FREE_TEMPLATE_IDS.includes(id));
  }),
).sort(
  (a, b) =>
    THEME_INDUSTRIES.findIndex((i) => i.id === a.industry) -
      THEME_INDUSTRIES.findIndex((i) => i.id === b.industry) ||
    (a.premium ? 1 : 0) - (b.premium ? 1 : 0),
);

const BY_ID = new Map(THEME_TEMPLATES.map((t) => [t.id, t]));

export function findThemeTemplate(id: string): ThemeTemplate | undefined {
  return BY_ID.get(id);
}

/** Paid styles (each covers all industries), in catalog order. */
export const PREMIUM_STYLES = THEME_STYLES.filter(
  (s) => !(RETIRED_STYLES as readonly string[]).includes(s.id),
).map((s) => ({
  id: s.id as ActiveStyleId,
  label: s.label,
  description: s.description,
  premium: { price: stylePrice(s.id) },
}));
type ActiveStyleId = Exclude<ThemeStyleId, (typeof RETIRED_STYLE_IDS)[number]>;
export type PremiumStyleId = ActiveStyleId;

/** The lowest style price in paise, for "from ₹…" copy. */
export const PREMIUM_FROM_PRICE = Math.min(...PREMIUM_STYLES.map((s) => s.premium.price));

/** Templates any store can apply without buying anything. */
export const FREE_TEMPLATE_COUNT = THEME_TEMPLATES.filter((t) => t.premium === null).length;
/** Paid templates. */
export const PREMIUM_TEMPLATE_COUNT = THEME_TEMPLATES.length - FREE_TEMPLATE_COUNT;

/**
 * The style a template id or `settings.template` value needs bought, or null when it is free
 * (an industry's free design, or a retired style kept only for old stores).
 */
export function premiumStyleOf(templateId: string): PremiumStyleId | null {
  if (FREE_TEMPLATE_IDS.includes(templateId)) return null;
  const style = PREMIUM_STYLES.find((s) => templateId.endsWith(`-${s.id}`));
  return style ? style.id : null;
}

/** Industry part of a `settings.template` value (e.g. "fashion" for "fashion-glow"). */
function templateIndustry(template: string): string {
  const cut = template.lastIndexOf('-');
  return cut > 0 ? template.slice(0, cut) : '';
}

/** The design style whose hero the storefront shows: the picked hero layout, else the template's. */
export function heroStyleOf(settings: Pick<ThemeSettings, 'template' | 'heroLayout'>): string {
  if (settings.heroLayout && THEME_STYLES.some((s) => s.id === settings.heroLayout)) {
    return settings.heroLayout;
  }
  return settings.template.split('-').pop() ?? '';
}

/**
 * The template id whose ownership a picked hero layout needs (the same style in the store's
 * industry), or null when no hero layout is picked. Pass it to the same check as templates.
 */
export function heroLayoutTemplateRef(
  settings: Pick<ThemeSettings, 'template' | 'heroLayout'>,
): string | null {
  if (!settings.heroLayout) return null;
  const industry = templateIndustry(settings.template) || THEME_INDUSTRIES[0]!.id;
  return `${industry}-${settings.heroLayout}`;
}

/** Whether a hero layout costs money for a store on `template` (before ownership is checked). */
export function isPaidHeroLayout(template: string, styleId: string): boolean {
  if (!styleId) return false;
  const industry = templateIndustry(template) || THEME_INDUSTRIES[0]!.id;
  return premiumStyleOf(`${industry}-${styleId}`) !== null;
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
  'sectionStyles',
  // A new template brings its own hero; a hero layout picked for the old one is dropped.
  'heroLayout',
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
