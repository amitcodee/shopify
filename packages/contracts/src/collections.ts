import { z } from 'zod';
import { handleSchema } from './products.js';

export const collectionInputSchema = z.strictObject({
  title: z.string().trim().min(1, 'Enter a title').max(200),
  handle: handleSchema.optional(),
  description: z.string().max(5000).default(''),
  ruleTag: z
    .string()
    .trim()
    .toLowerCase()
    .max(40)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  published: z.boolean().default(true),
  seoTitle: z
    .string()
    .trim()
    .max(70)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  seoDescription: z
    .string()
    .trim()
    .max(320)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  /** Alt text of the cover image (the image itself is uploaded separately). */
  imageAlt: z.string().trim().max(512).optional(),
});
export type CollectionInput = z.input<typeof collectionInputSchema>;

export const collectionProductsInputSchema = z.strictObject({
  productIds: z.array(z.uuid()).max(500),
});

export const collectionSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  handle: z.string(),
  description: z.string(),
  ruleTag: z.string().nullable(),
  published: z.boolean(),
  productCount: z.number().int(),
  productIds: z.array(z.uuid()),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  /** Cover image (null when none). */
  image: z
    .object({
      url: z.string(),
      alt: z.string(),
      width: z.number().int(),
      height: z.number().int(),
      renditions: z.array(z.object({ width: z.number().int(), url: z.string() })),
    })
    .nullable(),
  /** The first products, for previews (detail endpoint only; empty in lists). */
  products: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      status: z.string(),
      thumbnailUrl: z.string().nullable(),
    }),
  ),
  updatedAt: z.iso.datetime(),
});
export type Collection = z.infer<typeof collectionSchema>;
