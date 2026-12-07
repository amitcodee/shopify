import type { INestApplication } from '@nestjs/common';
import {
  type Collection,
  type Product,
  PRODUCT_PREVIEW_HEADER,
  type ProductPreview,
  type StorefrontCollection,
  type StorefrontProduct,
} from '@repo/contracts';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RemoteImageFetcher } from '../src/catalog/image-fetcher.js';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  storefrontClient,
  type TestContext,
} from './utils.js';

type Merchant = Awaited<ReturnType<typeof merchantWithStore>>;

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#cc3366' } })
    .png()
    .toBuffer();

/** Smallest bytes the API accepts as MP4: an `ftyp` box header (it never decodes the video). */
const fakeMp4 = () =>
  Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(4096, 7)]);

/** Collects the raw response body (supertest would otherwise skip video bodies). */
const binary = (res: unknown, done: (err: Error | null, body: Buffer) => void) => {
  const stream = res as NodeJS.ReadableStream;
  const chunks: Buffer[] = [];
  stream.on('data', (c: Buffer) => chunks.push(c));
  stream.on('end', () => done(null, Buffer.concat(chunks)));
};

describe('Product videos, collection membership, previews and collection covers', () => {
  let ctx: TestContext;
  let fetcher: RemoteImageFetcher;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
    fetcher = (ctx.app as INestApplication).get(RemoteImageFetcher);
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(async () => {
    await ctx?.close();
  });

  const products = (m: Merchant) => `/api/v1/admin/stores/${m.store.id}/products`;
  const collections = (m: Merchant) => `/api/v1/admin/stores/${m.store.id}/collections`;
  const sfFor = (m: Merchant) => storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);

  async function createProduct(m: Merchant, body: Record<string, unknown>): Promise<Product> {
    const res = await ctx
      .http()
      .post(products(m))
      .set(m.auth)
      .send({ variants: [{ price: 1000 }], ...body });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    return res.body as Product;
  }

  it('uploads a video with its poster, serves it in ranges and plays it on the storefront', async () => {
    const m = await merchantWithStore(ctx);
    const product = await createProduct(m, { title: 'Kurta', status: 'ACTIVE' });

    const res = await ctx
      .http()
      .post(`${products(m)}/${product.id}/videos`)
      .set(m.auth)
      .field('alt', 'Kurta on a model')
      .attach('file', fakeMp4(), { filename: 'clip.mov', contentType: 'video/quicktime' })
      .attach('poster', await png(1280, 720), { filename: 'p.png', contentType: 'image/png' });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    const [video] = (res.body as Product).images;
    expect(video).toMatchObject({ mediaType: 'video', alt: 'Kurta on a model', width: 1280 });
    expect(video!.videoUrl).toMatch(/\/products\/[0-9a-f-]{36}\.mp4$/);

    const range = await ctx
      .http()
      .get(new URL(video!.videoUrl!).pathname)
      .set('Range', 'bytes=0-15')
      .buffer(true)
      .parse(binary)
      .expect(206);
    expect(range.headers['content-type']).toBe('video/mp4');
    expect(range.headers['content-range']).toBe(`bytes 0-15/${fakeMp4().length}`);
    expect((range.body as Buffer).subarray(4, 8).toString()).toBe('ftyp');

    // Not a video: rejected by its bytes, whatever the name says.
    await ctx
      .http()
      .post(`${products(m)}/${product.id}/videos`)
      .set(m.auth)
      .attach('file', await png(10, 10), { filename: 'x.mp4', contentType: 'video/mp4' })
      .expect(415);

    // A video cannot be a variant image.
    await ctx
      .http()
      .patch(`${products(m)}/${product.id}/variants/${product.variants[0]!.id}`)
      .set(m.auth)
      .send({ imageId: video!.id })
      .expect(400);

    const shown = await sfFor(m)('get', `/products/${product.handle}`).expect(200);
    const media = (shown.body as StorefrontProduct).images[0]!;
    expect(media.mediaType).toBe('video');
    expect(media.videoUrl).toBe(video!.videoUrl);

    // Deleting it removes the file too.
    await ctx
      .http()
      .delete(`${products(m)}/${product.id}/images/${video!.id}`)
      .set(m.auth)
      .expect(200);
    await ctx.http().get(new URL(video!.videoUrl!).pathname).expect(404);
  });

  it('adds YouTube links as privacy-friendly embeds and rejects other links', async () => {
    const m = await merchantWithStore(ctx);
    const product = await createProduct(m, { title: 'Saree' });
    const thumb = vi.spyOn(fetcher, 'fetch').mockResolvedValue(await png(480, 360));

    const res = await ctx
      .http()
      .post(`${products(m)}/${product.id}/videos/external`)
      .set(m.auth)
      .send({ url: 'https://youtu.be/dQw4w9WgXcQ', alt: 'Draping' });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(thumb).toHaveBeenCalledWith('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect((res.body as Product).images[0]).toMatchObject({
      mediaType: 'external_video',
      videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      width: 480,
    });

    await ctx
      .http()
      .post(`${products(m)}/${product.id}/videos/external`)
      .set(m.auth)
      .send({ url: 'https://example.com/video.mp4' })
      .expect(400);
  });

  it('keeps manual collection membership in step with the product form', async () => {
    const m = await merchantWithStore(ctx);
    const make = async (body: Record<string, unknown>) =>
      (await ctx.http().post(collections(m)).set(m.auth).send(body).expect(201)).body as Collection;
    const summer = await make({ title: 'Summer' });
    const sale = await make({ title: 'Sale' });
    const tagged = await make({ title: 'Cotton', ruleTag: 'cotton' });

    const product = await createProduct(m, {
      title: 'Shirt',
      tags: ['cotton'],
      collectionIds: [summer.id, sale.id],
    });
    expect(product.collectionIds.sort()).toEqual([summer.id, sale.id].sort());

    // Automated collections follow their tag; picking one by hand is refused.
    const refused = await ctx
      .http()
      .put(`${products(m)}/${product.id}`)
      .set(m.auth)
      .send({
        title: 'Shirt',
        variants: [{ id: product.variants[0]!.id, price: 1000 }],
        collectionIds: [tagged.id],
      })
      .expect(400);
    expect(JSON.stringify(refused.body)).toContain('automated');

    const updated = await ctx
      .http()
      .put(`${products(m)}/${product.id}`)
      .set(m.auth)
      .send({
        title: 'Shirt',
        variants: [{ id: product.variants[0]!.id, price: 1000 }],
        collectionIds: [sale.id],
      })
      .expect(200);
    expect((updated.body as Product).collectionIds).toEqual([sale.id]);

    // Omitting collectionIds keeps the membership.
    const kept = await ctx
      .http()
      .put(`${products(m)}/${product.id}`)
      .set(m.auth)
      .send({ title: 'Shirt 2', variants: [{ id: product.variants[0]!.id, price: 1000 }] })
      .expect(200);
    expect((kept.body as Product).collectionIds).toEqual([sale.id]);

    const detail = await ctx
      .http()
      .get(`${collections(m)}/${sale.id}`)
      .set(m.auth)
      .expect(200);
    expect((detail.body as Collection).products.map((p) => p.title)).toEqual(['Shirt 2']);
  });

  it('shows drafts only through a signed preview link for that product and store', async () => {
    const m = await merchantWithStore(ctx);
    const other = await merchantWithStore(ctx);
    const draft = await createProduct(m, { title: 'Secret draft' });
    const sf = sfFor(m);

    await sf('get', `/products/${draft.handle}`).expect(404);

    const preview = (
      await ctx
        .http()
        .post(`${products(m)}/${draft.id}/preview`)
        .set(m.auth)
        .expect(200)
    ).body as ProductPreview;
    const shown = await sf('get', `/products/${draft.handle}`)
      .set(PRODUCT_PREVIEW_HEADER, preview.token)
      .expect(200);
    expect(shown.body).toMatchObject({ title: 'Secret draft', preview: true });

    // Another store's token, or a tampered one, shows nothing.
    const otherDraft = await createProduct(other, { title: 'Other draft' });
    const otherToken = (
      await ctx
        .http()
        .post(`${products(other)}/${otherDraft.id}/preview`)
        .set(other.auth)
    ).body as ProductPreview;
    await sf('get', `/products/${draft.handle}`)
      .set(PRODUCT_PREVIEW_HEADER, otherToken.token)
      .expect(404);
    await sf('get', `/products/${draft.handle}`)
      .set(PRODUCT_PREVIEW_HEADER, `${preview.token}x`)
      .expect(404);

    // Another product's handle with this product's token: not found either.
    const second = await createProduct(m, { title: 'Another draft' });
    await sf('get', `/products/${second.handle}`)
      .set(PRODUCT_PREVIEW_HEADER, preview.token)
      .expect(404);
  });

  it('stores a collection cover image and SEO fields and shows them on the storefront', async () => {
    const m = await merchantWithStore(ctx);
    const created = (
      await ctx
        .http()
        .post(collections(m))
        .set(m.auth)
        .send({
          title: 'Festive edit',
          seoTitle: 'Festive kurtas and sarees',
          seoDescription: 'Hand-picked festive wear.',
        })
        .expect(201)
    ).body as Collection;
    expect(created).toMatchObject({ seoTitle: 'Festive kurtas and sarees', image: null });

    const withImage = await ctx
      .http()
      .post(`${collections(m)}/${created.id}/image`)
      .set(m.auth)
      .field('alt', 'Festive banner')
      .attach('file', await png(1800, 600), { filename: 'b.png', contentType: 'image/png' })
      .expect(201);
    const image = (withImage.body as Collection).image!;
    expect(image).toMatchObject({ alt: 'Festive banner', width: 1800, height: 600 });
    expect(image.url).toMatch(/\/collections\/[0-9a-f-]{36}\.webp$/);
    await ctx.http().get(new URL(image.url).pathname).expect(200);

    const shown = (await sfFor(m)('get', `/collections/${created.handle}`).expect(200))
      .body as StorefrontCollection;
    expect(shown).toMatchObject({
      seoTitle: 'Festive kurtas and sarees',
      seoDescription: 'Hand-picked festive wear.',
      image: { url: image.url, alt: 'Festive banner' },
    });

    // Replacing deletes the old files; removing clears it.
    const replaced = await ctx
      .http()
      .post(`${collections(m)}/${created.id}/image`)
      .set(m.auth)
      .attach('file', await png(900, 300), { filename: 'c.png', contentType: 'image/png' })
      .expect(201);
    expect((replaced.body as Collection).image!.alt).toBe('Festive banner');
    await ctx.http().get(new URL(image.url).pathname).expect(404);
    const cleared = await ctx
      .http()
      .delete(`${collections(m)}/${created.id}/image`)
      .set(m.auth)
      .expect(200);
    expect((cleared.body as Collection).image).toBeNull();
  });
});
