import { z } from 'zod';
import { ratingSchema } from './reviews.js';
import { storeAppsSchema } from './apps.js';
import {
  customizationSchema,
  customizationSelectionSchema,
  linePropertySchema,
} from './customizations.js';
import { optionStyleSchema } from './products.js';
import { themeInputSchema } from './settings.js';
import { policyKindSchema, resolvedLinkSchema } from './online-store.js';

/** Headers the storefront server uses to tell the API which host (store) a request is for. */
export const STOREFRONT_HEADERS = {
  host: 'x-storefront-host',
  timestamp: 'x-storefront-ts',
  signature: 'x-storefront-signature',
  cart: 'x-cart-token',
  customer: 'x-customer-token',
  /** Proof the visitor entered a password-protected store's password. */
  access: 'x-storefront-access',
  /** Presentment currency the shopper chose (ignored unless the store enabled it). */
  currency: 'x-storefront-currency',
} as const;

/** Canonical string signed with HMAC-SHA256: `${host}\n${timestamp}`. */
export function storefrontSignaturePayload(host: string, timestamp: string): string {
  return `${host.toLowerCase()}\n${timestamp}`;
}

export const shopSchema = z.object({
  name: z.string(),
  subdomain: z.string(),
  currency: z.string(),
  contactEmail: z.string(),
  collections: z.array(z.object({ title: z.string(), handle: z.string() })),
  theme: themeInputSchema,
  /** Installed storefront apps (see apps.ts). */
  apps: storeAppsSchema,
  /** Header and footer navigation, already resolved to hrefs. */
  menus: z.object({ main: z.array(resolvedLinkSchema), footer: z.array(resolvedLinkSchema) }),
  /** Policies the store has published (linked from the footer and checkout). */
  policies: z.array(z.object({ kind: policyKindSchema, title: z.string() })),
  /** True when the store is password protected and this visitor has not entered it. */
  locked: z.boolean(),
  passwordMessage: z.string(),
  /** The store's own currency (`currency` is what this shopper sees and pays in). */
  baseCurrency: z.string(),
  /** Currencies the shopper can switch between (store currency first). */
  currencies: z.array(z.string()),
  /** Prices shown already include tax (GST-inclusive / MRP). */
  pricesIncludeTax: z.boolean().default(false),
  /** The store is on MakeeShop's free trial: the footer always shows the MakeeShop badge. */
  onTrial: z.boolean().default(false),
});
export type Shop = z.infer<typeof shopSchema>;

export const productCardSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  handle: z.string(),
  minPrice: z.number().int(),
  maxPrice: z.number().int(),
  compareAtPrice: z.number().int().nullable(),
  available: z.boolean(),
  /** When the product went live (for “New” badges). */
  publishedAt: z.iso.datetime().nullable().optional(),
  /** Shown with a “New” badge (the store's New arrival badges app). */
  isNew: z.boolean().optional(),
  imageUrl: z.string().nullable(),
  imageAlt: z.string(),
  /** Second product image, shown on hover. */
  secondImageUrl: z.string().nullable(),
  /** Smaller WebP copies of the first image for `srcset` (narrowest first). */
  imageRenditions: z.array(z.object({ width: z.number().int(), url: z.string() })).optional(),
  secondImageRenditions: z.array(z.object({ width: z.number().int(), url: z.string() })).optional(),
  /** Published reviews (Product reviews app); null when off or none yet. */
  rating: ratingSchema.nullable().optional(),
});
export type ProductCard = z.infer<typeof productCardSchema>;

export const productSortSchema = z.enum(['newest', 'price-asc', 'price-desc', 'title']);
export type ProductSort = z.infer<typeof productSortSchema>;

export const storefrontProductQuerySchema = z.strictObject({
  q: z.string().trim().max(100).optional(),
  collection: z.string().max(120).optional(),
  sort: productSortSchema.default('newest'),
  /** Only products with at least one variant that can be bought. */
  inStock: z.stringbool().optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(24),
});
export type StorefrontProductQuery = z.infer<typeof storefrontProductQuerySchema>;

export const productCardPageSchema = z.object({
  items: z.array(productCardSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  total: z.number().int(),
});
export type ProductCardPage = z.infer<typeof productCardPageSchema>;

export const storefrontVariantSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  options: z.array(z.string()),
  price: z.number().int(),
  compareAtPrice: z.number().int().nullable(),
  available: z.boolean(),
  sku: z.string().nullable(),
  /** Image to show when this variant is selected (an `images[].id`), or null. */
  imageId: z.uuid().nullable().optional(),
  /** Bundles: what is inside ("2 × Ceramic mug — White"). */
  components: z
    .array(
      z.object({
        productTitle: z.string(),
        productHandle: z.string(),
        variantTitle: z.string(),
        quantity: z.number().int(),
      }),
    )
    .optional(),
  /** Bundles: what the items cost on their own (to show the saving), or null. */
  componentsPrice: z.number().int().nullable().optional(),
});
export type StorefrontVariant = z.infer<typeof storefrontVariantSchema>;

export const storefrontProductSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  handle: z.string(),
  description: z.string(),
  vendor: z.string().nullable(),
  productType: z.string().nullable(),
  tags: z.array(z.string()),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  isGiftCard: z.boolean(),
  isBundle: z.boolean().optional(),
  options: z.array(
    z.object({
      name: z.string(),
      values: z.array(z.string()),
      style: optionStyleSchema.optional(),
      /** "#rrggbb" per value (same order) for swatches, or empty. */
      swatches: z.array(z.string()).optional(),
    }),
  ),
  variants: z.array(storefrontVariantSchema),
  /** Inputs the shopper fills in (engraving, gift wrap, ...). Prices in the shopper's currency. */
  customizations: z.array(customizationSchema).optional(),
  images: z.array(
    z.object({
      id: z.uuid().optional(),
      url: z.string(),
      alt: z.string(),
      width: z.number(),
      height: z.number(),
      /** Smaller WebP copies for `srcset` (narrowest first). */
      renditions: z.array(z.object({ width: z.number().int(), url: z.string() })).optional(),
      /** Videos: the image is the poster; `videoUrl` is the file or the embed URL. */
      mediaType: z.enum(['image', 'video', 'external_video']).optional(),
      videoUrl: z.string().nullable().optional(),
    }),
  ),
  /** True when shown through an admin preview link (draft or scheduled product). */
  preview: z.boolean().optional(),
  /** Custom fields the merchant chose to show, in their order (e.g. "Material: Cotton"). */
  specs: z
    .array(
      z.object({
        key: z.string(),
        /** Humanized key: "fabric_weight" -> "Fabric weight". */
        label: z.string(),
        type: z.string(),
        value: z.string(),
      }),
    )
    .optional(),
  /** Published reviews (Product reviews app); null when off or none yet. */
  rating: ratingSchema.nullable().optional(),
});
export type StorefrontProduct = z.infer<typeof storefrontProductSchema>;

export const storefrontCollectionSchema = z.object({
  title: z.string(),
  handle: z.string(),
  description: z.string(),
  seoTitle: z.string().nullable().optional(),
  seoDescription: z.string().nullable().optional(),
  image: z
    .object({
      url: z.string(),
      alt: z.string(),
      width: z.number(),
      height: z.number(),
      renditions: z.array(z.object({ width: z.number().int(), url: z.string() })),
    })
    .nullable()
    .optional(),
});
export type StorefrontCollection = z.infer<typeof storefrontCollectionSchema>;

/** The collections index in one call: each collection's live product count and newest product. */
export const storefrontCollectionsOverviewSchema = z.object({
  all: z.object({ productCount: z.number().int(), newest: productCardSchema.nullable() }),
  collections: z.array(
    storefrontCollectionSchema.extend({
      productCount: z.number().int(),
      newest: productCardSchema.nullable(),
    }),
  ),
});
export type StorefrontCollectionsOverview = z.infer<typeof storefrontCollectionsOverviewSchema>;

export const addToCartInputSchema = z.strictObject({
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(99).default(1),
  /** Answers to the product's customizations; lines with different answers stay separate. */
  customization: customizationSelectionSchema,
});

export const updateCartLineInputSchema = z.strictObject({
  quantity: z.number().int().min(0).max(99),
});

export const cartLineSchema = z.object({
  id: z.uuid(),
  variantId: z.uuid(),
  productTitle: z.string(),
  productHandle: z.string(),
  variantTitle: z.string(),
  imageUrl: z.string().nullable(),
  /** Smaller WebP copies of the line image for `srcset` (narrowest first). */
  imageRenditions: z.array(z.object({ width: z.number().int(), url: z.string() })).optional(),
  unitPrice: z.number().int(),
  quantity: z.number().int(),
  lineTotal: z.number().int(),
  available: z.boolean(),
  /** Largest quantity that can be ordered right now (null = unlimited). */
  maxQuantity: z.number().int().nullable(),
  /** Customizations on this line; their prices are included in unitPrice. */
  properties: z.array(linePropertySchema).optional(),
});
export type CartLine = z.infer<typeof cartLineSchema>;

export const cartSchema = z.object({
  id: z.uuid(),
  currency: z.string(),
  lines: z.array(cartLineSchema),
  itemCount: z.number().int(),
  subtotal: z.number().int(),
  /** Human-readable notices, e.g. items that went out of stock. */
  warnings: z.array(z.string()),
});
export type Cart = z.infer<typeof cartSchema>;

export const createdCartSchema = z.object({ token: z.string(), cart: cartSchema });
export type CreatedCart = z.infer<typeof createdCartSchema>;

const sitemapEntrySchema = z.object({ handle: z.string(), updatedAt: z.iso.datetime() });
/** Published, linkable content for sitemap.xml. */
export const storefrontSitemapSchema = z.object({
  products: z.array(sitemapEntrySchema),
  collections: z.array(sitemapEntrySchema),
  pages: z.array(sitemapEntrySchema),
  posts: z.array(sitemapEntrySchema),
  policies: z.array(z.string()),
});
export type StorefrontSitemap = z.infer<typeof storefrontSitemapSchema>;

export const storefrontPasswordInputSchema = z.strictObject({
  password: z.string().min(1).max(100),
});

/** Storefront newsletter sign-up: subscribes the email to the store's marketing list. */
export const newsletterSignupSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
export type NewsletterSignup = z.infer<typeof newsletterSignupSchema>;
