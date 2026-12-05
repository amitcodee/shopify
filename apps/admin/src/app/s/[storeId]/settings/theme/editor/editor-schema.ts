import type { BlockType, HomeSection, ThemeBlock, ThemeSettings } from '@repo/contracts';
import type { IconName } from '@/components/icons';
import {
  BUTTON_OPTIONS,
  CARD_OPTIONS,
  CART_STYLE_OPTIONS,
  COLUMN_OPTIONS,
  DENSITY_OPTIONS,
  FONT_OPTIONS,
  FOOTER_OPTIONS,
  HEADER_OPTIONS,
  HEADING_CASE_OPTIONS,
  IMAGE_RATIO_OPTIONS,
  MOTION_OPTIONS,
  PRESET_OPTIONS,
  RADIUS_OPTIONS,
} from '@/lib/theme-options';

/** Keys of theme settings by value type, so each control only binds to matching fields. */
type KeysOf<V> = {
  [K in keyof ThemeSettings]: ThemeSettings[K] extends V ? K : never;
}[keyof ThemeSettings];

export type EditorField =
  | { type: 'text'; key: KeysOf<string>; label: string; max: number; placeholder?: string }
  | { type: 'textarea'; key: KeysOf<string>; label: string; max: number; placeholder?: string }
  | { type: 'toggle'; key: KeysOf<boolean>; label: string; help?: string }
  | { type: 'color'; key: KeysOf<string>; label: string }
  | {
      type: 'select';
      key: KeysOf<string>;
      label: string;
      options: { value: string; label: string }[];
    }
  | { type: 'columns'; key: 'gridColumns'; label: string }
  | { type: 'image'; key: 'logoUrl' | 'faviconUrl'; label: string; help?: string }
  | {
      type: 'range';
      key: KeysOf<number>;
      label: string;
      min: number;
      max: number;
      /** Hidden unless this setting is filled in (e.g. logo sizes need a logo). */
      requires?: 'logoUrl';
    }
  | { type: 'preset'; label: string };

export interface EditorSection {
  label: string;
  icon: IconName;
  /** Turns the section on and off (eye button); sections without one are always shown. */
  visibility?: KeysOf<boolean>;
  fields: EditorField[];
}

export type SectionId = 'announcement' | 'header' | 'hero' | HomeSection | 'footer';

export const SECTIONS: Record<SectionId, EditorSection> = {
  announcement: {
    label: 'Announcement bar',
    icon: 'info',
    fields: [
      {
        type: 'text',
        key: 'announcement',
        label: 'Message',
        max: 120,
        placeholder: 'Leave empty to hide the bar',
      },
    ],
  },
  header: {
    label: 'Header',
    icon: 'menu',
    fields: [
      { type: 'select', key: 'headerStyle', label: 'Layout', options: HEADER_OPTIONS },
      { type: 'toggle', key: 'stickyHeader', label: 'Stay visible while scrolling' },
      {
        type: 'select',
        key: 'cartStyle',
        label: 'Adding to cart opens',
        options: CART_STYLE_OPTIONS,
      },
    ],
  },
  hero: {
    label: 'Hero',
    icon: 'image',
    fields: [
      { type: 'preset', label: 'Homepage layout' },
      { type: 'text', key: 'heroTitle', label: 'Heading', max: 80, placeholder: 'Your store name' },
      { type: 'textarea', key: 'heroSubtitle', label: 'Text', max: 200 },
      { type: 'text', key: 'heroCta', label: 'Button label', max: 30, placeholder: 'Shop now' },
    ],
  },
  trustBar: {
    label: 'Trust bar',
    icon: 'checkCircle',
    visibility: 'showTrustBar',
    fields: [
      { type: 'text', key: 'trustItem1', label: 'First item', max: 40 },
      { type: 'text', key: 'trustItem2', label: 'Second item', max: 40 },
      { type: 'text', key: 'trustItem3', label: 'Third item', max: 40 },
    ],
  },
  collections: {
    label: 'Featured collections',
    icon: 'collections',
    visibility: 'showCollections',
    fields: [],
  },
  featuredProducts: {
    label: 'Latest products',
    icon: 'products',
    visibility: 'showFeatured',
    fields: [
      { type: 'text', key: 'featuredTitle', label: 'Heading', max: 40, placeholder: 'New in' },
      { type: 'columns', key: 'gridColumns', label: 'Products per row' },
    ],
  },
  carousels: {
    label: 'Collection carousels',
    icon: 'layers',
    visibility: 'showCollectionCarousels',
    fields: [],
  },
  brandStory: {
    label: 'Brand story',
    icon: 'pencil',
    visibility: 'showBrandStory',
    fields: [
      { type: 'text', key: 'brandStoryTitle', label: 'Heading', max: 80 },
      { type: 'textarea', key: 'brandStoryText', label: 'Story', max: 600 },
    ],
  },
  blogPosts: {
    label: 'Blog posts',
    icon: 'inbox',
    visibility: 'showBlogPosts',
    fields: [],
  },
  newsletter: {
    label: 'Newsletter sign-up',
    icon: 'inbox',
    visibility: 'showNewsletter',
    fields: [
      { type: 'text', key: 'newsletterTitle', label: 'Heading', max: 80 },
      { type: 'textarea', key: 'newsletterText', label: 'Text', max: 200 },
    ],
  },
  footer: {
    label: 'Footer',
    icon: 'menu',
    fields: [
      { type: 'select', key: 'footerStyle', label: 'Style', options: FOOTER_OPTIONS },
      {
        type: 'text',
        key: 'socialInstagram',
        label: 'Instagram',
        max: 200,
        placeholder: 'https://',
      },
      { type: 'text', key: 'socialFacebook', label: 'Facebook', max: 200, placeholder: 'https://' },
      { type: 'text', key: 'socialX', label: 'X', max: 200, placeholder: 'https://' },
      { type: 'text', key: 'socialYoutube', label: 'YouTube', max: 200, placeholder: 'https://' },
      { type: 'text', key: 'socialTiktok', label: 'TikTok', max: 200, placeholder: 'https://' },
    ],
  },
};

/** Help shown for sections whose content comes from elsewhere in the admin. */
export const SECTION_NOTES: Partial<
  Record<SectionId, { text: string; href: string; link: string }>
> = {
  collections: {
    text: 'Shows up to six of your published collections.',
    href: 'collections',
    link: 'Manage collections',
  },
  carousels: {
    text: 'A row of products for each of your first three collections.',
    href: 'collections',
    link: 'Manage collections',
  },
  blogPosts: {
    text: 'Your three latest blog posts.',
    href: 'online-store/blog',
    link: 'Write a post',
  },
  featuredProducts: {
    text: 'Your most recently published products.',
    href: 'products',
    link: 'Manage products',
  },
};

/** Global theme settings, grouped like the theme settings panel. */
export const THEME_GROUPS: { title: string; fields: EditorField[] }[] = [
  {
    title: 'Site identity',
    fields: [
      {
        type: 'image',
        key: 'logoUrl',
        label: 'Logo',
        help: 'Shown in the header instead of your store name. PNG with a transparent background works best.',
      },
      {
        type: 'range',
        key: 'logoWidth',
        label: 'Logo width on computers',
        min: 40,
        max: 400,
        requires: 'logoUrl',
      },
      {
        type: 'range',
        key: 'logoWidthMobile',
        label: 'Logo width on phones',
        min: 30,
        max: 240,
        requires: 'logoUrl',
      },
      {
        type: 'image',
        key: 'faviconUrl',
        label: 'Favicon',
        help: 'The small icon in the browser tab. A square image, at least 64 × 64.',
      },
    ],
  },
  {
    title: 'Colors',
    fields: [
      { type: 'color', key: 'brandColor', label: 'Brand' },
      { type: 'color', key: 'accentColor', label: 'Accent' },
      { type: 'color', key: 'backgroundColor', label: 'Background' },
      { type: 'color', key: 'surfaceColor', label: 'Cards & panels' },
      { type: 'color', key: 'textColor', label: 'Text' },
    ],
  },
  {
    title: 'Typography',
    fields: [
      { type: 'select', key: 'font', label: 'Body font', options: FONT_OPTIONS },
      { type: 'select', key: 'headingFont', label: 'Heading font', options: FONT_OPTIONS },
      { type: 'select', key: 'headingCase', label: 'Heading case', options: HEADING_CASE_OPTIONS },
    ],
  },
  {
    title: 'Layout',
    fields: [
      { type: 'preset', label: 'Homepage layout' },
      { type: 'select', key: 'density', label: 'Spacing', options: DENSITY_OPTIONS },
      { type: 'select', key: 'radius', label: 'Corner radius', options: RADIUS_OPTIONS },
      { type: 'select', key: 'motion', label: 'Animations', options: MOTION_OPTIONS },
    ],
  },
  {
    title: 'Buttons & product cards',
    fields: [
      { type: 'select', key: 'buttonStyle', label: 'Buttons', options: BUTTON_OPTIONS },
      { type: 'select', key: 'cardStyle', label: 'Product cards', options: CARD_OPTIONS },
      { type: 'select', key: 'imageRatio', label: 'Image shape', options: IMAGE_RATIO_OPTIONS },
      { type: 'columns', key: 'gridColumns', label: 'Products per row' },
    ],
  },
];

export const PRESETS = PRESET_OPTIONS;
export const COLUMNS = COLUMN_OPTIONS;

/** Pages the preview can show. */
export const PREVIEW_PAGES = [
  { label: 'Home page', path: '/' },
  { label: 'Collection', path: '/collections/all' },
  { label: 'Cart', path: '/cart' },
] as const;

/** Ideas offered in the AI box. */
export const AI_IDEAS = [
  'Make it dark and luxurious',
  'Use a warm, earthy color palette',
  'More minimal, with more white space',
  'Write a punchier hero heading and text',
  'Make it playful and colorful for kids',
];

/** A setting of a content block (blocks are edited as plain objects, not theme settings). */
export type BlockField =
  | {
      kind: 'text' | 'textarea' | 'link' | 'video';
      key: string;
      label: string;
      max: number;
      placeholder?: string;
      help?: string;
    }
  | { kind: 'select'; key: string; label: string; options: { value: string; label: string }[] }
  | { kind: 'image'; key: string; label: string; help?: string }
  | { kind: 'toggle'; key: string; label: string }
  | {
      kind: 'items';
      key: 'items';
      label: string;
      itemLabel: string;
      max: number;
      fields: { key: string; label: string; kind: 'text' | 'textarea'; max: number }[];
    };

export interface BlockDef {
  label: string;
  description: string;
  icon: IconName;
  fields: BlockField[];
}

const ALIGN = {
  kind: 'select',
  key: 'align',
  label: 'Alignment',
  options: [
    { value: 'left', label: 'Left' },
    { value: 'center', label: 'Center' },
  ],
} as const satisfies BlockField;

const LINK_HELP = 'A store page like /collections/all, or a full https:// link.';

/** Blocks the merchant can insert, in the order the inserter shows them. */
export const BLOCK_DEFS: Record<BlockType, BlockDef> = {
  heading: {
    label: 'Heading',
    description: 'A big title to start a part of the page.',
    icon: 'pencil',
    fields: [
      { kind: 'text', key: 'eyebrow', label: 'Small text above', max: 60 },
      { kind: 'text', key: 'text', label: 'Heading', max: 120 },
      {
        kind: 'select',
        key: 'size',
        label: 'Size',
        options: [
          { value: 'md', label: 'Medium' },
          { value: 'lg', label: 'Large' },
          { value: 'xl', label: 'Extra large' },
        ],
      },
      ALIGN,
    ],
  },
  text: {
    label: 'Paragraph',
    description: 'Plain text. Leave a blank line between paragraphs.',
    icon: 'book',
    fields: [{ kind: 'textarea', key: 'text', label: 'Text', max: 3000 }, ALIGN],
  },
  image: {
    label: 'Image',
    description: 'One picture, optionally linked.',
    icon: 'image',
    fields: [
      { kind: 'image', key: 'imageUrl', label: 'Image' },
      { kind: 'text', key: 'alt', label: 'Description for screen readers', max: 160 },
      { kind: 'text', key: 'caption', label: 'Caption', max: 160 },
      { kind: 'link', key: 'link', label: 'Link (optional)', max: 300, help: LINK_HELP },
      {
        kind: 'select',
        key: 'width',
        label: 'Width',
        options: [
          { value: 'contained', label: 'Centered' },
          { value: 'full', label: 'Full width' },
        ],
      },
    ],
  },
  imageText: {
    label: 'Image with text',
    description: 'A picture beside a title, text and button.',
    icon: 'layers',
    fields: [
      { kind: 'image', key: 'imageUrl', label: 'Image' },
      {
        kind: 'select',
        key: 'imageSide',
        label: 'Image position',
        options: [
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
        ],
      },
      { kind: 'text', key: 'eyebrow', label: 'Small text above', max: 60 },
      { kind: 'text', key: 'title', label: 'Title', max: 120 },
      { kind: 'textarea', key: 'text', label: 'Text', max: 1000 },
      { kind: 'text', key: 'buttonLabel', label: 'Button label', max: 30 },
      { kind: 'link', key: 'buttonLink', label: 'Button link', max: 300, help: LINK_HELP },
    ],
  },
  banner: {
    label: 'Cover banner',
    description: 'A full-color or photo banner with a call to action.',
    icon: 'sparkles',
    fields: [
      {
        kind: 'image',
        key: 'imageUrl',
        label: 'Background image',
        help: 'Optional. Without one the banner uses your brand color.',
      },
      { kind: 'text', key: 'title', label: 'Title', max: 120 },
      { kind: 'textarea', key: 'text', label: 'Text', max: 300 },
      { kind: 'text', key: 'buttonLabel', label: 'Button label', max: 30 },
      { kind: 'link', key: 'buttonLink', label: 'Button link', max: 300, help: LINK_HELP },
      {
        kind: 'select',
        key: 'height',
        label: 'Height',
        options: [
          { value: 'sm', label: 'Short' },
          { value: 'md', label: 'Medium' },
          { value: 'lg', label: 'Tall' },
        ],
      },
      ALIGN,
    ],
  },
  button: {
    label: 'Button',
    description: 'A single call-to-action button.',
    icon: 'link',
    fields: [
      { kind: 'text', key: 'label', label: 'Label', max: 30 },
      { kind: 'link', key: 'link', label: 'Link', max: 300, help: LINK_HELP },
      {
        kind: 'select',
        key: 'style',
        label: 'Style',
        options: [
          { value: 'solid', label: 'Brand color' },
          { value: 'accent', label: 'Accent color' },
          { value: 'outline', label: 'Outline' },
        ],
      },
      ALIGN,
    ],
  },
  features: {
    label: 'Features',
    description: 'Up to six short selling points in cards.',
    icon: 'star',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Features',
        itemLabel: 'Feature',
        max: 6,
        fields: [
          { key: 'title', label: 'Title', kind: 'text', max: 60 },
          { key: 'text', label: 'Text', kind: 'textarea', max: 240 },
        ],
      },
    ],
  },
  testimonials: {
    label: 'Testimonials',
    description: 'Quotes from happy customers.',
    icon: 'users',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Quotes',
        itemLabel: 'Quote',
        max: 6,
        fields: [
          { key: 'quote', label: 'Quote', kind: 'textarea', max: 400 },
          { key: 'author', label: 'Name', kind: 'text', max: 60 },
        ],
      },
    ],
  },
  faq: {
    label: 'FAQ',
    description: 'Questions that open to show the answer.',
    icon: 'help',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Questions',
        itemLabel: 'Question',
        max: 15,
        fields: [
          { key: 'question', label: 'Question', kind: 'text', max: 160 },
          { key: 'answer', label: 'Answer', kind: 'textarea', max: 1000 },
        ],
      },
    ],
  },
  video: {
    label: 'Video',
    description: 'A YouTube video, played on your page.',
    icon: 'desktop',
    fields: [
      { kind: 'text', key: 'title', label: 'Title (optional)', max: 120 },
      {
        kind: 'video',
        key: 'url',
        label: 'YouTube link',
        max: 200,
        placeholder: 'https://youtu.be/…',
      },
    ],
  },
  spacer: {
    label: 'Spacer',
    description: 'Empty space, with an optional line.',
    icon: 'grip',
    fields: [
      {
        kind: 'select',
        key: 'size',
        label: 'Height',
        options: [
          { value: 'sm', label: 'Small' },
          { value: 'md', label: 'Medium' },
          { value: 'lg', label: 'Large' },
        ],
      },
      { kind: 'toggle', key: 'divider', label: 'Show a line' },
    ],
  },
};

/** A short name for a block in the list: its type plus the first bit of its text. */
export function blockSummary(block: ThemeBlock): string {
  const def = BLOCK_DEFS[block.type];
  const b = block as Record<string, unknown>;
  const words = [b.title, b.text, b.label, b.caption].find(
    (v): v is string => typeof v === 'string' && v.trim() !== '',
  );
  return words ? `${def.label}: ${words.slice(0, 40)}` : def.label;
}
