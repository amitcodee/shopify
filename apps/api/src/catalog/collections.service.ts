import { randomUUID } from 'node:crypto';
import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Collection as CollectionDto, collectionInputSchema } from '@repo/contracts';
import type { Collection, TenantTx } from '@repo/db';
import type { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { TenantDb } from '../database/database.module.js';
import { ImageProcessor } from '../storage/image-processor.js';
import { imageKeys, OBJECT_STORAGE, type ObjectStorage, renditionKey } from '../storage/storage.js';
import { MediaUrls } from '../storage/storage.module.js';
import { uniqueHandle } from './handles.js';
import { imageRenditions } from './product-mapper.js';

type CollectionInput = z.output<typeof collectionInputSchema>;

/** Stored files of a collection's cover image (none without one). */
function coverKeys(c: Pick<Collection, 'imageStorageKey' | 'imageWidths'>): string[] {
  return c.imageStorageKey
    ? imageKeys({ storageKey: c.imageStorageKey, renditionWidths: c.imageWidths })
    : [];
}

@Injectable()
export class CollectionsService {
  private readonly logger = new Logger(CollectionsService.name);

  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly images: ImageProcessor,
    private readonly media: MediaUrls,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  /** Product ids in a collection: manual membership, or ACTIVE products with the rule tag. */
  static async productIds(
    tx: TenantTx,
    collection: Collection,
    onlyActive = false,
  ): Promise<string[]> {
    if (collection.ruleTag) {
      const rows = await tx.product.findMany({
        where: { storeId: collection.storeId, status: 'ACTIVE', tags: { has: collection.ruleTag } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: { id: true },
        take: 500,
      });
      return rows.map((r) => r.id);
    }
    const rows = await tx.collectionProduct.findMany({
      where: {
        collectionId: collection.id,
        storeId: collection.storeId,
        ...(onlyActive ? { product: { status: 'ACTIVE' } } : {}),
      },
      orderBy: { position: 'asc' },
      select: { productId: true },
    });
    return rows.map((r) => r.productId);
  }

  /**
   * `productIds` for many rule tags at once: per tag, the newest 500 ACTIVE products carrying it
   * (the same rule and cap as `productIds`), in one query instead of one per collection.
   */
  static async ruleMembers(
    tx: TenantTx,
    storeId: string,
    tags: string[],
  ): Promise<Map<string, string[]>> {
    const unique = [...new Set(tags)];
    const byTag = new Map<string, string[]>(unique.map((t) => [t, []]));
    if (!unique.length) return byTag;
    const rows = await tx.$queryRaw<{ tag: string; id: string }[]>`
      SELECT t.tag, p.id
      FROM unnest(${unique}::text[]) AS t(tag)
      CROSS JOIN LATERAL (
        SELECT id, "createdAt" FROM "Product"
        WHERE "storeId" = ${storeId}::uuid AND status = 'ACTIVE' AND t.tag = ANY(tags)
        ORDER BY "createdAt" DESC, id DESC
        LIMIT 500
      ) p
      ORDER BY t.tag, p."createdAt" DESC, p.id DESC`;
    for (const r of rows) byTag.get(r.tag)?.push(r.id);
    return byTag;
  }

  private async toDto(tx: TenantTx, c: Collection, withProducts = false): Promise<CollectionDto> {
    const ids = await CollectionsService.productIds(tx, c);
    if (!withProducts || ids.length === 0) return this.dto(c, ids);
    const first = ids.slice(0, 250);
    const rows = await tx.product.findMany({
      where: { storeId: c.storeId, id: { in: first } },
      select: {
        id: true,
        title: true,
        status: true,
        images: {
          orderBy: { position: 'asc' },
          take: 1,
          select: { storageKey: true, renditionWidths: true },
        },
      },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    const products = first.flatMap((id) => {
      const p = byId.get(id);
      if (!p) return [];
      const img = p.images[0];
      const thumb = img
        ? img.renditionWidths.includes(200)
          ? renditionKey(img.storageKey, 200)
          : img.storageKey
        : null;
      return [
        {
          id: p.id,
          title: p.title,
          status: p.status,
          thumbnailUrl: thumb ? this.media.url(thumb) : null,
        },
      ];
    });
    return { ...this.dto(c, ids), products };
  }

  private dto(c: Collection, productIds: string[]): CollectionDto {
    return {
      seoTitle: c.seoTitle,
      seoDescription: c.seoDescription,
      image:
        c.imageStorageKey && c.imageWidth && c.imageHeight
          ? {
              url: this.media.url(c.imageStorageKey),
              alt: c.imageAlt,
              width: c.imageWidth,
              height: c.imageHeight,
              renditions: imageRenditions(
                { storageKey: c.imageStorageKey, renditionWidths: c.imageWidths },
                this.media,
              ),
            }
          : null,
      products: [],
      id: c.id,
      title: c.title,
      handle: c.handle,
      description: c.description,
      ruleTag: c.ruleTag,
      published: c.published,
      productCount: productIds.length,
      productIds,
      updatedAt: c.updatedAt.toISOString(),
    };
  }

  list(storeId: string): Promise<CollectionDto[]> {
    return this.tenantDb.run(storeId, async (tx) => {
      const rows = await tx.collection.findMany({ where: { storeId }, orderBy: { title: 'asc' } });
      // Manual collections share one query, and so do rule collections (audit API-06).
      const manual = rows.filter((c) => !c.ruleTag).map((c) => c.id);
      const links = manual.length
        ? await tx.collectionProduct.findMany({
            where: { storeId, collectionId: { in: manual } },
            orderBy: { position: 'asc' },
            select: { collectionId: true, productId: true },
          })
        : [];
      const members = new Map<string, string[]>();
      for (const link of links) {
        const ids = members.get(link.collectionId);
        if (ids) ids.push(link.productId);
        else members.set(link.collectionId, [link.productId]);
      }
      const byTag = await CollectionsService.ruleMembers(
        tx,
        storeId,
        rows.flatMap((c) => (c.ruleTag ? [c.ruleTag] : [])),
      );
      return rows.map((c) =>
        this.dto(c, (c.ruleTag ? byTag.get(c.ruleTag) : members.get(c.id)) ?? []),
      );
    });
  }

  get(storeId: string, id: string): Promise<CollectionDto> {
    return this.tenantDb.run(storeId, async (tx) =>
      this.toDto(tx, await this.find(tx, storeId, id), true),
    );
  }

  create(storeId: string, input: CollectionInput, actor: AuthUser, meta: RequestMeta) {
    return this.tenantDb.run(storeId, async (tx) => {
      const handle = await uniqueHandle(input.handle, input.title, async (h) =>
        Boolean(await tx.collection.findFirst({ where: { storeId, handle: h } })),
      );
      const created = await tx.collection.create({
        data: {
          storeId,
          title: input.title,
          handle,
          description: input.description,
          ruleTag: input.ruleTag ?? null,
          published: input.published,
          seoTitle: input.seoTitle ?? null,
          seoDescription: input.seoDescription ?? null,
          imageAlt: input.imageAlt ?? '',
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'collection.created',
        entityType: 'collection',
        entityId: created.id,
        data: { title: created.title },
        meta,
      });
      return this.toDto(tx, created);
    });
  }

  update(storeId: string, id: string, input: CollectionInput, actor: AuthUser, meta: RequestMeta) {
    return this.tenantDb.run(storeId, async (tx) => {
      const existing = await this.find(tx, storeId, id);
      const handle =
        input.handle && input.handle !== existing.handle
          ? await uniqueHandle(input.handle, input.title, async (h) =>
              Boolean(await tx.collection.findFirst({ where: { storeId, handle: h } })),
            )
          : existing.handle;
      const updated = await tx.collection.update({
        where: { id },
        data: {
          title: input.title,
          handle,
          description: input.description,
          ruleTag: input.ruleTag ?? null,
          published: input.published,
          ...(input.seoTitle !== undefined && { seoTitle: input.seoTitle }),
          ...(input.seoDescription !== undefined && { seoDescription: input.seoDescription }),
          ...(input.imageAlt !== undefined && { imageAlt: input.imageAlt }),
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'collection.updated',
        entityType: 'collection',
        entityId: id,
        meta,
      });
      return this.toDto(tx, updated, true);
    });
  }

  /** Sets (or replaces) the cover image; the old files are deleted after the switch. */
  async setImage(
    storeId: string,
    id: string,
    file: Buffer,
    alt: string | undefined,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<CollectionDto> {
    await this.tenantDb.run(storeId, (tx) => this.find(tx, storeId, id));
    const image = await this.images.process(file);
    const key = `stores/${storeId}/collections/${randomUUID()}.webp`;
    const widths = image.renditions.map((r) => r.width);
    const newKeys = imageKeys({ storageKey: key, renditionWidths: widths });
    let oldKeys: string[] = [];
    try {
      await this.storage.put(key, image.data, 'image/webp');
      for (const r of image.renditions) {
        await this.storage.put(renditionKey(key, r.width), r.data, 'image/webp');
      }
      const dto = await this.tenantDb.run(storeId, async (tx) => {
        const existing = await this.find(tx, storeId, id);
        oldKeys = coverKeys(existing);
        const updated = await tx.collection.update({
          where: { id },
          data: {
            imageStorageKey: key,
            imageWidth: image.width,
            imageHeight: image.height,
            imageWidths: widths,
            ...(alt !== undefined && { imageAlt: alt }),
          },
        });
        await this.audit.record(tx, {
          storeId,
          actorUserId: actor.id,
          action: 'collection.image_set',
          entityType: 'collection',
          entityId: id,
          meta,
        });
        return this.toDto(tx, updated, true);
      });
      await this.deleteFiles(oldKeys);
      return dto;
    } catch (error) {
      await this.deleteFiles(newKeys);
      throw error;
    }
  }

  async removeImage(
    storeId: string,
    id: string,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<CollectionDto> {
    let oldKeys: string[] = [];
    const dto = await this.tenantDb.run(storeId, async (tx) => {
      const existing = await this.find(tx, storeId, id);
      oldKeys = coverKeys(existing);
      const updated = await tx.collection.update({
        where: { id },
        data: { imageStorageKey: null, imageWidth: null, imageHeight: null, imageWidths: [] },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'collection.image_removed',
        entityType: 'collection',
        entityId: id,
        meta,
      });
      return this.toDto(tx, updated, true);
    });
    await this.deleteFiles(oldKeys);
    return dto;
  }

  private async deleteFiles(keys: string[]): Promise<void> {
    for (const key of keys) {
      try {
        await this.storage.delete(key);
      } catch (error) {
        this.logger.warn(`Could not delete ${key}: ${String(error)}`);
      }
    }
  }

  setProducts(
    storeId: string,
    id: string,
    productIds: string[],
    actor: AuthUser,
    meta: RequestMeta,
  ) {
    return this.tenantDb.run(storeId, async (tx) => {
      const collection = await this.find(tx, storeId, id);
      if (collection.ruleTag) {
        throw new BadRequestException('Automated collections are filled by their tag rule.');
      }
      const unique = [...new Set(productIds)];
      const found = await tx.product.count({ where: { storeId, id: { in: unique } } });
      if (found !== unique.length) throw new BadRequestException('Unknown product id.');

      await tx.collectionProduct.deleteMany({ where: { collectionId: id, storeId } });
      await tx.collectionProduct.createMany({
        data: unique.map((productId, position) => ({
          storeId,
          collectionId: id,
          productId,
          position,
        })),
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'collection.products_set',
        entityType: 'collection',
        entityId: id,
        data: { count: unique.length },
        meta,
      });
      return this.toDto(tx, collection, true);
    });
  }

  async remove(storeId: string, id: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    let keys: string[] = [];
    await this.tenantDb.run(storeId, async (tx) => {
      const collection = await this.find(tx, storeId, id);
      keys = coverKeys(collection);
      await tx.collection.delete({ where: { id } });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'collection.deleted',
        entityType: 'collection',
        entityId: id,
        data: { title: collection.title },
        meta,
      });
    });
    await this.deleteFiles(keys);
  }

  private async find(tx: TenantTx, storeId: string, id: string): Promise<Collection> {
    const collection = await tx.collection.findFirst({ where: { id, storeId } });
    if (!collection) throw new NotFoundException('Collection not found.');
    return collection;
  }
}
