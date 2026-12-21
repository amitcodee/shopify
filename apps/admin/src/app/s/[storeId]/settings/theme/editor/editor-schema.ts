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
  | {
      type: 'image';
      key: 'logoUrl' | 'faviconUrl' | 'heroImageUrl';
      label: string;
      help?: string;
    }
  | {
      type: 'range';
      key: KeysOf<number>;
      label: string;
      min: number;
      max: number;
      /** Hidden unless this setting is filled in (e.g. logo sizes need a logo). */
      requires?: 'logoUrl';
    }
  | { type: 'heroLayout'; label: string };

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
    visibility: 'showAnnouncement',
    fields: [
      {
        type: 'text',
        key: 'announcement',
        label: 'Message',
        max: 120,
        placeholder: 'e.g. Free delivery this week',
      },
    ],
  },
  header: {
    label: 'Header',
    icon: 'menu',
    fields: [
      { type: 'select', key: 'headerStyle', label: 'Layout', options: HEADER_OPTIONS },
      { type: 'toggle', key: 'stickyHeader', label: 'Stay visible while scrolling' },
      { type: 'toggle', key: 'showHeaderMenu', label: 'Show menu links' },
      { type: 'toggle', key: 'showShopMenu', label: 'Show the automatic “Shop” dropdown' },
      { type: 'toggle', key: 'showHeaderSearch', label: 'Show search' },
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
    visibility: 'showHero',
    fields: [
      { type: 'heroLayout', label: 'Hero layout' },
      { type: 'text', key: 'heroTitle', label: 'Heading', max: 80, placeholder: 'Your store name' },
      { type: 'textarea', key: 'heroSubtitle', label: 'Text', max: 200 },
      {
        type: 'image',
        key: 'heroImageUrl',
        label: 'Hero image',
        help: 'Optional. Without one the hero shows your newest product photos. Wide photos (16:9) work best.',
      },
      { type: 'text', key: 'heroCta', label: 'Button label', max: 30, placeholder: 'Shop now' },
      {
        type: 'text',
        key: 'heroLink',
        label: 'Button link',
        max: 300,
        placeholder: '/collections/all',
      },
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
        type: 'toggle',
        key: 'showPoweredBy',
        label: 'Show “Powered by Make E Shop” (always shown during the free trial)',
      },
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
      { type: 'heroLayout', label: 'Hero layout' },
      {
        type: 'select',
        key: 'pageWidth',
        label: 'Page width',
        options: [
          { value: 'template', label: 'Template default' },
          { value: 'narrow', label: 'Narrow (1024 px)' },
          { value: 'normal', label: 'Normal (1312 px)' },
          { value: 'wide', label: 'Wide (1536 px)' },
          { value: 'full', label: 'Full screen' },
        ],
      },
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
  | { kind: 'datetime'; key: string; label: string; help?: string }
  | { kind: 'collection'; key: string; label: string; help?: string }
  | {
      kind: 'items';
      key: 'items' | 'tabs';
      label: string;
      help?: string;
      itemLabel: string;
      max: number;
      fields: ItemField[];
    };

/** A setting of one item in a list block (slides, cards, logos…). */
export type ItemField =
  | { key: string; label: string; kind: 'text' | 'textarea' | 'link'; max: number }
  | { key: string; label: string; kind: 'image' }
  | { key: string; label: string; kind: 'video' }
  | { key: string; label: string; kind: 'collection'; emptyLabel: string };

export type BlockCategory = 'Text' | 'Media' | 'Products' | 'Promotion' | 'Trust' | 'Layout';
export const BLOCK_CATEGORIES: BlockCategory[] = [
  'Text',
  'Media',
  'Products',
  'Promotion',
  'Trust',
  'Layout',
];

export interface BlockDef {
  label: string;
  description: string;
  icon: IconName;
  category: BlockCategory;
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
    category: 'Text',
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
    category: 'Text',
    fields: [{ kind: 'textarea', key: 'text', label: 'Text', max: 3000 }, ALIGN],
  },
  image: {
    label: 'Image',
    description: 'One picture, optionally linked.',
    icon: 'image',
    category: 'Media',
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
    category: 'Media',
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
    category: 'Promotion',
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
    category: 'Layout',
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
    category: 'Trust',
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
    description: 'Quotes from happy customers, as a grid or a slider.',
    icon: 'users',
    category: 'Trust',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'select',
        key: 'layout',
        label: 'Layout',
        options: [
          { value: 'grid', label: 'Grid' },
          { value: 'slider', label: 'Slider' },
        ],
      },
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
    description: 'Questions that open to show the answer (accordion).',
    icon: 'help',
    category: 'Text',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'select',
        key: 'style',
        label: 'Style',
        options: [
          { value: 'lines', label: 'Lines' },
          { value: 'boxed', label: 'Boxed' },
          { value: 'columns', label: 'Two columns' },
        ],
      },
      { kind: 'toggle', key: 'openFirst', label: 'Open the first question' },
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
    category: 'Media',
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
    category: 'Layout',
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
  slideshow: {
    label: 'Slideshow',
    description: 'Full-width slides that move on their own, each with a title and button.',
    icon: 'layers',
    category: 'Media',
    fields: [
      {
        kind: 'items',
        key: 'items',
        label: 'Slides',
        itemLabel: 'Slide',
        max: 8,
        fields: [
          { key: 'imageUrl', label: 'Image', kind: 'image' },
          { key: 'title', label: 'Title', kind: 'text', max: 120 },
          { key: 'text', label: 'Text', kind: 'textarea', max: 300 },
          { key: 'buttonLabel', label: 'Button label', kind: 'text', max: 30 },
          { key: 'link', label: 'Button link', kind: 'link', max: 300 },
        ],
      },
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
      { kind: 'toggle', key: 'autoplay', label: 'Move to the next slide on its own' },
    ],
  },
  gallery: {
    label: 'Image gallery',
    description: 'A grid of photos, each optionally linked.',
    icon: 'image',
    category: 'Media',
    fields: [
      { kind: 'text', key: 'title', label: 'Title (optional)', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Images',
        itemLabel: 'Image',
        max: 12,
        fields: [
          { key: 'imageUrl', label: 'Image', kind: 'image' },
          { key: 'alt', label: 'Description for screen readers', kind: 'text', max: 160 },
          { key: 'link', label: 'Link (optional)', kind: 'link', max: 300 },
        ],
      },
      {
        kind: 'select',
        key: 'columns',
        label: 'Per row on computers',
        options: [
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '4', label: '4' },
        ],
      },
      {
        kind: 'select',
        key: 'ratio',
        label: 'Image shape',
        options: [
          { value: 'square', label: 'Square' },
          { value: 'portrait', label: 'Tall' },
          { value: 'landscape', label: 'Wide' },
          { value: 'natural', label: 'Original' },
        ],
      },
    ],
  },
  columns: {
    label: 'Image cards',
    description: 'Cards with a picture, title, text and link: categories, offers or highlights.',
    icon: 'collections',
    category: 'Media',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      { kind: 'textarea', key: 'text', label: 'Text below the title', max: 300 },
      {
        kind: 'items',
        key: 'items',
        label: 'Cards',
        itemLabel: 'Card',
        max: 6,
        fields: [
          { key: 'imageUrl', label: 'Image', kind: 'image' },
          { key: 'title', label: 'Title', kind: 'text', max: 80 },
          { key: 'text', label: 'Text', kind: 'textarea', max: 300 },
          { key: 'buttonLabel', label: 'Link label', kind: 'text', max: 30 },
          { key: 'link', label: 'Link', kind: 'link', max: 300 },
        ],
      },
      {
        kind: 'select',
        key: 'columns',
        label: 'Per row on computers',
        options: [
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '4', label: '4' },
        ],
      },
      {
        kind: 'select',
        key: 'ratio',
        label: 'Image shape',
        options: [
          { value: 'square', label: 'Square' },
          { value: 'portrait', label: 'Tall' },
          { value: 'landscape', label: 'Wide' },
          { value: 'natural', label: 'Original' },
        ],
      },
      ALIGN,
    ],
  },
  collection: {
    label: 'Featured collection',
    description: 'Products from one collection, as a grid or a scrolling row.',
    icon: 'products',
    category: 'Products',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80, placeholder: 'Shop the collection' },
      {
        kind: 'collection',
        key: 'handle',
        label: 'Collection',
        help: 'Leave on "Newest products" to show what you added last.',
      },
      {
        kind: 'select',
        key: 'limit',
        label: 'Products',
        options: [
          { value: '4', label: '4' },
          { value: '8', label: '8' },
          { value: '12', label: '12' },
        ],
      },
      {
        kind: 'select',
        key: 'layout',
        label: 'Layout',
        options: [
          { value: 'grid', label: 'Grid' },
          { value: 'carousel', label: 'Scrolling row' },
          { value: 'spotlight', label: 'Spotlight' },
          { value: 'list', label: 'List' },
        ],
      },
      { kind: 'text', key: 'buttonLabel', label: 'Button label (grid)', max: 30 },
    ],
  },
  logos: {
    label: 'Logo list',
    description: 'Logos of brands you sell, press or partners.',
    icon: 'star',
    category: 'Trust',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Logos',
        itemLabel: 'Logo',
        max: 12,
        fields: [
          { key: 'imageUrl', label: 'Logo', kind: 'image' },
          { key: 'alt', label: 'Name', kind: 'text', max: 80 },
          { key: 'link', label: 'Link (optional)', kind: 'link', max: 300 },
        ],
      },
      { kind: 'toggle', key: 'grayscale', label: 'Grey until hovered' },
    ],
  },
  stats: {
    label: 'Numbers',
    description: 'Big figures with a label, like "10,000+ happy customers".',
    icon: 'chart',
    category: 'Trust',
    fields: [
      { kind: 'text', key: 'title', label: 'Title (optional)', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Numbers',
        itemLabel: 'Number',
        max: 6,
        fields: [
          { key: 'value', label: 'Figure', kind: 'text', max: 20 },
          { key: 'label', label: 'Label', kind: 'text', max: 80 },
        ],
      },
    ],
  },
  quote: {
    label: 'Quote',
    description: 'One large quote, from a customer or about your brand.',
    icon: 'users',
    category: 'Trust',
    fields: [
      { kind: 'textarea', key: 'text', label: 'Quote', max: 600 },
      { kind: 'text', key: 'author', label: 'Name', max: 60 },
      { kind: 'text', key: 'role', label: 'Detail', max: 80, placeholder: 'Verified buyer, Pune' },
      { kind: 'image', key: 'imageUrl', label: 'Photo (optional)' },
    ],
  },
  countdown: {
    label: 'Countdown timer',
    description: 'A live timer to the end of a sale or a launch.',
    icon: 'clock',
    category: 'Promotion',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 120 },
      { kind: 'textarea', key: 'text', label: 'Text', max: 300 },
      { kind: 'datetime', key: 'endsAt', label: 'Ends at', help: "In your computer's time zone." },
      { kind: 'text', key: 'buttonLabel', label: 'Button label', max: 30 },
      { kind: 'link', key: 'buttonLink', label: 'Button link', max: 300, help: LINK_HELP },
      {
        kind: 'text',
        key: 'expiredText',
        label: 'After it ends, show',
        max: 120,
        help: 'Leave empty to hide the block once the time is up.',
      },
    ],
  },
  marquee: {
    label: 'Scrolling text',
    description: 'A moving band of short messages, like offers or perks.',
    icon: 'sparkles',
    category: 'Promotion',
    fields: [
      {
        kind: 'items',
        key: 'items',
        label: 'Messages',
        itemLabel: 'Message',
        max: 10,
        fields: [{ key: 'text', label: 'Text', kind: 'text', max: 80 }],
      },
      {
        kind: 'select',
        key: 'speed',
        label: 'Speed',
        options: [
          { value: 'slow', label: 'Slow' },
          { value: 'normal', label: 'Normal' },
          { value: 'fast', label: 'Fast' },
        ],
      },
      { kind: 'link', key: 'link', label: 'Link (optional)', max: 300, help: LINK_HELP },
    ],
  },
  steps: {
    label: 'Steps',
    description: 'Numbered steps, like how ordering or custom work goes.',
    icon: 'checkCircle',
    category: 'Text',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'items',
        key: 'items',
        label: 'Steps',
        itemLabel: 'Step',
        max: 6,
        fields: [
          { key: 'title', label: 'Title', kind: 'text', max: 60 },
          { key: 'text', label: 'Text', kind: 'textarea', max: 240 },
        ],
      },
    ],
  },
  productTabs: {
    label: 'Product tabs',
    description: 'Tabs like New in / Bestsellers / Sale, each showing a collection.',
    icon: 'products',
    category: 'Products',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'items',
        key: 'tabs',
        label: 'Tabs',
        itemLabel: 'Tab',
        max: 5,
        fields: [
          { key: 'label', label: 'Tab name', kind: 'text', max: 30 },
          { key: 'handle', label: 'Collection', kind: 'collection', emptyLabel: 'Newest products' },
        ],
      },
      {
        kind: 'select',
        key: 'limit',
        label: 'Products per tab',
        options: [
          { value: '4', label: '4' },
          { value: '8', label: '8' },
        ],
      },
      {
        kind: 'select',
        key: 'layout',
        label: 'Layout',
        options: [
          { value: 'grid', label: 'Grid' },
          { value: 'carousel', label: 'Scrolling row' },
        ],
      },
    ],
  },
  collectionList: {
    label: 'Collection list',
    description: 'Your collections with their cover photos: grid, slider, circles or mosaic.',
    icon: 'collections',
    category: 'Products',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'select',
        key: 'layout',
        label: 'Design',
        options: [
          { value: 'grid', label: 'Grid' },
          { value: 'overlay', label: 'Cards' },
          { value: 'slider', label: 'Slider' },
          { value: 'circles', label: 'Circles' },
          { value: 'mosaic', label: 'Mosaic' },
        ],
      },
      {
        kind: 'select',
        key: 'columns',
        label: 'Columns (grid and cards)',
        options: [
          { value: '2', label: '2' },
          { value: '3', label: '3' },
          { value: '4', label: '4' },
        ],
      },
      {
        kind: 'items',
        key: 'items',
        label: 'Collections',
        itemLabel: 'Collection',
        max: 12,
        help: 'Leave empty to show every published collection.',
        fields: [
          {
            key: 'handle',
            label: 'Collection',
            kind: 'collection',
            emptyLabel: 'Pick a collection',
          },
        ],
      },
    ],
  },
  reviews: {
    label: 'Product reviews',
    description: 'The latest real reviews from your Product reviews app.',
    icon: 'star',
    category: 'Trust',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'select',
        key: 'minRating',
        label: 'Show reviews with',
        options: [
          { value: '4', label: '4 stars and up' },
          { value: '5', label: '5 stars only' },
        ],
      },
      {
        kind: 'select',
        key: 'limit',
        label: 'How many',
        options: [
          { value: '3', label: '3' },
          { value: '6', label: '6' },
          { value: '9', label: '9' },
        ],
      },
      {
        kind: 'select',
        key: 'layout',
        label: 'Layout',
        options: [
          { value: 'grid', label: 'Grid' },
          { value: 'slider', label: 'Slider' },
        ],
      },
      { kind: 'toggle', key: 'showProduct', label: 'Link to the reviewed product' },
    ],
  },
  cta: {
    label: 'Call to action',
    description: 'A banner with a heading and one or two buttons.',
    icon: 'discounts',
    category: 'Promotion',
    fields: [
      {
        kind: 'select',
        key: 'layout',
        label: 'Design',
        options: [
          { value: 'boxed', label: 'Box' },
          { value: 'split', label: 'Split' },
          { value: 'centered', label: 'Centered' },
          { value: 'inline', label: 'Row' },
        ],
      },
      { kind: 'image', key: 'imageUrl', label: 'Photo (box and split designs)' },
      { kind: 'text', key: 'eyebrow', label: 'Small text above', max: 60 },
      { kind: 'text', key: 'title', label: 'Heading', max: 120 },
      { kind: 'textarea', key: 'text', label: 'Text', max: 300 },
      { kind: 'text', key: 'buttonLabel', label: 'Button label', max: 30 },
      { kind: 'link', key: 'buttonLink', label: 'Button link', max: 300, help: LINK_HELP },
      { kind: 'text', key: 'secondLabel', label: 'Second button label', max: 30 },
      { kind: 'link', key: 'secondLink', label: 'Second button link', max: 300, help: LINK_HELP },
    ],
  },
  videoGrid: {
    label: 'Video grid',
    description: 'Several YouTube or Vimeo videos side by side; each loads when played.',
    icon: 'video',
    category: 'Media',
    fields: [
      { kind: 'text', key: 'title', label: 'Title', max: 80 },
      {
        kind: 'select',
        key: 'columns',
        label: 'Columns',
        options: [
          { value: '2', label: '2' },
          { value: '3', label: '3' },
        ],
      },
      {
        kind: 'items',
        key: 'items',
        label: 'Videos',
        itemLabel: 'Video',
        max: 9,
        fields: [
          { key: 'url', label: 'YouTube or Vimeo link', kind: 'video' },
          { key: 'title', label: 'Title', kind: 'text', max: 120 },
        ],
      },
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
