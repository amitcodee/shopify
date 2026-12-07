import { z } from 'zod';
import { videoEmbedUrl } from './products.js';

/**
 * Content blocks a merchant adds to the homepage in the theme editor (like a block editor):
 * any number, in any order among the built-in sections. Data-only like the rest of the theme:
 * plain text, enums, uploaded image links and checked links; never HTML.
 */
export const BLOCK_TYPES = [
  'heading',
  'text',
  'image',
  'imageText',
  'banner',
  'button',
  'features',
  'testimonials',
  'faq',
  'video',
  'spacer',
  'slideshow',
  'gallery',
  'columns',
  'collection',
  'logos',
  'stats',
  'quote',
  'countdown',
  'marquee',
  'steps',
  'productTabs',
  'collectionList',
  'reviews',
  'cta',
  'videoGrid',
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

/** Block ids look like `b-1a2b3c4d`, so they never clash with section names. */
export const BLOCK_ID = /^b-[a-z0-9]{8}$/;
export type BlockId = `b-${string}`;
export const isBlockId = (id: string): id is BlockId => BLOCK_ID.test(id);

const id = z.string().regex(BLOCK_ID);
const text = (max: number, fallback = '') => z.string().trim().max(max).default(fallback);
const align = z.enum(['left', 'center']).default('left');

/** A link inside the store (`/collections/all`) or a full https:// address. */
export const blockLink = z
  .string()
  .trim()
  .max(300)
  .refine(
    (v) => v === '' || /^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(v),
    'Use a store path like /collections/all or a full https:// link',
  )
  .default('');

const image = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https?:\/\/[^\s]+$/i.test(v), 'Upload an image')
  .default('');

/** A YouTube link (watch, youtu.be, shorts or embed). */
export const youtubeLink = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === '' || youtubeId(v) !== null, 'Paste a YouTube link, e.g. https://youtu.be/…')
  .default('');

/** The video id of a YouTube link, or null. */
export function youtubeId(url: string): string | null {
  const match =
    /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$/.exec(
      url.trim(),
    );
  return match ? match[1]! : null;
}

// ── Section style ───────────────────────────────────────────────────────────────

/** Backgrounds a block or homepage section can sit on. Theme colors follow the theme. */
export const SECTION_BACKGROUNDS = [
  'none',
  'surface',
  'brand',
  'accent',
  'dark',
  'light',
  'custom',
] as const;
export const SECTION_PADDINGS = ['none', 'sm', 'md', 'lg', 'xl'] as const;

/**
 * How a block or built-in homepage section looks around its content: background color or image
 * (with a darkening overlay), inner spacing, width, text color and on which screens it shows.
 * Every field defaults to "as before", so content saved before this existed looks the same.
 */
const hexOrEmpty = z
  .string()
  .regex(/^(#[0-9a-fA-F]{6})?$/, 'Use a hex color like #1f2937')
  .default('');
const step = z.enum(['none', 'sm', 'md', 'lg']);

export const sectionDesignSchema = z.strictObject({
  background: z.enum(SECTION_BACKGROUNDS).default('none'),
  /** Used when `background` is `custom`. */
  color: hexOrEmpty,
  imageUrl: image,
  /** How much the background image is darkened, in percent. */
  overlay: z.number().int().min(0).max(90).default(40),
  textColor: z.enum(['auto', 'light', 'dark', 'custom']).default('auto'),
  /** Used when `textColor` is `custom`. */
  textHex: hexOrEmpty,
  /** Space inside: `md` is automatic (medium inside a band or border, none without). */
  padding: z.enum(SECTION_PADDINGS).default('md'),
  /** Space before the section. */
  spaceAbove: step.default('none'),
  /** Space after the section. */
  spacing: step.default('md'),
  /** In the page column, a narrow reading column, or edge to edge across the screen. */
  width: z.enum(['narrow', 'contained', 'full']).default('contained'),
  /** Edge to edge: content lines up with the page (`page`) or reaches the screen sides. */
  gutter: z.enum(['page', 'none', 'sm', 'md', 'lg']).default('page'),
  border: z.enum(['none', 'top', 'bottom', 'both', 'box']).default('none'),
  /** Empty: a soft line in the text color. */
  borderColor: hexOrEmpty,
  borderWidth: z.enum(['1', '2', '4']).default('1'),
  /** `auto`: rounded like the theme inside the page, square edge to edge. */
  radius: z.enum(['auto', 'none', 'sm', 'md', 'lg', 'xl']).default('auto'),
  shadow: z.enum(['none', 'sm', 'lg']).default('none'),
  hideOn: z.enum(['none', 'mobile', 'desktop']).default('none'),
});
export type SectionDesign = z.output<typeof sectionDesignSchema>;
export const DEFAULT_SECTION_DESIGN: SectionDesign = sectionDesignSchema.parse({});
const design = sectionDesignSchema.prefault({});

/** True when the design changes nothing (the content renders exactly as without it). */
export function isPlainDesign(d: SectionDesign): boolean {
  return (
    d.background === 'none' &&
    !d.imageUrl &&
    d.textColor === 'auto' &&
    d.padding === 'md' &&
    d.spaceAbove === 'none' &&
    d.spacing === 'md' &&
    d.width === 'contained' &&
    d.border === 'none' &&
    d.shadow === 'none' &&
    d.hideOn === 'none'
  );
}

/** A collection handle picked in the editor; empty means "newest products" or "all". */
const collectionHandle = z
  .string()
  .trim()
  .max(120)
  .regex(/^[a-z0-9-]*$/, 'Pick a collection')
  .default('');

/** A YouTube or Vimeo link. */
export const anyVideoLink = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === '' || videoEmbedUrl(v) !== null, 'Paste a YouTube or Vimeo link')
  .default('');

const columnsOf = (fallback: '2' | '3' | '4') => z.enum(['2', '3', '4']).default(fallback);
const ratio = z.enum(['square', 'portrait', 'landscape', 'natural']).default('square');

/** A start or end time for countdowns: an ISO date-time, or empty. */
const dateTime = z
  .string()
  .trim()
  .max(40)
  .refine((v) => v === '' || !Number.isNaN(Date.parse(v)), 'Pick a date and time')
  .default('');

const baseBlocks = [
  z.strictObject({
    id,
    design,
    type: z.literal('heading'),
    text: text(120, 'Your heading'),
    eyebrow: text(60),
    size: z.enum(['md', 'lg', 'xl']).default('lg'),
    align,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('text'),
    text: text(3000, 'Write something your shoppers should know.'),
    align,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('image'),
    imageUrl: image,
    alt: text(160),
    link: blockLink,
    width: z.enum(['contained', 'full']).default('contained'),
    caption: text(160),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('imageText'),
    imageUrl: image,
    eyebrow: text(60),
    title: text(120, 'Tell your story'),
    text: text(1000, 'Share what makes your products special.'),
    buttonLabel: text(30, 'Shop now'),
    buttonLink: blockLink,
    imageSide: z.enum(['left', 'right']).default('left'),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('banner'),
    imageUrl: image,
    title: text(120, 'Big news'),
    text: text(300, 'Add a short line about your offer.'),
    buttonLabel: text(30, 'Shop the offer'),
    buttonLink: blockLink,
    height: z.enum(['sm', 'md', 'lg']).default('md'),
    align: z.enum(['left', 'center']).default('center'),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('button'),
    label: text(30, 'Shop all'),
    link: blockLink,
    style: z.enum(['solid', 'accent', 'outline']).default('solid'),
    align,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('features'),
    title: text(80, 'Why shop with us'),
    items: z
      .array(z.strictObject({ title: text(60), text: text(240) }))
      .max(6)
      .default([]),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('testimonials'),
    title: text(80, 'What customers say'),
    layout: z.enum(['grid', 'slider']).default('grid'),
    items: z
      .array(z.strictObject({ quote: text(400), author: text(60) }))
      .max(6)
      .default([]),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('faq'),
    title: text(80, 'Questions & answers'),
    style: z.enum(['lines', 'boxed', 'columns']).default('lines'),
    openFirst: z.boolean().default(false),
    items: z
      .array(z.strictObject({ question: text(160), answer: text(1000) }))
      .max(15)
      .default([]),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('video'),
    url: youtubeLink,
    title: text(120),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('spacer'),
    size: z.enum(['sm', 'md', 'lg']).default('md'),
    divider: z.boolean().default(false),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('slideshow'),
    items: z
      .array(
        z.strictObject({
          imageUrl: image,
          title: text(120),
          text: text(300),
          buttonLabel: text(30),
          link: blockLink,
        }),
      )
      .max(8)
      .default([]),
    height: z.enum(['sm', 'md', 'lg']).default('md'),
    align: z.enum(['left', 'center']).default('center'),
    autoplay: z.boolean().default(true),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('gallery'),
    title: text(80),
    items: z
      .array(z.strictObject({ imageUrl: image, alt: text(160), link: blockLink }))
      .max(12)
      .default([]),
    columns: columnsOf('3'),
    ratio,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('columns'),
    title: text(80, 'Shop by category'),
    text: text(300),
    items: z
      .array(
        z.strictObject({
          imageUrl: image,
          title: text(80),
          text: text(300),
          buttonLabel: text(30),
          link: blockLink,
        }),
      )
      .max(6)
      .default([]),
    columns: columnsOf('3'),
    ratio,
    align,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('collection'),
    title: text(80),
    /** A collection handle; empty shows the newest products. */
    handle: z
      .string()
      .trim()
      .max(120)
      .regex(/^[a-z0-9-]*$/, 'Pick a collection')
      .default(''),
    limit: z.enum(['4', '8', '12']).default('8'),
    layout: z.enum(['grid', 'carousel', 'spotlight', 'list']).default('grid'),
    buttonLabel: text(30, 'View all'),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('logos'),
    title: text(80, 'As featured in'),
    items: z
      .array(z.strictObject({ imageUrl: image, alt: text(80), link: blockLink }))
      .max(12)
      .default([]),
    grayscale: z.boolean().default(true),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('stats'),
    title: text(80),
    items: z
      .array(z.strictObject({ value: text(20), label: text(80) }))
      .max(6)
      .default([]),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('quote'),
    text: text(600, 'The best purchase I made this year.'),
    author: text(60),
    role: text(80),
    imageUrl: image,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('countdown'),
    title: text(120, 'Sale ends soon'),
    text: text(300),
    endsAt: dateTime,
    buttonLabel: text(30, 'Shop the sale'),
    buttonLink: blockLink,
    /** Shown once the time has passed; empty hides the block then. */
    expiredText: text(120),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('marquee'),
    items: z
      .array(z.strictObject({ text: text(80) }))
      .max(10)
      .default([]),
    speed: z.enum(['slow', 'normal', 'fast']).default('normal'),
    link: blockLink,
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('steps'),
    title: text(80, 'How it works'),
    items: z
      .array(z.strictObject({ title: text(60), text: text(240) }))
      .max(6)
      .default([]),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('productTabs'),
    title: text(80, 'Shop our favourites'),
    tabs: z
      .array(z.strictObject({ label: text(30), handle: collectionHandle }))
      .max(5)
      .default([]),
    limit: z.enum(['4', '8']).default('4'),
    layout: z.enum(['grid', 'carousel']).default('grid'),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('collectionList'),
    title: text(80, 'Shop by collection'),
    /** Collections to show, in order; empty shows every published collection. */
    items: z
      .array(z.strictObject({ handle: collectionHandle }))
      .max(12)
      .default([]),
    layout: z.enum(['grid', 'slider', 'circles', 'overlay', 'mosaic']).default('grid'),
    columns: columnsOf('4'),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('reviews'),
    title: text(80, 'Loved by our customers'),
    limit: z.enum(['3', '6', '9']).default('6'),
    minRating: z.enum(['4', '5']).default('4'),
    layout: z.enum(['grid', 'slider']).default('grid'),
    showProduct: z.boolean().default(true),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('cta'),
    eyebrow: text(60),
    title: text(120, 'Ready to find your favourite?'),
    text: text(300, 'New pieces land every week.'),
    imageUrl: image,
    buttonLabel: text(30, 'Shop now'),
    buttonLink: blockLink,
    secondLabel: text(30),
    secondLink: blockLink,
    layout: z.enum(['centered', 'split', 'boxed', 'inline']).default('boxed'),
  }),
  z.strictObject({
    id,
    design,
    type: z.literal('videoGrid'),
    title: text(80),
    items: z
      .array(z.strictObject({ url: anyVideoLink, title: text(120) }))
      .max(9)
      .default([]),
    columns: z.enum(['2', '3']).default('3'),
  }),
] as const;

/** Blocks; every one carries the same `design` settings next to its own. */
export const themeBlockSchema = z.discriminatedUnion('type', baseBlocks);
export type ThemeBlock = z.output<typeof themeBlockSchema>;
export type ThemeBlockOf<T extends BlockType> = Extract<ThemeBlock, { type: T }>;

export const MAX_BLOCKS = 30;

/** Starter content for a newly inserted block, so it looks finished before any edit. */
export function newBlock(type: BlockType, blockId: BlockId): ThemeBlock {
  const starters: Partial<Record<BlockType, Record<string, unknown>>> = {
    features: {
      items: [
        { title: 'Free shipping', text: 'On every order above ₹999.' },
        { title: 'Easy returns', text: 'Changed your mind? Return within 7 days.' },
        { title: 'Secure payments', text: 'UPI, cards and cash on delivery.' },
      ],
    },
    testimonials: {
      items: [
        { quote: 'Loved the quality, and it arrived in two days.', author: 'Priya, Pune' },
        { quote: 'Great service. I have already ordered again.', author: 'Rahul, Delhi' },
      ],
    },
    faq: {
      items: [
        { question: 'How long does delivery take?', answer: '2–5 working days in most cities.' },
        { question: 'Can I pay cash on delivery?', answer: 'Yes, on orders across India.' },
      ],
    },
    slideshow: {
      items: [
        {
          title: 'New season, new colors',
          text: 'Fresh arrivals picked for you.',
          buttonLabel: 'Shop now',
          link: '/collections/all',
        },
        {
          title: 'Free shipping over ₹999',
          text: 'Across India, on every order.',
          buttonLabel: 'Start shopping',
          link: '/collections/all',
        },
      ],
    },
    gallery: { items: [{}, {}, {}] },
    columns: {
      items: [
        { title: 'New arrivals', buttonLabel: 'Shop', link: '/collections/all' },
        { title: 'Best sellers', buttonLabel: 'Shop', link: '/collections/all' },
        { title: 'On sale', buttonLabel: 'Shop', link: '/collections/all' },
      ],
    },
    stats: {
      items: [
        { value: '10,000+', label: 'Happy customers' },
        { value: '4.8★', label: 'Average rating' },
        { value: '48 hrs', label: 'Dispatch time' },
      ],
    },
    steps: {
      items: [
        { title: 'Pick your favourites', text: 'Browse the collection and add to cart.' },
        { title: 'Pay your way', text: 'UPI, cards or cash on delivery.' },
        { title: 'Delivered to you', text: 'Tracked shipping to your door.' },
      ],
    },
    countdown: {
      endsAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
      buttonLink: '/collections/all',
      design: { background: 'brand', padding: 'lg' },
    },
    marquee: {
      items: [
        { text: 'Free shipping over ₹999' },
        { text: 'Easy 7-day returns' },
        { text: 'Cash on delivery' },
      ],
      design: { background: 'dark', padding: 'sm', width: 'full', spacing: 'md' },
    },
    quote: { author: 'Priya, Pune', design: { background: 'surface', padding: 'lg' } },
    productTabs: {
      tabs: [
        { label: 'New in', handle: '' },
        { label: 'Bestsellers', handle: '' },
      ],
    },
    cta: { buttonLink: '/collections/all', design: { background: 'surface', padding: 'lg' } },
    videoGrid: { items: [{}, {}, {}] },
    button: { link: '/collections/all' },
    imageText: { buttonLink: '/collections/all' },
    banner: { buttonLink: '/collections/all' },
  };
  return themeBlockSchema.parse({ id: blockId, type, ...starters[type] });
}
