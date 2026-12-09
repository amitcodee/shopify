import { z } from 'zod';
import { blogBlockSchema, blogBlocksSchema, blogImageUrl } from './blog.js';
import { handleSchema } from './products.js';

/** Plain text: paragraphs are separated by blank lines. No merchant HTML is ever rendered. */
const bodySchema = z.string().max(50_000);

export const pageInputSchema = z.strictObject({
  title: z.string().trim().min(1, 'Enter a title').max(200),
  handle: handleSchema.optional(),
  body: bodySchema.default(''),
  published: z.boolean().default(true),
});
export type PageInput = z.input<typeof pageInputSchema>;

export const pageSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  handle: z.string(),
  body: z.string(),
  published: z.boolean(),
  updatedAt: z.iso.datetime(),
});
export type Page = z.infer<typeof pageSchema>;

export const POLICY_KINDS = [
  'refund',
  'privacy',
  'terms',
  'shipping',
  'contact',
  'cookies',
] as const;
export const policyKindSchema = z.enum(POLICY_KINDS);
export type PolicyKind = z.infer<typeof policyKindSchema>;

export const POLICY_TITLES: Record<PolicyKind, string> = {
  refund: 'Refund policy',
  privacy: 'Privacy policy',
  terms: 'Terms of service',
  shipping: 'Shipping policy',
  contact: 'Contact information',
  cookies: 'Cookie policy',
};

/** An empty body removes the policy from the storefront. */
export const policyInputSchema = z.strictObject({ body: bodySchema.trim() });

export const policySchema = z.object({
  kind: policyKindSchema,
  title: z.string(),
  body: z.string(),
  updatedAt: z.iso.datetime().nullable(),
});
export type Policy = z.infer<typeof policySchema>;

export const MENU_HANDLES = ['main', 'footer'] as const;
export const menuHandleSchema = z.enum(MENU_HANDLES);
export type MenuHandle = z.infer<typeof menuHandleSchema>;

/** A same-site path ("/pages/about", not "//evil.example") or an absolute http(s) URL. */
const menuUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      /^\/(?![/\\])[^\s]*$/.test(value) || z.url({ protocol: /^https?$/ }).safeParse(value).success,
    'Use a path starting with / or an http(s) URL',
  );

export const menuLinkSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('home') }),
  z.strictObject({ type: z.literal('catalog') }),
  z.strictObject({ type: z.literal('search') }),
  z.strictObject({ type: z.literal('blog') }),
  z.strictObject({ type: z.literal('collection'), handle: handleSchema }),
  z.strictObject({ type: z.literal('product'), handle: handleSchema }),
  z.strictObject({ type: z.literal('page'), handle: handleSchema }),
  z.strictObject({ type: z.literal('policy'), kind: policyKindSchema }),
  z.strictObject({ type: z.literal('url'), url: menuUrlSchema }),
  /** No page of its own: a heading that only opens its dropdown. */
  z.strictObject({ type: z.literal('none') }),
]);
export type MenuLink = z.infer<typeof menuLinkSchema>;

/** Most links in one dropdown, or in one column of a mega menu. */
export const MENU_MAX_CHILDREN = 12;
/** Most top-level links in a menu. */
export const MENU_MAX_ITEMS = 20;

const menuTitleSchema = z.string().trim().min(1, 'Enter a label').max(60);

/** A link inside a column of a mega menu (the deepest level). */
export const menuLeafSchema = z.strictObject({ title: menuTitleSchema, link: menuLinkSchema });
export type MenuLeaf = z.infer<typeof menuLeafSchema>;

/** A dropdown link; with links of its own it becomes a column of a mega menu. */
export const menuChildSchema = z.strictObject({
  title: menuTitleSchema,
  link: menuLinkSchema,
  children: z.array(menuLeafSchema).max(MENU_MAX_CHILDREN).default([]),
});
export type MenuChild = z.infer<typeof menuChildSchema>;

/** A top-level menu link; with children it opens a dropdown (or a mega menu). */
export const menuItemSchema = z.strictObject({
  title: menuTitleSchema,
  link: menuLinkSchema,
  children: z.array(menuChildSchema).max(MENU_MAX_CHILDREN).default([]),
});
export type MenuItem = z.infer<typeof menuItemSchema>;

export const menuInputSchema = z.strictObject({
  items: z.array(menuItemSchema).max(MENU_MAX_ITEMS),
});
export type MenuInput = z.input<typeof menuInputSchema>;

export const menuSchema = z.object({
  handle: menuHandleSchema,
  items: z.array(menuItemSchema),
  /** False until the merchant saves the menu; storefronts then use a default. */
  customized: z.boolean(),
});
export type Menu = z.infer<typeof menuSchema>;

/**
 * A menu link resolved for the storefront; links to missing or hidden targets are dropped.
 * `href` is null for a heading that only opens its dropdown.
 */
const resolvedLeafSchema = z.object({
  title: z.string(),
  href: z.string().nullable(),
  external: z.boolean(),
});
export type ResolvedLeaf = z.infer<typeof resolvedLeafSchema>;
const resolvedChildSchema = resolvedLeafSchema.extend({
  children: z.array(resolvedLeafSchema).default([]),
});
export type ResolvedChild = z.infer<typeof resolvedChildSchema>;
export const resolvedLinkSchema = resolvedLeafSchema.extend({
  children: z.array(resolvedChildSchema).default([]),
});
export type ResolvedLink = z.infer<typeof resolvedLinkSchema>;

/** A dropdown whose links have links of their own shows as a wide mega menu with columns. */
export function isMegaMenu(link: ResolvedLink): boolean {
  return link.children.some((c) => c.children.length > 0);
}

export const storefrontPageSchema = z.object({
  title: z.string(),
  handle: z.string(),
  body: z.string(),
});
export type StorefrontPage = z.infer<typeof storefrontPageSchema>;

/** Splits a plain-text body into paragraphs (blank-line separated). */
export function paragraphs(body: string): string[] {
  return body
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Pre-launch password page settings. */
export const storefrontAccessSchema = z.object({
  enabled: z.boolean(),
  password: z.string().nullable(),
  message: z.string(),
});
export type StorefrontAccess = z.infer<typeof storefrontAccessSchema>;

/** Omit `password` to keep the current one. */
export const storefrontAccessInputSchema = z.strictObject({
  enabled: z.boolean(),
  password: z.string().trim().min(4, 'Use at least 4 characters').max(100).optional(),
  message: z.string().trim().max(500).default(''),
});

export const blogPostInputSchema = z.strictObject({
  title: z.string().trim().min(1, 'Enter a title').max(200),
  handle: handleSchema.optional(),
  excerpt: z.string().trim().max(500).default(''),
  body: bodySchema.default(''),
  author: z.string().trim().max(100).default(''),
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(40))
    .max(20)
    .default([])
    .transform((t) => [...new Set(t)]),
  /** Publish now, schedule (a future time), or keep as a draft (null). */
  publishedAt: z.iso.datetime().nullable().default(null),
  /** The article itself. When present, `body` is derived from it on save. */
  blocks: blogBlocksSchema,
  coverImageUrl: blogImageUrl,
  coverImageAlt: z.string().trim().max(200).default(''),
  /** Overrides for search results and link previews; empty means title / excerpt. */
  seoTitle: z.string().trim().max(120).default(''),
  seoDescription: z.string().trim().max(320).default(''),
  focusKeyword: z.string().trim().max(80).default(''),
  /** Keep the post out of search engines and the sitemap (still reachable by link). */
  noindex: z.boolean().default(false),
});
export type BlogPostInput = z.input<typeof blogPostInputSchema>;

export const blogPostSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  handle: z.string(),
  excerpt: z.string(),
  body: z.string(),
  author: z.string(),
  tags: z.array(z.string()),
  publishedAt: z.iso.datetime().nullable(),
  status: z.enum(['draft', 'scheduled', 'published']),
  updatedAt: z.iso.datetime(),
  blocks: z.array(blogBlockSchema),
  coverImageUrl: z.string(),
  coverImageAlt: z.string(),
  seoTitle: z.string(),
  seoDescription: z.string(),
  focusKeyword: z.string(),
  noindex: z.boolean(),
});
export type BlogPost = z.infer<typeof blogPostSchema>;

/** A post as a card in lists and "keep reading". */
export const blogPostCardSchema = z.object({
  title: z.string(),
  handle: z.string(),
  excerpt: z.string(),
  coverImageUrl: z.string(),
  coverImageAlt: z.string(),
  author: z.string(),
  tags: z.array(z.string()),
  publishedAt: z.iso.datetime(),
  readingMinutes: z.number().int(),
});
export type BlogPostCard = z.infer<typeof blogPostCardSchema>;

export const storefrontBlogPostSchema = blogPostSchema
  .omit({ id: true, status: true, focusKeyword: true })
  .extend({
    publishedAt: z.iso.datetime(),
    readingMinutes: z.number().int(),
    wordCount: z.number().int(),
    related: z.array(blogPostCardSchema),
  });
export type StorefrontBlogPost = z.infer<typeof storefrontBlogPostSchema>;

export const blogListQuerySchema = z.strictObject({
  tag: z.string().trim().toLowerCase().max(40).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
