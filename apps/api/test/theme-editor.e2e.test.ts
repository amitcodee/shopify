import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_SECTION_DESIGN, THEME_DRAFT_HEADER, type Theme } from '@repo/contracts';
import {
  THEME_AI_CLIENT,
  type ThemeAiClient,
  type ThemeAiOutput,
} from '../src/settings/theme-ai.js';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  storefrontClient,
  type TestContext,
} from './utils.js';

/** Every setting unchanged (null), so a test only names what the "model" changes. */
function noChanges(): ThemeAiOutput['changes'] {
  return new Proxy({} as ThemeAiOutput['changes'], { get: () => null, ownKeys: () => [] });
}

/** A stand-in for Claude that returns whatever the test queues, and records what it was asked. */
class FakeAi implements ThemeAiClient {
  next: ThemeAiOutput | null = null;
  calls: { prompt: string; theme: Theme; storeName: string }[] = [];
  suggest(prompt: string, theme: Theme, storeName: string) {
    this.calls.push({ prompt, theme, storeName });
    return Promise.resolve(this.next);
  }
}

describe('Theme editor: drafts, preview tokens, publishing, apps and AI', () => {
  let ctx: TestContext;
  const ai = new FakeAi();

  beforeAll(async () => {
    ctx = await createTestApp({ overrides: [{ provide: THEME_AI_CLIENT, useValue: ai }] });
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  async function setup() {
    const m = await merchantWithStore(ctx);
    const admin = `/api/v1/admin/stores/${m.store.id}`;
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);
    return { m, admin, sf };
  }

  it('keeps a draft separate from the live theme until it is published', async () => {
    const { m, admin, sf } = await setup();
    expect((await ctx.http().get(`${admin}/theme/draft`).set(m.auth).expect(200)).body).toEqual({
      draft: null,
    });

    const draft = await ctx
      .http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({
        preset: 'bold',
        settings: { brandColor: '#0f766e', sectionOrder: ['newsletter', 'trustBar', 'bogus'] },
      })
      .expect(200);
    // The section order keeps known ids once each, then appends the rest in default order.
    expect(draft.body.settings.sectionOrder).toEqual([
      'newsletter',
      'trustBar',
      'collections',
      'featuredProducts',
      'carousels',
      'brandStory',
      'blogPosts',
    ]);

    // Shoppers still see the live theme.
    expect((await sf('get', '/shop').expect(200)).body.theme.preset).toBe('minimal');

    // A preview token shows the draft — but only on this store, and only if it is genuine.
    const { token } = (
      await ctx.http().post(`${admin}/theme/preview-token`).set(m.auth).expect(200)
    ).body;
    const previewed = await sf('get', '/shop').set(THEME_DRAFT_HEADER, token).expect(200);
    expect(previewed.body.theme).toMatchObject({
      preset: 'bold',
      settings: { brandColor: '#0f766e' },
    });
    const forged = `${token.slice(0, -2)}xx`;
    expect(
      (await sf('get', '/shop').set(THEME_DRAFT_HEADER, forged).expect(200)).body.theme.preset,
    ).toBe('minimal');
    const other = await setup();
    expect(
      (await other.sf('get', '/shop').set(THEME_DRAFT_HEADER, token).expect(200)).body.theme.preset,
    ).toBe('minimal');

    // Publishing makes the draft live and clears it.
    const published = await ctx.http().post(`${admin}/theme/draft/publish`).set(m.auth).expect(200);
    expect(published.body.preset).toBe('bold');
    expect(
      (await ctx.http().get(`${admin}/theme/draft`).set(m.auth).expect(200)).body.draft,
    ).toBeNull();
    expect(
      (await ctx.http().get(`${admin}/theme`).set(m.auth).expect(200)).body.settings.brandColor,
    ).toBe('#0f766e');
    await ctx.http().post(`${admin}/theme/draft/publish`).set(m.auth).expect(404);

    const audit = await ctx.platform.auditLog.findMany({
      where: { storeId: m.store.id, action: 'theme.published' },
    });
    expect(audit).toHaveLength(1);
  });

  it('discards drafts and rejects invalid ones and other stores', async () => {
    const { m, admin } = await setup();
    await ctx
      .http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({ preset: 'minimal', settings: { brandColor: 'red' } })
      .expect(400);
    await ctx
      .http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({ preset: 'split', settings: {} })
      .expect(200);
    await ctx.http().delete(`${admin}/theme/draft`).set(m.auth).expect(204);
    expect(
      (await ctx.http().get(`${admin}/theme/draft`).set(m.auth).expect(200)).body.draft,
    ).toBeNull();

    const stranger = await merchantWithStore(ctx);
    // Other stores' ids are not revealed.
    await ctx.http().get(`${admin}/theme/draft`).set(stranger.auth).expect(404);
    await ctx.http().post(`${admin}/theme/preview-token`).set(stranger.auth).expect(404);
  });

  it('saves content blocks in the page order and rejects unsafe ones', async () => {
    const { m, admin } = await setup();
    const block = { id: 'b-1a2b3c4d', type: 'button', label: 'Sale', link: '/collections/sale' };
    const saved = await ctx
      .http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({
        preset: 'minimal',
        settings: { blocks: [block], sectionOrder: ['b-1a2b3c4d', 'trustBar', 'b-ffffffff'] },
      })
      .expect(200);
    expect(saved.body.settings.blocks).toEqual([
      { ...block, style: 'solid', align: 'left', design: DEFAULT_SECTION_DESIGN },
    ]);
    // Block ids keep their place; every built-in section is still listed.
    expect(saved.body.settings.sectionOrder.slice(0, 2)).toEqual(['b-1a2b3c4d', 'trustBar']);
    expect(saved.body.settings.sectionOrder).toContain('newsletter');

    for (const bad of [
      { ...block, link: 'javascript:alert(1)' },
      { ...block, link: '//evil.example' },
      { ...block, id: 'trustBar' },
      { id: 'b-1a2b3c4d', type: 'video', url: 'https://evil.example/watch?v=aqz-KE-bpKQ' },
      { id: 'b-1a2b3c4d', type: 'html', html: '<script>' },
    ]) {
      await ctx
        .http()
        .put(`${admin}/theme/draft`)
        .set(m.auth)
        .send({ preset: 'minimal', settings: { blocks: [bad] } })
        .expect(400);
    }
  });

  it('saves block and section designs, new block types and hero settings, and rejects unsafe ones', async () => {
    const { m, admin } = await setup();
    const design = {
      background: 'custom',
      color: '#1e3a8a',
      imageUrl: 'https://cdn.example.com/bg.webp',
      overlay: 55,
      padding: 'lg',
      width: 'full',
      hideOn: 'mobile',
    };
    const blocks = [
      { id: 'b-00000001', type: 'heading', text: 'Hi', design },
      {
        id: 'b-00000002',
        type: 'slideshow',
        items: [
          { imageUrl: 'https://cdn.example.com/s.webp', title: 'Sale', link: '/collections/sale' },
        ],
      },
      { id: 'b-00000003', type: 'collection', handle: 'summer', layout: 'carousel' },
      { id: 'b-00000004', type: 'countdown', endsAt: '2030-01-01T00:00:00.000Z' },
      { id: 'b-00000005', type: 'marquee', items: [{ text: 'Free shipping' }], speed: 'fast' },
      {
        id: 'b-00000006',
        type: 'gallery',
        items: [{ imageUrl: 'https://cdn.example.com/g.webp' }],
      },
      {
        id: 'b-00000007',
        type: 'productTabs',
        tabs: [
          { label: 'New in', handle: '' },
          { label: 'Sale', handle: 'sale' },
        ],
      },
      { id: 'b-00000008', type: 'collectionList', items: [{ handle: 'summer' }], layout: 'mosaic' },
      { id: 'b-00000009', type: 'reviews', minRating: '5', layout: 'slider' },
      {
        id: 'b-00000010',
        type: 'cta',
        title: 'Join us',
        layout: 'split',
        buttonLink: '/pages/about',
      },
      {
        id: 'b-00000011',
        type: 'videoGrid',
        items: [{ url: 'https://youtu.be/dQw4w9WgXcQ', title: 'Unboxing' }],
      },
      { id: 'b-00000012', type: 'faq', style: 'boxed', openFirst: true, items: [] },
    ];
    const saved = await ctx
      .http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({
        preset: 'minimal',
        settings: {
          blocks,
          sectionStyles: { newsletter: { background: 'brand', padding: 'xl' } },
          heroImageUrl: 'https://cdn.example.com/hero.webp',
          heroLink: '/collections/summer',
        },
      })
      .expect(200);
    const settings = saved.body.settings as Theme['settings'];
    expect(settings.blocks[0]!.design).toEqual({ ...DEFAULT_SECTION_DESIGN, ...design });
    expect(settings.blocks[1]!.design).toEqual(DEFAULT_SECTION_DESIGN);
    expect(settings.blocks.map((b) => b.type)).toEqual([
      'heading',
      'slideshow',
      'collection',
      'countdown',
      'marquee',
      'gallery',
      'productTabs',
      'collectionList',
      'reviews',
      'cta',
      'videoGrid',
      'faq',
    ]);
    expect(settings.sectionStyles.newsletter).toMatchObject({ background: 'brand', padding: 'xl' });
    // The hero takes a design too: edge to edge with a border.
    const heroStyle = { width: 'full', gutter: 'none', border: 'bottom', borderColor: '#e4e4e7' };
    const withHero = await ctx
      .http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({
        preset: 'minimal',
        settings: { ...settings, sectionStyles: { hero: heroStyle }, pageWidth: 'wide' },
      })
      .expect(200);
    expect(withHero.body.settings.sectionStyles.hero).toMatchObject(heroStyle);
    expect(withHero.body.settings.pageWidth).toBe('wide');
    expect(settings).toMatchObject({
      heroImageUrl: 'https://cdn.example.com/hero.webp',
      heroLink: '/collections/summer',
    });

    for (const bad of [
      { blocks: [{ ...blocks[0], design: { ...design, color: 'red;}' } }] },
      { blocks: [{ ...blocks[0], design: { ...design, imageUrl: 'javascript:alert(1)' } }] },
      { blocks: [{ ...blocks[0], design: { ...design, overlay: 400 } }] },
      { blocks: [{ ...blocks[1], items: [{ link: 'javascript:alert(1)' }] }] },
      { blocks: [{ ...blocks[2], handle: '../admin' }] },
      { blocks: [{ ...blocks[3], endsAt: 'soon' }] },
      { blocks: [{ ...blocks[6], tabs: [{ label: 'X', handle: '../x' }] }] },
      { blocks: [{ ...blocks[8], limit: '50' }] },
      { blocks: [{ ...blocks[9], secondLink: 'javascript:alert(1)' }] },
      { blocks: [{ ...blocks[10], items: [{ url: 'https://evil.example/v.mp4' }] }] },
      { sectionStyles: { footer: { background: 'brand' } } },
      { sectionStyles: { hero: { borderColor: 'red;} body{display:none' } } },
      { sectionStyles: { hero: { textColor: 'custom', textHex: 'url(x)' } } },
      { sectionStyles: { hero: { width: 'huge' } } },
      { pageWidth: '200vw' },
      { heroLink: '//evil.example' },
    ]) {
      await ctx
        .http()
        .put(`${admin}/theme/draft`)
        .set(m.auth)
        .send({ preset: 'minimal', settings: bad })
        .expect(400);
    }
  });

  it('installs and configures apps, served to the storefront', async () => {
    const { m, admin, sf } = await setup();
    const initial = (await ctx.http().get(`${admin}/apps`).set(m.auth).expect(200)).body;
    expect(initial.whatsapp.enabled).toBe(false);
    expect((await sf('get', '/shop').expect(200)).body.apps.freeShippingBar.enabled).toBe(false);

    await ctx
      .http()
      .put(`${admin}/apps`)
      .set(m.auth)
      .send({ ...initial, whatsapp: { enabled: true, phone: '+91 98', message: 'Hi' } })
      .expect(400);
    const saved = await ctx
      .http()
      .put(`${admin}/apps`)
      .set(m.auth)
      .send({
        ...initial,
        whatsapp: { enabled: true, phone: '919876543210', message: 'Hello!' },
        freeShippingBar: { ...initial.freeShippingBar, enabled: true, threshold: 7500 },
      })
      .expect(200);
    expect(saved.body.whatsapp.phone).toBe('919876543210');
    const shop = (await sf('get', '/shop').expect(200)).body;
    expect(shop.apps.whatsapp).toEqual({ enabled: true, phone: '919876543210', message: 'Hello!' });
    expect(shop.apps.freeShippingBar).toMatchObject({ enabled: true, threshold: 7500 });
  });

  it('saves SEO, search-engine verification and analytics, keeping only the pasted codes', async () => {
    const { m, admin, sf } = await setup();
    const initial = (await ctx.http().get(`${admin}/apps`).set(m.auth).expect(200)).body;
    await ctx
      .http()
      .put(`${admin}/apps`)
      .set(m.auth)
      .send({ ...initial, tracking: { googleAnalyticsId: 'UA-1-1', clarityId: '' } })
      .expect(400);
    await ctx
      .http()
      .put(`${admin}/apps`)
      .set(m.auth)
      .send({
        ...initial,
        seo: {
          homeTitle: 'Handmade kurtis',
          homeDescription: 'Cotton kurtis made in Jaipur.',
          shareImageUrl: 'https://cdn.example.com/share.jpg',
          googleVerification:
            '<meta name="google-site-verification" content="abcdefghijklmnopqrstuvwxyz012345" />',
          bingVerification: '',
        },
        tracking: { googleAnalyticsId: 'g-abc123xyz9', clarityId: 'ABCD1234EF' },
      })
      .expect(200);
    const { apps } = (await sf('get', '/shop').expect(200)).body;
    expect(apps.seo).toMatchObject({
      homeTitle: 'Handmade kurtis',
      googleVerification: 'abcdefghijklmnopqrstuvwxyz012345',
    });
    expect(apps.tracking).toEqual({ googleAnalyticsId: 'G-ABC123XYZ9', clarityId: 'abcd1234ef' });
  });

  it('applies only valid AI suggestions and reports what changed', async () => {
    const { m, admin } = await setup();
    expect((await ctx.http().get(`${admin}/theme/ai`).set(m.auth).expect(200)).body.enabled).toBe(
      true,
    );
    const theme = (await ctx.http().get(`${admin}/theme`).set(m.auth).expect(200)).body;
    ai.next = {
      summary: 'Switched to a dark, luxurious look.',
      preset: 'editorial',
      changes: {
        ...noChanges(),
        backgroundColor: '#0b0b0e',
        textColor: '#ededf0',
        brandColor: 'not-a-color',
        headingFont: 'serif',
        heroTitle: 'Quiet luxury',
        gridColumns: 9,
      },
    };
    const res = await ctx
      .http()
      .post(`${admin}/theme/ai`)
      .set(m.auth)
      .send({ prompt: 'Make it dark and luxurious', theme })
      .expect(200);
    expect(res.body.summary).toBe('Switched to a dark, luxurious look.');
    expect(res.body.theme.preset).toBe('editorial');
    expect(res.body.theme.settings).toMatchObject({
      backgroundColor: '#0b0b0e',
      textColor: '#ededf0',
      headingFont: 'serif',
      heroTitle: 'Quiet luxury',
      // Invalid suggestions are dropped; the previous values stay.
      brandColor: theme.settings.brandColor,
      gridColumns: theme.settings.gridColumns,
    });
    expect(res.body.changed.sort()).toEqual(
      ['preset', 'backgroundColor', 'textColor', 'headingFont', 'heroTitle'].sort(),
    );
    expect(ai.calls.at(-1)).toMatchObject({
      prompt: 'Make it dark and luxurious',
      storeName: m.store.name,
    });
    // Suggestions are not saved anywhere until the merchant keeps them.
    expect(
      (await ctx.http().get(`${admin}/theme/draft`).set(m.auth).expect(200)).body.draft,
    ).toBeNull();

    ai.next = null;
    await ctx
      .http()
      .post(`${admin}/theme/ai`)
      .set(m.auth)
      .send({ prompt: 'Something unhelpful', theme })
      .expect(422);
    await ctx.http().post(`${admin}/theme/ai`).set(m.auth).send({ prompt: 'x', theme }).expect(400);
  });

  it('caps platform-paid Ask AI calls per store per day (AI-01)', async () => {
    const { m, admin } = await setup();
    const theme = (await ctx.http().get(`${admin}/theme`).set(m.auth).expect(200)).body;
    ai.next = { summary: 'ok', preset: null, changes: noChanges() };
    const limit = 30; // THEME_AI_DAILY_LIMIT default
    for (let i = 0; i < limit; i += 1) {
      await ctx
        .http()
        .post(`${admin}/theme/ai`)
        .set(m.auth)
        .send({ prompt: `try ${i}`, theme })
        .expect(200);
    }
    const before = ai.calls.length;
    const capped = await ctx
      .http()
      .post(`${admin}/theme/ai`)
      .set(m.auth)
      .send({ prompt: 'one more', theme })
      .expect(429);
    expect(capped.body.detail).toMatch(/30 requests a day/);
    expect(ai.calls.length).toBe(before); // the provider is never called past the cap
    // Another store has its own allowance.
    const other = await setup();
    await ctx
      .http()
      .post(`${other.admin}/theme/ai`)
      .set(other.m.auth)
      .send({ prompt: 'hello', theme })
      .expect(200);
  });
});

describe('Theme editor AI without an API key', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp({ overrides: [{ provide: THEME_AI_CLIENT, useValue: null }] });
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('explains that the assistant is not set up', async () => {
    const m = await merchantWithStore(ctx);
    const admin = `/api/v1/admin/stores/${m.store.id}`;
    const theme = (await ctx.http().get(`${admin}/theme`).set(m.auth).expect(200)).body;
    expect((await ctx.http().get(`${admin}/theme/ai`).set(m.auth).expect(200)).body).toEqual({
      enabled: false,
      ownModel: false,
    });
    await ctx
      .http()
      .post(`${admin}/theme/ai`)
      .set(m.auth)
      .send({ prompt: 'Make it blue', theme })
      .expect(503);
  });
});
