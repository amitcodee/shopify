import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  storefrontClient,
  type TestContext,
} from './utils.js';

describe('Online store: pages, policies, navigation', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  async function setup() {
    const merchant = await merchantWithStore(ctx);
    const admin = `/api/v1/admin/stores/${merchant.store.id}`;
    const sf = storefrontClient(ctx, `${merchant.store.subdomain}.localhost:3200`);
    return { merchant, admin, sf };
  }

  it('publishes pages by handle and hides drafts from the storefront', async () => {
    const { merchant, admin, sf } = await setup();
    const about = await ctx
      .http()
      .post(`${admin}/pages`)
      .set(merchant.auth)
      .send({ title: 'About us', body: 'We make mugs.\n\nSince 2020.' })
      .expect(201);
    expect(about.body).toMatchObject({ handle: 'about-us', published: true });

    // Same title again gets a unique handle.
    const second = await ctx
      .http()
      .post(`${admin}/pages`)
      .set(merchant.auth)
      .send({ title: 'About us', published: false })
      .expect(201);
    expect(second.body.handle).toBe('about-us-2');

    const page = await sf('get', '/pages/about-us').expect(200);
    expect(page.body).toEqual({
      title: 'About us',
      handle: 'about-us',
      body: 'We make mugs.\n\nSince 2020.',
    });
    await sf('get', '/pages/about-us-2').expect(404);

    await ctx
      .http()
      .put(`${admin}/pages/${about.body.id}`)
      .set(merchant.auth)
      .send({ title: 'About', handle: 'about', body: 'New', published: true })
      .expect(200);
    await sf('get', '/pages/about-us').expect(404);
    expect((await sf('get', '/pages/about').expect(200)).body.body).toBe('New');

    const list = await ctx.http().get(`${admin}/pages`).set(merchant.auth).expect(200);
    expect(list.body.map((p: { handle: string }) => p.handle)).toEqual(['about', 'about-us-2']);

    await ctx.http().delete(`${admin}/pages/${about.body.id}`).set(merchant.auth).expect(204);
    await sf('get', '/pages/about').expect(404);
  });

  it('keeps pages, policies and menus inside their store', async () => {
    const a = await setup();
    const b = await setup();
    const page = await ctx
      .http()
      .post(`${a.admin}/pages`)
      .set(a.merchant.auth)
      .send({ title: 'Secret' })
      .expect(201);
    await ctx
      .http()
      .put(`${a.admin}/policies/refund`)
      .set(a.merchant.auth)
      .send({ body: 'A refunds' })
      .expect(200);

    await ctx.http().get(`${b.admin}/pages/${page.body.id}`).set(b.merchant.auth).expect(404);
    await ctx
      .http()
      .put(`${b.admin}/pages/${page.body.id}`)
      .set(b.merchant.auth)
      .send({ title: 'Mine' })
      .expect(404);
    // Non-members get 404 for the whole store, not 403 (existence is not revealed).
    await ctx.http().get(`${a.admin}/pages`).set(b.merchant.auth).expect(404);
    await b.sf('get', '/pages/secret').expect(404);
    await b.sf('get', '/policies/refund').expect(404);
    expect((await a.sf('get', '/policies/refund').expect(200)).body.body).toBe('A refunds');
  });

  it('publishes policies and removes them when emptied', async () => {
    const { merchant, admin, sf } = await setup();
    await sf('get', '/policies/privacy').expect(404);
    await sf('get', '/policies/cookies').expect(404);
    await sf('get', '/policies/imprint').expect(400);

    await ctx
      .http()
      .put(`${admin}/policies/privacy`)
      .set(merchant.auth)
      .send({ body: '  We keep your data safe.  ' })
      .expect(200);
    const policy = await sf('get', '/policies/privacy').expect(200);
    expect(policy.body).toMatchObject({ kind: 'privacy', title: 'Privacy policy' });
    expect(policy.body.body).toBe('We keep your data safe.');

    const shop = await sf('get', '/shop').expect(200);
    expect(shop.body.policies).toEqual([{ kind: 'privacy', title: 'Privacy policy' }]);

    const all = await ctx.http().get(`${admin}/policies`).set(merchant.auth).expect(200);
    expect(all.body.map((p: { kind: string }) => p.kind)).toEqual([
      'refund',
      'privacy',
      'terms',
      'shipping',
      'contact',
      'cookies',
    ]);

    await ctx
      .http()
      .put(`${admin}/policies/privacy`)
      .set(merchant.auth)
      .send({ body: '' })
      .expect(200);
    await sf('get', '/policies/privacy').expect(404);
    expect((await sf('get', '/shop').expect(200)).body.policies).toEqual([]);
  });

  it('resolves menus, dropping links to hidden or missing targets', async () => {
    const { merchant, admin, sf } = await setup();
    await ctx
      .http()
      .post(`${admin}/collections`)
      .set(merchant.auth)
      .send({ title: 'Mugs', handle: 'mugs' })
      .expect(201);
    await ctx
      .http()
      .post(`${admin}/collections`)
      .set(merchant.auth)
      .send({ title: 'Hidden', handle: 'hidden', published: false })
      .expect(201);

    // Default: catalog + published collections, search in the footer.
    const before = await sf('get', '/shop').expect(200);
    expect(before.body.menus.main).toEqual([
      { title: 'Shop all', href: '/collections/all', external: false, children: [] },
      { title: 'Mugs', href: '/collections/mugs', external: false, children: [] },
    ]);
    expect(before.body.menus.footer).toEqual([
      { title: 'Search', href: '/search', external: false, children: [] },
    ]);

    await ctx
      .http()
      .post(`${admin}/pages`)
      .set(merchant.auth)
      .send({ title: 'FAQ', handle: 'faq' })
      .expect(201);
    await ctx
      .http()
      .post(`${admin}/products`)
      .set(merchant.auth)
      .send({ title: 'Draft mug', handle: 'draft-mug', variants: [{ price: 100 }] })
      .expect(201);

    const saved = await ctx
      .http()
      .put(`${admin}/menus/main`)
      .set(merchant.auth)
      .send({
        items: [
          { title: 'Home', link: { type: 'home' } },
          { title: 'Mugs', link: { type: 'collection', handle: 'mugs' } },
          { title: 'Hidden', link: { type: 'collection', handle: 'hidden' } },
          { title: 'Draft', link: { type: 'product', handle: 'draft-mug' } },
          { title: 'FAQ', link: { type: 'page', handle: 'faq' } },
          { title: 'Gone', link: { type: 'page', handle: 'missing' } },
          { title: 'Refunds', link: { type: 'policy', kind: 'refund' } },
          { title: 'Blog', link: { type: 'url', url: 'https://blog.example.com' } },
          { title: 'Sale', link: { type: 'url', url: '/search?q=sale' } },
        ],
      })
      .expect(200);
    expect(saved.body).toMatchObject({ handle: 'main', customized: true });
    expect(saved.body.items).toHaveLength(9);

    const after = await sf('get', '/shop').expect(200);
    expect(after.body.menus.main).toEqual([
      { title: 'Home', href: '/', external: false, children: [] },
      { title: 'Mugs', href: '/collections/mugs', external: false, children: [] },
      { title: 'FAQ', href: '/pages/faq', external: false, children: [] },
      { title: 'Blog', href: 'https://blog.example.com', external: true, children: [] },
      { title: 'Sale', href: '/search?q=sale', external: false, children: [] },
    ]);

    await ctx
      .http()
      .put(`${admin}/menus/main`)
      .set(merchant.auth)
      .send({ items: [{ title: 'x', link: { type: 'url', url: 'javascript:alert(1)' } }] })
      .expect(400);
    await ctx
      .http()
      .put(`${admin}/menus/sidebar`)
      .set(merchant.auth)
      .send({ items: [] })
      .expect(400);

    // An empty saved menu stays empty; resetting restores the default.
    await ctx
      .http()
      .put(`${admin}/menus/footer`)
      .set(merchant.auth)
      .send({ items: [] })
      .expect(200);
    expect((await sf('get', '/shop').expect(200)).body.menus.footer).toEqual([]);
    await ctx.http().delete(`${admin}/menus/main`).set(merchant.auth).expect(204);
    const menus = await ctx.http().get(`${admin}/menus`).set(merchant.auth).expect(200);
    expect(menus.body).toEqual([
      { handle: 'main', items: [], customized: false },
      { handle: 'footer', items: [], customized: true },
    ]);
    expect((await sf('get', '/shop').expect(200)).body.menus.main).toHaveLength(2);
  });

  it('lists only published content in the sitemap', async () => {
    const { merchant, admin, sf } = await setup();
    await ctx
      .http()
      .post(`${admin}/products`)
      .set(merchant.auth)
      .send({ title: 'Live mug', status: 'ACTIVE', variants: [{ price: 100 }] })
      .expect(201);
    await ctx
      .http()
      .post(`${admin}/products`)
      .set(merchant.auth)
      .send({ title: 'Draft mug', variants: [{ price: 100 }] })
      .expect(201);
    await ctx
      .http()
      .post(`${admin}/pages`)
      .set(merchant.auth)
      .send({ title: 'Hidden', published: false })
      .expect(201);
    await ctx
      .http()
      .put(`${admin}/policies/terms`)
      .set(merchant.auth)
      .send({ body: 'Be nice.' })
      .expect(200);

    const map = await sf('get', '/sitemap').expect(200);
    expect(map.body.products.map((p: { handle: string }) => p.handle)).toEqual(['live-mug']);
    expect(map.body.pages).toEqual([]);
    expect(map.body.policies).toEqual(['terms']);
  });

  it('locks a password-protected storefront until the visitor enters the password', async () => {
    const { merchant, admin, sf } = await setup();
    await ctx
      .http()
      .post(`${admin}/products`)
      .set(merchant.auth)
      .send({ title: 'Secret lamp', status: 'ACTIVE', variants: [{ price: 100 }] })
      .expect(201);
    const access = (body: object) =>
      ctx.http().put(`${admin}/storefront-access`).set(merchant.auth).send(body);
    await access({ enabled: true }).expect(400); // no password yet
    const saved = await access({
      enabled: true,
      password: 'opening-soon',
      message: 'Back in May',
    }).expect(200);
    expect(saved.body).toEqual({ enabled: true, password: 'opening-soon', message: 'Back in May' });

    // The shop summary says it is locked and hides navigation; everything else is refused.
    const shop = await sf('get', '/shop').expect(200);
    expect(shop.body).toMatchObject({
      locked: true,
      passwordMessage: 'Back in May',
      collections: [],
    });
    await sf('get', '/products').expect(403);
    await sf('get', '/products/secret-lamp').expect(403);
    await sf('post', '/cart').expect(403);

    await sf('post', '/password').send({ password: 'wrong' }).expect(401);
    const unlocked = await sf('post', '/password').send({ password: 'opening-soon' }).expect(200);
    const token = unlocked.body.accessToken as string;
    expect((await sf('get', '/shop', { access: token }).expect(200)).body.locked).toBe(false);
    await sf('get', '/products/secret-lamp', { access: token }).expect(200);

    // A token for one store does not open another.
    const other = await setup();
    await ctx
      .http()
      .put(`${other.admin}/storefront-access`)
      .set(other.merchant.auth)
      .send({ enabled: true, password: 'opening-soon' })
      .expect(200);
    await other.sf('get', '/products', { access: token }).expect(403);

    // Changing the password signs everyone out; turning protection off opens the store.
    await access({ enabled: true, password: 'new-password' }).expect(200);
    await sf('get', '/products', { access: token }).expect(403);
    await access({ enabled: false }).expect(200);
    await sf('get', '/products').expect(200);
    expect((await sf('get', '/shop').expect(200)).body.locked).toBe(false);
  });

  it('resolves dropdowns and mega menus, dropping hidden links at every level', async () => {
    const { merchant, admin, sf } = await setup();
    for (const [title, handle, published] of [
      ['Tops', 'tops', true],
      ['Dresses', 'dresses', true],
      ['Hidden', 'hidden', false],
    ] as const) {
      await ctx
        .http()
        .post(`${admin}/collections`)
        .set(merchant.auth)
        .send({ title, handle, published })
        .expect(201);
    }
    await ctx
      .http()
      .put(`${admin}/menus/main`)
      .set(merchant.auth)
      .send({
        items: [
          {
            title: 'Women',
            link: { type: 'none' },
            children: [
              {
                title: 'Clothing',
                link: { type: 'catalog' },
                children: [
                  { title: 'Tops', link: { type: 'collection', handle: 'tops' } },
                  { title: 'Secret', link: { type: 'collection', handle: 'hidden' } },
                ],
              },
              { title: 'Dresses', link: { type: 'collection', handle: 'dresses' } },
              // A heading whose only link is hidden disappears with it.
              {
                title: 'Empty',
                link: { type: 'none' },
                children: [{ title: 'Secret', link: { type: 'collection', handle: 'hidden' } }],
              },
            ],
          },
          // A heading with nothing under it is dropped.
          { title: 'Nothing', link: { type: 'none' } },
        ],
      })
      .expect(200);
    const shop = await sf('get', '/shop').expect(200);
    expect(shop.body.menus.main).toEqual([
      {
        title: 'Women',
        href: null,
        external: false,
        children: [
          {
            title: 'Clothing',
            href: '/collections/all',
            external: false,
            children: [{ title: 'Tops', href: '/collections/tops', external: false }],
          },
          { title: 'Dresses', href: '/collections/dresses', external: false, children: [] },
        ],
      },
    ]);
    // Deeper than a mega-menu column, or more than 12 links in a dropdown, is refused.
    const link = { type: 'home' };
    await ctx
      .http()
      .put(`${admin}/menus/main`)
      .set(merchant.auth)
      .send({
        items: [
          {
            title: 'A',
            link,
            children: [
              {
                title: 'B',
                link,
                children: [{ title: 'C', link, children: [{ title: 'D', link }] }],
              },
            ],
          },
        ],
      })
      .expect(400);
    await ctx
      .http()
      .put(`${admin}/menus/main`)
      .set(merchant.auth)
      .send({
        items: [
          {
            title: 'A',
            link,
            children: Array.from({ length: 13 }, (_, i) => ({ title: `L${i}`, link })),
          },
        ],
      })
      .expect(400);
  });

  it('publishes blog posts: drafts and scheduled posts stay hidden', async () => {
    const { merchant, admin, sf } = await setup();
    const post = (body: object) =>
      ctx.http().post(`${admin}/blog-posts`).set(merchant.auth).send(body).expect(201);
    const now = new Date(Date.now() - 60_000).toISOString();
    const live = await post({
      title: 'Spring collection',
      excerpt: 'New mugs',
      body: 'Hello.\n\nWorld.',
      author: 'Sam',
      tags: ['News', 'mugs'],
      publishedAt: now,
    });
    await post({ title: 'Draft idea' });
    await post({
      title: 'Next month',
      publishedAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
    await post({
      title: 'Older',
      tags: ['news'],
      publishedAt: new Date(Date.now() - 86_400_000).toISOString(),
    });

    const list = await sf('get', '/blog').expect(200);
    expect(list.body.items.map((p: { title: string }) => p.title)).toEqual([
      'Spring collection',
      'Older',
    ]);
    expect(list.body.items[0]).toMatchObject({
      handle: 'spring-collection',
      author: 'Sam',
      tags: ['news', 'mugs'],
    });
    const tagged = await sf('get', '/blog?tag=mugs').expect(200);
    expect(tagged.body.total).toBe(1);
    await sf('get', '/blog/draft-idea').expect(404);
    await sf('get', '/blog/next-month').expect(404);
    expect((await sf('get', '/blog/spring-collection').expect(200)).body.body).toBe(
      'Hello.\n\nWorld.',
    );

    // Unpublishing hides it again; the admin still lists every post.
    await ctx
      .http()
      .put(`${admin}/blog-posts/${live.body.id}`)
      .set(merchant.auth)
      .send({ title: 'Spring collection', publishedAt: null })
      .expect(200);
    await sf('get', '/blog/spring-collection').expect(404);
    const all = await ctx.http().get(`${admin}/blog-posts`).set(merchant.auth).expect(200);
    expect(all.body).toHaveLength(4);

    await ctx
      .http()
      .put(`${admin}/menus/main`)
      .set(merchant.auth)
      .send({ items: [{ title: 'Journal', link: { type: 'blog' } }] })
      .expect(200);
    expect((await sf('get', '/shop').expect(200)).body.menus.main).toEqual([
      { title: 'Journal', href: '/blog', external: false, children: [] },
    ]);
    const map = await sf('get', '/sitemap').expect(200);
    expect(map.body.posts.map((p: { handle: string }) => p.handle)).toEqual(['older']);
  });

  it('stores articles as blocks with SEO fields, related posts and safe links', async () => {
    const { merchant, admin, sf } = await setup();
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();
    const article = {
      title: 'How to wash linen',
      excerpt: 'Keep linen soft for years.',
      author: 'Asha',
      tags: ['care'],
      publishedAt: yesterday,
      coverImageUrl: 'https://cdn.example.com/linen.webp',
      coverImageAlt: 'Folded linen shirts',
      seoTitle: 'How to wash linen without shrinking it',
      seoDescription: 'Cold water, gentle spin, air dry.',
      focusKeyword: 'wash linen',
      blocks: [
        {
          id: 'aaaaaaaa',
          type: 'paragraph',
          text: 'Wash **cold** and see [our shirts](/collections/linen).',
        },
        { id: 'bbbbbbbb', type: 'heading', level: 2, text: 'Why does linen shrink?' },
        { id: 'cccccccc', type: 'paragraph', text: 'Never [click](javascript:alert(1)) this.' },
        {
          id: 'dddddddd',
          type: 'faq',
          items: [{ question: 'Can I tumble dry?', answer: 'Low heat only.' }],
        },
      ],
    };
    const created = await ctx
      .http()
      .post(`${admin}/blog-posts`)
      .set(merchant.auth)
      .send(article)
      .expect(201);
    expect(created.body).toMatchObject({
      status: 'published',
      seoTitle: 'How to wash linen without shrinking it',
      focusKeyword: 'wash linen',
      noindex: false,
    });
    expect(created.body.blocks).toHaveLength(4);
    // The plain-text body is derived from the blocks, without markup.
    expect(created.body.body).toContain('Wash cold and see our shirts.');
    expect(created.body.body).toContain('Never [click](javascript:alert(1)) this.');

    await ctx
      .http()
      .post(`${admin}/blog-posts`)
      .set(merchant.auth)
      .send({ title: 'Linen vs cotton', tags: ['care'], publishedAt: yesterday })
      .expect(201);
    await ctx
      .http()
      .post(`${admin}/blog-posts`)
      .set(merchant.auth)
      .send({ title: 'Hidden notes', publishedAt: yesterday, noindex: true })
      .expect(201);

    const page = await sf('get', '/blog/how-to-wash-linen').expect(200);
    expect(page.body).toMatchObject({
      coverImageAlt: 'Folded linen shirts',
      readingMinutes: 1,
      related: [expect.objectContaining({ handle: 'linen-vs-cotton' }), expect.anything()],
    });
    expect(page.body).not.toHaveProperty('focusKeyword');
    expect(page.body.related[0].handle).toBe('linen-vs-cotton');

    const list = await sf('get', '/blog').expect(200);
    expect(list.body.items[0]).not.toHaveProperty('blocks');
    const map = await sf('get', '/sitemap').expect(200);
    expect(map.body.posts.map((p: { handle: string }) => p.handle)).not.toContain('hidden-notes');

    // Blocks are data only: unknown types, script links and odd ids are refused.
    for (const blocks of [
      [{ id: 'eeeeeeee', type: 'html', text: '<script>' }],
      [{ id: 'eeeeeeee', type: 'image', url: 'javascript:alert(1)' }],
      [{ id: 'eeeeeeee', type: 'button', label: 'Go', link: 'javascript:alert(1)' }],
      [{ id: '"><img', type: 'divider' }],
    ]) {
      await ctx
        .http()
        .post(`${admin}/blog-posts`)
        .set(merchant.auth)
        .send({ title: 'Bad', blocks })
        .expect(400);
    }
  });
});
