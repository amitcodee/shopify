import { z } from 'zod';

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

export const themeBlockSchema = z.discriminatedUnion('type', [
  z.strictObject({
    id,
    type: z.literal('heading'),
    text: text(120, 'Your heading'),
    eyebrow: text(60),
    size: z.enum(['md', 'lg', 'xl']).default('lg'),
    align,
  }),
  z.strictObject({
    id,
    type: z.literal('text'),
    text: text(3000, 'Write something your shoppers should know.'),
    align,
  }),
  z.strictObject({
    id,
    type: z.literal('image'),
    imageUrl: image,
    alt: text(160),
    link: blockLink,
    width: z.enum(['contained', 'full']).default('contained'),
    caption: text(160),
  }),
  z.strictObject({
    id,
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
    type: z.literal('button'),
    label: text(30, 'Shop all'),
    link: blockLink,
    style: z.enum(['solid', 'accent', 'outline']).default('solid'),
    align,
  }),
  z.strictObject({
    id,
    type: z.literal('features'),
    title: text(80, 'Why shop with us'),
    items: z
      .array(z.strictObject({ title: text(60), text: text(240) }))
      .max(6)
      .default([]),
  }),
  z.strictObject({
    id,
    type: z.literal('testimonials'),
    title: text(80, 'What customers say'),
    items: z
      .array(z.strictObject({ quote: text(400), author: text(60) }))
      .max(6)
      .default([]),
  }),
  z.strictObject({
    id,
    type: z.literal('faq'),
    title: text(80, 'Questions & answers'),
    items: z
      .array(z.strictObject({ question: text(160), answer: text(1000) }))
      .max(15)
      .default([]),
  }),
  z.strictObject({
    id,
    type: z.literal('video'),
    url: youtubeLink,
    title: text(120),
  }),
  z.strictObject({
    id,
    type: z.literal('spacer'),
    size: z.enum(['sm', 'md', 'lg']).default('md'),
    divider: z.boolean().default(false),
  }),
]);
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
    button: { link: '/collections/all' },
    imageText: { buttonLink: '/collections/all' },
    banner: { buttonLink: '/collections/all' },
  };
  return themeBlockSchema.parse({ id: blockId, type, ...starters[type] });
}
