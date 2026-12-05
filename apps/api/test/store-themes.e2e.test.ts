import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  storefrontClient,
  type TestContext,
  usePlan,
} from './utils.js';

describe('Theme library: own themes (Pro)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('is a Pro feature; listing explains it on other plans', async () => {
    const m = await merchantWithStore(ctx); // Standard
    const admin = `/api/v1/admin/stores/${m.store.id}`;
    const list = await ctx.http().get(`${admin}/themes`).set(m.auth).expect(200);
    expect(list.body).toEqual({ allowed: false, themes: [] });
    const denied = await ctx
      .http()
      .post(`${admin}/themes`)
      .set(m.auth)
      .send({ name: 'Diwali', source: 'blank' })
      .expect(402);
    expect(denied.body).toMatchObject({ code: 'feature_not_in_plan' });
  });

  it('creates, edits through the draft, publishes, renames, copies and deletes themes', async () => {
    const m = await merchantWithStore(ctx);
    await usePlan(ctx, m.store.id, 'pro');
    const admin = `/api/v1/admin/stores/${m.store.id}`;
    const http = () => ctx.http();

    const blank = (
      await http()
        .post(`${admin}/themes`)
        .set(m.auth)
        .send({ name: 'Diwali', source: 'blank' })
        .expect(201)
    ).body;
    expect(blank).toMatchObject({ name: 'Diwali', live: false, editing: false });
    expect(blank.settings.blocks.map((b: { type: string }) => b.type)).toEqual(['heading', 'text']);
    expect(blank.settings.showNewsletter).toBe(false);

    await http()
      .post(`${admin}/themes`)
      .set(m.auth)
      .send({ name: 'Nope', source: 'template', templateId: 'no-such-template' })
      .expect(422);

    // Unpublished edits of the live design are kept as a theme when another one is opened.
    await http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({ preset: 'minimal', settings: { brandColor: '#123456' } })
      .expect(200);
    await http().post(`${admin}/themes/${blank.id}/edit`).set(m.auth).expect(204);
    const kept = (await http().get(`${admin}/themes`).set(m.auth).expect(200)).body.themes.find(
      (t: { name: string }) => t.name.startsWith('Unpublished edits'),
    );
    expect(kept.settings.brandColor).toBe('#123456');
    await http().delete(`${admin}/themes/${kept.id}`).set(m.auth).expect(204);

    // Opening it in the editor makes it the draft; autosaves land in the saved theme too.
    await http().post(`${admin}/themes/${blank.id}/edit`).set(m.auth).expect(204);
    const draft = (await http().get(`${admin}/theme/draft`).set(m.auth).expect(200)).body.draft;
    expect(draft.theme).toEqual({ id: blank.id, name: 'Diwali' });
    const saved = await http()
      .put(`${admin}/theme/draft`)
      .set(m.auth)
      .send({ preset: draft.preset, settings: { ...draft.settings, brandColor: '#aa2200' } })
      .expect(200);
    expect(saved.body.theme).toEqual({ id: blank.id, name: 'Diwali' });
    let list = (await http().get(`${admin}/themes`).set(m.auth).expect(200)).body;
    expect(list.allowed).toBe(true);
    expect(list.themes[0]).toMatchObject({ id: blank.id, editing: true, live: false });
    expect(list.themes[0].settings.brandColor).toBe('#aa2200');

    // Publishing from the editor makes the storefront show it and marks it live.
    await http().post(`${admin}/theme/draft/publish`).set(m.auth).expect(200);
    const sf = storefrontClient(ctx, `${m.store.subdomain}.localhost:3200`);
    const shop = (await sf('get', '/shop').expect(200)).body;
    expect(shop.theme.settings.brandColor).toBe('#aa2200');
    list = (await http().get(`${admin}/themes`).set(m.auth).expect(200)).body;
    expect(list.themes[0]).toMatchObject({ live: true, editing: false });

    // Copy, rename, publish the copy straight from the library.
    const copy = (
      await http().post(`${admin}/themes/${blank.id}/duplicate`).set(m.auth).expect(201)
    ).body;
    expect(copy.name).toBe('Copy of Diwali');
    await http().patch(`${admin}/themes/${copy.id}`).set(m.auth).send({ name: 'Holi' }).expect(200);
    await http().post(`${admin}/themes/${copy.id}/publish`).set(m.auth).expect(204);
    list = (await http().get(`${admin}/themes`).set(m.auth).expect(200)).body;
    expect(
      list.themes.map((t: { name: string; live: boolean }) => [t.name, t.live]).sort(),
    ).toEqual([
      ['Diwali', false],
      ['Holi', true],
    ]);

    // Deleting the live one keeps the storefront design; another store cannot touch them.
    await http().delete(`${admin}/themes/${copy.id}`).set(m.auth).expect(204);
    expect((await sf('get', '/shop').expect(200)).body.theme.settings.brandColor).toBe('#aa2200');
    const stranger = await merchantWithStore(ctx);
    await usePlan(ctx, stranger.store.id, 'pro');
    await http()
      .delete(`/api/v1/admin/stores/${stranger.store.id}/themes/${blank.id}`)
      .set(stranger.auth)
      .expect(404);
  });
});
