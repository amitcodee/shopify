import type { TenantTx } from '@repo/db';
import type { MediaUrls } from '../storage/storage.module.js';

interface LineRef {
  productId: string | null;
  variantId: string | null;
}

/**
 * Thumbnails for order lines, keyed `${productId}:${variantId}`: the variant's own photo when it
 * has one, else the product's first photo (videos skipped). Picks the smallest stored rendition
 * at least `minWidth` px wide. Deleted products simply have no image.
 */
export async function lineImageUrls(
  tx: TenantTx,
  media: Pick<MediaUrls, 'url'>,
  lines: LineRef[],
  minWidth = 160,
): Promise<Map<string, string>> {
  const productIds = [...new Set(lines.flatMap((l) => (l.productId ? [l.productId] : [])))];
  const result = new Map<string, string>();
  if (productIds.length === 0) return result;
  const variantIds = [...new Set(lines.flatMap((l) => (l.variantId ? [l.variantId] : [])))];
  const variants = variantIds.length
    ? await tx.productVariant.findMany({
        where: { id: { in: variantIds } },
        select: { id: true, imageId: true },
      })
    : [];
  const variantImageIds = [...new Set(variants.flatMap((v) => (v.imageId ? [v.imageId] : [])))];
  type Img = { id: string; productId: string; storageKey: string; renditionWidths: number[] };
  // Only the first photo of each product and the variants' own photos, not every image of
  // every product (a catalogue item can have dozens).
  const [firsts, own] = await Promise.all([
    tx.$queryRaw<Img[]>`
      SELECT DISTINCT ON ("productId") id, "productId", "storageKey", "renditionWidths"
      FROM "ProductImage"
      WHERE "productId" = ANY(${productIds}::uuid[]) AND "mediaType" = 'image'
      ORDER BY "productId", position`,
    variantImageIds.length
      ? tx.productImage.findMany({
          where: { id: { in: variantImageIds }, mediaType: 'image' },
          select: { id: true, productId: true, storageKey: true, renditionWidths: true },
        })
      : Promise.resolve([] as Img[]),
  ]);
  const images = [...firsts, ...own];
  const url = (img: { storageKey: string; renditionWidths: number[] }) => {
    const width = [...img.renditionWidths].sort((x, y) => x - y).find((w) => w >= minWidth);
    return media.url(
      width ? `${img.storageKey.replace(/\.webp$/, '')}_w${width}.webp` : img.storageKey,
    );
  };
  const byId = new Map(images.map((i) => [i.id, i]));
  const firstOfProduct = new Map<string, (typeof images)[number]>();
  for (const img of images)
    if (!firstOfProduct.has(img.productId)) firstOfProduct.set(img.productId, img);
  const variantImage = new Map(variants.map((v) => [v.id, v.imageId]));
  for (const l of lines) {
    if (!l.productId) continue;
    const own = l.variantId ? byId.get(variantImage.get(l.variantId) ?? '') : undefined;
    const img = own ?? firstOfProduct.get(l.productId);
    if (img) result.set(lineImageKey(l), url(img));
  }
  return result;
}

export function lineImageKey(l: LineRef): string {
  return `${l.productId ?? ''}:${l.variantId ?? ''}`;
}
