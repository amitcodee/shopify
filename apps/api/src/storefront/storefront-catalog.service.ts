import { createHash, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  ProductCard,
  ProductCardPage,
  Shop,
  StorefrontCollection,
  StorefrontCollectionsOverview,
  StorefrontProduct,
  StorefrontProductQuery,
  StorefrontSitemap,
} from '@repo/contracts';
import {
  codAllowedAtPincode,
  type DeliveryCheck,
  deliversToPincode,
  normalizePincode,
  parseCustomizations,
  ratingOf,
  readDeliverySettings,
  stateForPincode,
} from '@repo/contracts';
import { Prisma, type TenantTx } from '@repo/db';
import { decryptSecret, verifyToken } from '../common/crypto.js';
import { ENV, type Env, decryptionKeys } from '../config/env.js';
import { TenantDb } from '../database/database.module.js';
import { imageRenditions, mediaFields } from '../catalog/product-mapper.js';
import { PRODUCT_PREVIEW_PURPOSE } from '../catalog/products.service.js';
import { LIVE_PRODUCT_SQL, liveProductWhere } from '../catalog/product-visibility.js';
import { OnlineStoreService } from '../online-store/online-store.service.js';
import { MediaUrls } from '../storage/storage.module.js';
import { storefrontAccessToken } from './storefront.guard.js';
import { type ShopContext, shopPrice } from './store-resolver.js';

interface CardRow {
  id: string;
  title: string;
  handle: string;
  min_price: number;
  max_price: number;
  compare_at: number | null;
  available: boolean;
  image_key: string | null;
  image_alt: string | null;
  image_widths: number[] | null;
  second_image_key: string | null;
  second_image_widths: number[] | null;
  published_at: Date | null;
  review_count: number;
  rating_sum: number;
}

/** Whether the store's New arrival badges app marks a product published at `publishedAt`. */
function isNewArrival(shop: ShopContext, publishedAt: Date | null): boolean {
  const badges = shop.apps.productBadges;
  if (!badges.enabled || !publishedAt) return false;
  return Date.now() - publishedAt.getTime() <= badges.newDays * 24 * 60 * 60 * 1000;
}

/** "fabric_weight" -> "Fabric weight" (storefront label of a custom field). */
export function humanizeKey(key: string): string {
  const words = key.replace(/_+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Splits free text into search words. A plural's trailing "s" is dropped ("shirts" -> "shirt")
 * so prefix matching also finds the singular; the plural still matches.
 */
export function searchWords(input: string): string[] {
  const words = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .match(/[\p{L}\p{N}]+/gu);
  return (words ?? [])
    .slice(0, 8)
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
}

/** Turns free text into a prefix-matching tsquery: "blue sho" -> "blue:* & sho:*". */
export function toPrefixTsQuery(input: string): string | null {
  const words = searchWords(input);
  return words.length === 0 ? null : words.map((w) => `${w}:*`).join(' & ');
}

export function isVariantAvailable(v: {
  trackInventory: boolean;
  allowBackorder: boolean;
  inventoryQuantity: number;
}): boolean {
  return !v.trackInventory || v.allowBackorder || v.inventoryQuantity > 0;
}

const COLLECTION_SELECT = {
  title: true,
  handle: true,
  description: true,
  seoTitle: true,
  seoDescription: true,
  imageStorageKey: true,
  imageAlt: true,
  imageWidth: true,
  imageHeight: true,
  imageWidths: true,
} satisfies Prisma.CollectionSelect;

/** Most collections a storefront lists at once. */
export const STOREFRONT_COLLECTIONS_LIMIT = 250;

@Injectable()
export class StorefrontCatalogService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly media: MediaUrls,
    private readonly onlineStore: OnlineStoreService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** "Do you deliver to 411001?" for the product page: delivery, cash on delivery, estimate. */
  async deliveryCheck(shop: ShopContext, pincode: string): Promise<DeliveryCheck> {
    const pin = normalizePincode(pincode);
    if (!pin) throw new BadRequestException('Enter a valid 6-digit PIN code.');
    const store = await this.tenantDb.run(shop.id, (tx) =>
      tx.store.findUniqueOrThrow({
        where: { id: shop.id },
        select: { codEnabled: true, deliverySettings: true },
      }),
    );
    const settings = readDeliverySettings(store.deliverySettings);
    const delivers = deliversToPincode(settings, pin);
    return {
      pincode: pin,
      delivers,
      cashOnDelivery:
        delivers &&
        store.codEnabled &&
        shop.currency === shop.baseCurrency &&
        codAllowedAtPincode(settings, pin),
      state: stateForPincode(pin),
      estimate:
        delivers && settings.minDays !== null && settings.maxDays !== null
          ? { minDays: settings.minDays, maxDays: settings.maxDays }
          : null,
    };
  }

  async shop(shop: ShopContext, locked = false): Promise<Shop> {
    return this.tenantDb.run(shop.id, async (tx) => {
      if (locked) {
        // The password page shows only the store's name, message and branding.
        return {
          name: shop.name,
          subdomain: shop.subdomain,
          currency: shop.currency,
          contactEmail: shop.contactEmail,
          collections: [],
          theme: shop.theme,
          apps: shop.apps,
          menus: { main: [], footer: [] },
          policies: [],
          locked: true,
          passwordMessage: shop.passwordMessage,
          baseCurrency: shop.baseCurrency,
          currencies: [],
          pricesIncludeTax: shop.pricesIncludeTax,
          onTrial: false,
        };
      }
      const collections = await tx.collection.findMany({
        where: { storeId: shop.id, published: true },
        orderBy: { title: 'asc' },
        select: { title: true, handle: true },
        take: 20,
      });
      const navigation = await this.onlineStore.storefrontNavigation(tx, shop.id, collections);
      // Read on every request (not cached with the route) so the badge goes the moment they pay.
      const subscription = await tx.subscription.findUnique({
        where: { storeId: shop.id },
        select: { status: true },
      });
      return {
        name: shop.name,
        subdomain: shop.subdomain,
        currency: shop.currency,
        contactEmail: shop.contactEmail,
        collections,
        theme: shop.theme,
        apps: shop.apps,
        ...navigation,
        locked: false,
        passwordMessage: '',
        baseCurrency: shop.baseCurrency,
        currencies: [shop.baseCurrency, ...shop.presentmentCurrencies.map((c) => c.currency)],
        pricesIncludeTax: shop.pricesIncludeTax,
        onTrial: subscription?.status === 'TRIALING',
      };
    });
  }

  /** Checks the storefront password; the token proves it on later requests. */
  async unlock(shop: ShopContext, password: string): Promise<{ accessToken: string }> {
    const store = await this.tenantDb.run(shop.id, (tx) =>
      tx.store.findUniqueOrThrow({ where: { id: shop.id } }),
    );
    const current = store.storefrontPasswordEncrypted
      ? decryptSecret(decryptionKeys(this.env), store.storefrontPasswordEncrypted)
      : null;
    const a = createHash('sha256').update(password).digest();
    const b = createHash('sha256')
      .update(current ?? '')
      .digest();
    if (!shop.accessVersion || !current || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('That password is not right.');
    }
    return {
      accessToken: storefrontAccessToken(
        this.env.STOREFRONT_SHARED_SECRET,
        shop.id,
        shop.accessVersion,
      ),
    };
  }

  /** Everything a crawler may index (capped; large catalogs list their newest items first). */
  sitemap(shop: ShopContext): Promise<StorefrontSitemap> {
    return this.tenantDb.run(shop.id, async (tx) => {
      const select = { handle: true, updatedAt: true } as const;
      const [products, collections, pages, policies, posts] = await Promise.all([
        tx.product.findMany({
          where: { storeId: shop.id, ...liveProductWhere() },
          orderBy: { updatedAt: 'desc' },
          select,
          take: 5000,
        }),
        tx.collection.findMany({
          where: { storeId: shop.id, published: true },
          select,
          take: 1000,
        }),
        tx.page.findMany({ where: { storeId: shop.id, published: true }, select, take: 1000 }),
        tx.storePolicy.findMany({ where: { storeId: shop.id }, select: { kind: true } }),
        tx.blogPost.findMany({
          where: { storeId: shop.id, noindex: false, publishedAt: { not: null, lte: new Date() } },
          orderBy: { publishedAt: 'desc' },
          select,
          take: 1000,
        }),
      ]);
      const entry = (r: { handle: string; updatedAt: Date }) => ({
        handle: r.handle,
        updatedAt: r.updatedAt.toISOString(),
      });
      return {
        products: products.map(entry),
        collections: collections.map(entry),
        pages: pages.map(entry),
        posts: posts.map(entry),
        policies: policies.map((p) => p.kind.toLowerCase()),
      };
    });
  }

  async listProducts(shop: ShopContext, query: StorefrontProductQuery): Promise<ProductCardPage> {
    return this.tenantDb.run(shop.id, async (tx) => {
      const filters: Prisma.Sql[] = [Prisma.sql`p."storeId" = ${shop.id}::uuid`, LIVE_PRODUCT_SQL];

      if (query.collection) {
        const collection = await tx.collection.findFirst({
          where: { storeId: shop.id, handle: query.collection, published: true },
        });
        if (!collection) throw new NotFoundException('Collection not found.');
        filters.push(
          collection.ruleTag
            ? Prisma.sql`p.tags @> ARRAY[${collection.ruleTag}]::text[]`
            : Prisma.sql`p.id IN (SELECT cp."productId" FROM "CollectionProduct" cp WHERE cp."collectionId" = ${collection.id}::uuid)`,
        );
      }

      if (query.inStock) {
        filters.push(
          Prisma.sql`EXISTS (SELECT 1 FROM "ProductVariant" sv WHERE sv."productId" = p.id AND (NOT sv."trackInventory" OR sv."allowBackorder" OR sv."inventoryQuantity" > 0))`,
        );
      }

      const tsQuery = query.q ? toPrefixTsQuery(query.q) : null;
      if (query.q && !tsQuery) {
        return { items: [], page: query.page, pageSize: query.pageSize, total: 0 };
      }
      const document = Prisma.sql`p."searchVector"`;
      // Every word must match: as a word prefix anywhere, or inside the title ("coat" finds
      // "Overcoat"). Words are letters and digits only, so they carry no LIKE wildcards.
      for (const word of query.q ? searchWords(query.q) : []) {
        filters.push(
          Prisma.sql`(${document} @@ to_tsquery('simple', ${`${word}:*`}) OR p.title ILIKE ${`%${word}%`})`,
        );
      }

      const where = Prisma.join(filters, ' AND ');
      const order = this.orderBy(query.sort, tsQuery, document);

      // Pick the page first: only price sorts need every product's variants, and the other sorts
      // can read the page straight from an index.
      const skip = (query.page - 1) * query.pageSize;
      const pageRows =
        query.sort === 'price-asc' || query.sort === 'price-desc'
          ? await tx.$queryRaw<{ id: string }[]>`
              SELECT p.id, MIN(v.price) AS min_price, MAX(v.price) AS max_price
              FROM "Product" p
              JOIN "ProductVariant" v ON v."productId" = p.id
              WHERE ${where}
              GROUP BY p.id
              ORDER BY ${order}
              LIMIT ${query.pageSize} OFFSET ${skip}`
          : await tx.$queryRaw<{ id: string }[]>`
              SELECT p.id
              FROM "Product" p
              WHERE ${where}
                AND EXISTS (SELECT 1 FROM "ProductVariant" e WHERE e."productId" = p.id)
              ORDER BY ${order}
              LIMIT ${query.pageSize} OFFSET ${skip}`;
      const ids = pageRows.map((r) => r.id);

      const details = await this.cardRows(tx, ids);
      const byId = new Map(details.map((r) => [r.id, r]));
      const rows = ids.flatMap((id) => byId.get(id) ?? []);

      const [counted] = await tx.$queryRaw<{ count: number }[]>`
        SELECT COUNT(*)::int AS count FROM "Product" p WHERE ${where}`;

      return {
        items: rows.map((r) => this.toCard(shop, r)),
        page: query.page,
        pageSize: query.pageSize,
        total: counted?.count ?? 0,
      };
    });
  }

  /**
   * A live product by handle. A valid admin preview token for this product shows it whatever
   * its status (draft, scheduled or archived), flagged `preview`.
   */
  async getProduct(
    shop: ShopContext,
    handle: string,
    previewToken?: string,
  ): Promise<StorefrontProduct> {
    const preview = previewToken
      ? verifyToken<{ s: string; pid: string }>(
          this.env.APP_ENCRYPTION_KEY,
          PRODUCT_PREVIEW_PURPOSE,
          previewToken,
        )
      : null;
    const previewId =
      preview && preview.s === shop.id && typeof preview.pid === 'string' ? preview.pid : null;
    const product = await this.tenantDb.run(shop.id, (tx) =>
      tx.product.findFirst({
        where: previewId
          ? { storeId: shop.id, handle, id: previewId }
          : { storeId: shop.id, handle, ...liveProductWhere() },
        include: {
          options: { orderBy: { position: 'asc' } },
          variants: {
            orderBy: { position: 'asc' },
            include: {
              components: {
                orderBy: { position: 'asc' },
                include: {
                  component: {
                    select: {
                      title: true,
                      price: true,
                      product: { select: { title: true, handle: true } },
                    },
                  },
                },
              },
            },
          },
          images: { orderBy: { position: 'asc' } },
          metafields: { where: { showOnStorefront: true }, orderBy: { position: 'asc' } },
        },
      }),
    );
    if (!product) throw new NotFoundException('Product not found.');
    return {
      id: product.id,
      title: product.title,
      handle: product.handle,
      description: product.description,
      vendor: product.vendor,
      productType: product.productType,
      tags: product.tags,
      isGiftCard: product.isGiftCard,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
      isBundle: product.isBundle,
      options: product.options.map((o) => ({
        name: o.name,
        values: o.values,
        style: o.style === 'dropdown' || o.style === 'swatches' ? o.style : 'buttons',
        swatches: o.swatches,
      })),
      // Field by field: cost, customs data and stock counts stay admin-only.
      variants: product.variants.map((v) => ({
        id: v.id,
        title: v.title,
        options: v.options,
        price: shopPrice(shop, v.price),
        compareAtPrice: v.compareAtPrice === null ? null : shopPrice(shop, v.compareAtPrice),
        available: isVariantAvailable(v),
        sku: v.sku,
        imageId: v.imageId,
        ...(product.isBundle && {
          components: v.components.map((c) => ({
            productTitle: c.component.product.title,
            productHandle: c.component.product.handle,
            variantTitle: c.component.title,
            quantity: c.quantity,
          })),
          componentsPrice: shopPrice(
            shop,
            v.components.reduce((sum, c) => sum + c.component.price * c.quantity, 0),
          ),
        }),
      })),
      customizations: parseCustomizations(product.customizations).map((field) => ({
        ...field,
        price: shopPrice(shop, field.price),
        choices: field.choices.map((c) => ({ ...c, price: shopPrice(shop, c.price) })),
      })),
      images: product.images.map((i) => ({
        id: i.id,
        url: this.media.url(i.storageKey),
        alt: i.alt || product.title,
        width: i.width,
        height: i.height,
        renditions: imageRenditions(i, this.media),
        ...mediaFields(i, this.media),
      })),
      ...(previewId && { preview: true }),
      specs: product.metafields.map((m) => ({
        key: m.key,
        label: humanizeKey(m.key),
        type: m.type,
        value: m.value,
      })),
      rating: shop.apps.productReviews.enabled
        ? ratingOf(product.reviewCount, product.ratingSum)
        : null,
    };
  }

  async collections(shop: ShopContext): Promise<StorefrontCollection[]> {
    return this.tenantDb
      .run(shop.id, (tx) =>
        tx.collection.findMany({
          where: { storeId: shop.id, published: true },
          orderBy: [{ title: 'asc' }, { id: 'asc' }],
          select: COLLECTION_SELECT,
          // Public and unauthenticated: bound the response (audit API-07).
          take: STOREFRONT_COLLECTIONS_LIMIT,
        }),
      )
      .then((rows) => rows.map((c) => this.collectionDto(c)));
  }

  /**
   * Every published collection with its live product count and newest product, in one
   * transaction and three queries, instead of a product listing per collection.
   */
  async collectionsOverview(shop: ShopContext): Promise<StorefrontCollectionsOverview> {
    return this.tenantDb.run(shop.id, async (tx) => {
      const collections = await tx.collection.findMany({
        where: { storeId: shop.id, published: true },
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
        select: { ...COLLECTION_SELECT, id: true, ruleTag: true },
        take: STOREFRONT_COLLECTIONS_LIMIT,
      });
      const live = Prisma.sql`p."storeId" = ${shop.id}::uuid AND ${LIVE_PRODUCT_SQL}
        AND EXISTS (SELECT 1 FROM "ProductVariant" e WHERE e."productId" = p.id)`;
      const newestFirst = Prisma.sql`p."publishedAt" DESC NULLS LAST, p."createdAt" DESC, p.id`;
      const [all] = await tx.$queryRaw<{ count: number; newest: string | null }[]>`
        SELECT COUNT(*)::int AS count, (array_agg(p.id ORDER BY ${newestFirst}))[1]::text AS newest
        FROM "Product" p WHERE ${live}`;
      const ids = collections.map((c) => c.id);
      const stats = ids.length
        ? await tx.$queryRaw<{ id: string; count: number; newest: string | null }[]>`
            SELECT c.id::text AS id, x.count, x.newest
            FROM "Collection" c
            CROSS JOIN LATERAL (
              SELECT COUNT(*)::int AS count,
                (array_agg(p.id ORDER BY ${newestFirst}))[1]::text AS newest
              FROM "Product" p
              WHERE ${live} AND (
                CASE WHEN c."ruleTag" IS NOT NULL THEN p.tags @> ARRAY[c."ruleTag"]::text[]
                ELSE p.id IN (SELECT cp."productId" FROM "CollectionProduct" cp WHERE cp."collectionId" = c.id) END
              )
            ) x
            WHERE c."storeId" = ${shop.id}::uuid AND c.id = ANY(${ids}::uuid[])`
        : [];
      const productIds = [all?.newest, ...stats.map((s) => s.newest)].filter((id): id is string =>
        Boolean(id),
      );
      const cards = new Map(
        (await this.cardRows(tx, [...new Set(productIds)])).map((r) => [
          r.id,
          this.toCard(shop, r),
        ]),
      );
      const byId = new Map(stats.map((s) => [s.id, s]));
      return {
        all: {
          productCount: all?.count ?? 0,
          newest: (all?.newest && cards.get(all.newest)) || null,
        },
        collections: collections.map((c) => {
          const s = byId.get(c.id);
          return {
            ...this.collectionDto(c),
            productCount: s?.count ?? 0,
            newest: (s?.newest && cards.get(s.newest)) || null,
          };
        }),
      };
    });
  }

  private collectionDto(c: Prisma.CollectionGetPayload<{ select: typeof COLLECTION_SELECT }>) {
    return {
      title: c.title,
      handle: c.handle,
      description: c.description,
      seoTitle: c.seoTitle,
      seoDescription: c.seoDescription,
      image:
        c.imageStorageKey && c.imageWidth && c.imageHeight
          ? {
              url: this.media.url(c.imageStorageKey),
              alt: c.imageAlt || c.title,
              width: c.imageWidth,
              height: c.imageHeight,
              renditions: imageRenditions(
                { storageKey: c.imageStorageKey, renditionWidths: c.imageWidths },
                this.media,
              ),
            }
          : null,
    };
  }

  async collection(shop: ShopContext, handle: string): Promise<StorefrontCollection> {
    const collection = await this.tenantDb.run(shop.id, (tx: TenantTx) =>
      tx.collection.findFirst({
        where: { storeId: shop.id, handle, published: true },
        select: COLLECTION_SELECT,
      }),
    );
    if (!collection) throw new NotFoundException('Collection not found.');
    return this.collectionDto(collection);
  }

  private orderBy(
    sort: StorefrontProductQuery['sort'],
    tsQuery: string | null,
    document: Prisma.Sql,
  ) {
    switch (sort) {
      case 'price-asc':
        return Prisma.sql`min_price ASC, p.id`;
      case 'price-desc':
        return Prisma.sql`max_price DESC, p.id`;
      case 'title':
        return Prisma.sql`p.title ASC, p.id`;
      default:
        return tsQuery
          ? Prisma.sql`ts_rank(${document}, to_tsquery('simple', ${tsQuery})) DESC, p.id`
          : Prisma.sql`p."publishedAt" DESC NULLS LAST, p."createdAt" DESC, p.id`;
    }
  }

  /**
   * Newsletter sign-up: records marketing consent on the store's customer for this email,
   * creating a guest customer when needed. The response never reveals whether one existed.
   */
  async subscribe(shop: ShopContext, email: string): Promise<void> {
    await this.tenantDb.run(shop.id, (tx) =>
      tx.customer.upsert({
        where: { storeId_email: { storeId: shop.id, email } },
        create: { storeId: shop.id, email, acceptsMarketing: true },
        update: { acceptsMarketing: true },
      }),
    );
  }

  /**
   * Cards for the given product ids that are live in the storefront, in the order given
   * (wishlist). Ids of hidden or deleted products are skipped.
   */
  async cards(shop: ShopContext, ids: string[]): Promise<ProductCard[]> {
    if (ids.length === 0) return [];
    return this.tenantDb.run(shop.id, async (tx) => {
      const live = await tx.$queryRaw<{ id: string }[]>`
        SELECT p.id FROM "Product" p
        WHERE p."storeId" = ${shop.id}::uuid AND p.id = ANY(${ids}::uuid[]) AND ${LIVE_PRODUCT_SQL}`;
      const liveIds = new Set(live.map((r) => r.id));
      const rows = await this.cardRows(
        tx,
        ids.filter((id) => liveIds.has(id)),
      );
      const byId = new Map(rows.map((r) => [r.id, r]));
      return ids.flatMap((id) => {
        const row = byId.get(id);
        return row ? [this.toCard(shop, row)] : [];
      });
    });
  }

  private cardRows(tx: TenantTx, ids: string[]): Promise<CardRow[]> {
    return tx.$queryRaw<CardRow[]>`
        SELECT p.id, p.title, p.handle, p."publishedAt" AS published_at,
               p."reviewCount" AS review_count, p."ratingSum" AS rating_sum,
               MIN(v.price)::int AS min_price,
               MAX(v.price)::int AS max_price,
               MAX(v."compareAtPrice")::int AS compare_at,
               BOOL_OR(NOT v."trackInventory" OR v."allowBackorder" OR v."inventoryQuantity" > 0) AS available,
               (SELECT i."storageKey" FROM "ProductImage" i WHERE i."productId" = p.id ORDER BY i.position LIMIT 1) AS image_key,
               (SELECT i.alt FROM "ProductImage" i WHERE i."productId" = p.id ORDER BY i.position LIMIT 1) AS image_alt,
               (SELECT i."renditionWidths" FROM "ProductImage" i WHERE i."productId" = p.id ORDER BY i.position LIMIT 1) AS image_widths,
               (SELECT i."storageKey" FROM "ProductImage" i WHERE i."productId" = p.id ORDER BY i.position OFFSET 1 LIMIT 1) AS second_image_key,
               (SELECT i."renditionWidths" FROM "ProductImage" i WHERE i."productId" = p.id ORDER BY i.position OFFSET 1 LIMIT 1) AS second_image_widths
        FROM "Product" p
        JOIN "ProductVariant" v ON v."productId" = p.id
        WHERE p.id = ANY(${ids}::uuid[])
        GROUP BY p.id`;
  }

  private toCard(shop: ShopContext, r: CardRow): ProductCard {
    return {
      id: r.id,
      title: r.title,
      handle: r.handle,
      minPrice: shopPrice(shop, r.min_price),
      maxPrice: shopPrice(shop, r.max_price),
      compareAtPrice: r.compare_at === null ? null : shopPrice(shop, r.compare_at),
      available: r.available,
      publishedAt: r.published_at ? r.published_at.toISOString() : null,
      isNew: isNewArrival(shop, r.published_at),
      rating: shop.apps.productReviews.enabled ? ratingOf(r.review_count, r.rating_sum) : null,
      imageUrl: r.image_key ? this.media.url(r.image_key) : null,
      imageAlt: r.image_alt || r.title,
      secondImageUrl: r.second_image_key ? this.media.url(r.second_image_key) : null,
      imageRenditions: r.image_key
        ? imageRenditions(
            { storageKey: r.image_key, renditionWidths: r.image_widths ?? [] },
            this.media,
          )
        : [],
      secondImageRenditions: r.second_image_key
        ? imageRenditions(
            { storageKey: r.second_image_key, renditionWidths: r.second_image_widths ?? [] },
            this.media,
          )
        : [],
    };
  }
}
