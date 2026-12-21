import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EMAIL_SENDER, type MemoryEmailSender } from '../src/email/email.js';
import { MarketingService, REMINDER_ID } from '../src/platform/marketing.service.js';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  signup,
  type TestContext,
  uniqueEmail,
} from './utils.js';

const HOUR = 3_600_000;
const CONTENT = {
  subject: 'Hello {{name}}',
  heading: 'News',
  body: 'Hi {{name}},\n\nSomething new for you.',
  buttonLabel: 'Open',
  buttonUrl: 'https://example.com/open',
};

describe('platform marketing and invoices', () => {
  let ctx: TestContext;
  let admin: { Authorization: string };
  let support: { Authorization: string };
  let marketing: MarketingService;
  let mail: MemoryEmailSender;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
    marketing = ctx.app.get(MarketingService);
    mail = ctx.app.get<MemoryEmailSender>(EMAIL_SENDER);
    const staff = async (platformRole: 'SUPER_ADMIN' | 'SUPPORT') => {
      const session = await signup(ctx);
      await ctx.platform.user.update({
        where: { id: session.user.id },
        data: { platformRole },
      });
      return { Authorization: `Bearer ${session.token}` };
    };
    admin = await staff('SUPER_ADMIN');
    support = await staff('SUPPORT');
  });

  afterAll(async () => {
    await ctx?.close();
  });

  /** A merchant who opened a plan checkout `hoursAgo` and never paid. */
  async function leftCheckout(hoursAgo: number) {
    const m = await merchantWithStore(ctx);
    await ctx.platform.subscription.update({
      where: { storeId: m.store.id },
      data: {
        provider: 'razorpay',
        providerRef: `sub_${m.store.id}`,
        providerPhase: 'pending_auth',
      },
    });
    await ctx.platform.auditLog.create({
      data: {
        storeId: m.store.id,
        action: 'billing.checkout_started',
        entityType: 'subscription',
        createdAt: new Date(Date.now() - hoursAgo * HOUR),
      },
    });
    return { email: m.session.user.email, storeId: m.store.id, auth: m.auth };
  }

  const emails = async (audience: Parameters<MarketingService['people']>[0]) =>
    (await marketing.people(audience)).map((p) => p.email);
  const sentTo = (email: string) => mail.sent.filter((m) => m.bulk && m.to === email);

  it('keeps merchants and support staff out', async () => {
    const m = await merchantWithStore(ctx);
    const send = { audience: 'all_users', ...CONTENT };
    await ctx.http().get('/api/v1/platform/marketing').set(m.auth).expect(403);
    await ctx.http().get('/api/v1/platform/invoices').set(m.auth).expect(403);
    await ctx.http().get('/api/v1/platform/marketing').set(support).expect(200);
    await ctx
      .http()
      .post('/api/v1/platform/marketing/campaigns')
      .set(support)
      .send(send)
      .expect(403);
  });

  it('puts each person in the right group', async () => {
    const left = await leftCheckout(5);
    const trial = await merchantWithStore(ctx);
    const paying = await merchantWithStore(ctx);
    await ctx.platform.subscription.update({
      where: { storeId: paying.store.id },
      data: { status: 'ACTIVE', provider: 'razorpay', providerPhase: 'regular' },
    });
    const noStore = await signup(ctx);

    expect(await emails('checkout_abandoned')).toEqual([left.email]);
    const unpaid = await emails('not_subscribed');
    expect(unpaid).toEqual(expect.arrayContaining([left.email, trial.session.user.email]));
    expect(unpaid).not.toContain(paying.session.user.email);
    expect(await emails('subscribed')).toEqual([paying.session.user.email]);
    expect(await emails('no_store')).toEqual([noStore.user.email]);
  });

  it('uploads leads apart from users, and stops counting them once they join', async () => {
    const user = await signup(ctx);
    const lead = uniqueEmail('lead');
    const upload = (rows: { email: string; name: string | null; phone: null }[]) =>
      ctx
        .http()
        .post('/api/v1/platform/marketing/leads')
        .set(admin)
        .send({ source: 'Expo', consent: true, rows });
    const rows = [
      { email: lead.toUpperCase(), name: 'Asha Rao', phone: null },
      { email: user.user.email, name: null, phone: null },
    ];
    expect((await upload(rows).expect(201)).body).toEqual({
      added: 1,
      duplicates: 0,
      existingUsers: 1,
    });
    expect((await upload(rows).expect(201)).body).toMatchObject({ added: 0, duplicates: 1 });
    await ctx
      .http()
      .post('/api/v1/platform/marketing/leads')
      .set(admin)
      .send({ source: 'Expo', consent: false, rows })
      .expect(400);
    expect(await emails('leads')).toEqual([lead]);
    expect(await emails('all_users')).not.toContain(lead);

    await signup(ctx, { email: lead });
    expect(await emails('leads')).toEqual([]);
    const list = await ctx.http().get('/api/v1/platform/marketing/leads').set(admin).expect(200);
    expect(list.body.items).toMatchObject([{ email: lead, state: 'joined' }]);
  });

  it('sends a campaign once per person and honours the unsubscribe link', async () => {
    const lead = uniqueEmail('lead');
    await ctx
      .http()
      .post('/api/v1/platform/marketing/leads')
      .set(admin)
      .send({ source: 'Web', consent: true, rows: [{ email: lead, name: 'Ravi K', phone: null }] })
      .expect(201);
    const send = () =>
      ctx
        .http()
        .post('/api/v1/platform/marketing/campaigns')
        .set(admin)
        .send({ audience: 'leads', ...CONTENT });
    expect((await send().expect(201)).body).toMatchObject({ recipients: 1 });
    expect(await marketing.sendDue()).toBe(1);
    expect(await marketing.sendDue()).toBe(0);
    const [message] = sentTo(lead);
    expect(message).toMatchObject({ subject: 'Hello Ravi' });
    expect(message!.text).toContain('Hi Ravi,');
    expect(message!.html).toContain('/brand/email/sell-online.jpg');
    expect(message!.html).toContain('/brand/email/footer.jpg');
    expect(message!.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');

    const id = /\/unsubscribe\/([0-9a-f-]{36})/.exec(message!.html!)![1]!;
    await ctx.http().post(`/api/v1/public/marketing/unsubscribe/${id}`).expect(204);
    await ctx.http().post(`/api/v1/public/marketing/unsubscribe/${id}`).expect(204);
    await ctx
      .http()
      .post('/api/v1/public/marketing/unsubscribe/00000000-0000-4000-8000-000000000000')
      .expect(404);
    expect(await emails('leads')).toEqual([]);
    await send().expect(400);
  });

  it('stops a campaign before the rest goes out', async () => {
    const { body } = await ctx
      .http()
      .post('/api/v1/platform/marketing/campaigns')
      .set(admin)
      .send({ audience: 'all_users', ...CONTENT })
      .expect(201);
    expect(await marketing.sendDue(1)).toBe(1);
    await ctx
      .http()
      .post(`/api/v1/platform/marketing/campaigns/${body.id}/stop`)
      .set(admin)
      .expect(204);
    expect(await marketing.sendDue()).toBe(0);
    const overview = await ctx.http().get('/api/v1/platform/marketing').set(admin).expect(200);
    expect(overview.body.campaigns[0]).toMatchObject({ id: body.id, status: 'STOPPED', sent: 1 });
  });

  it('reminds people who left a checkout once, only while switched on, and not after they buy', async () => {
    const save = (enabled: boolean) =>
      ctx
        .http()
        .put('/api/v1/platform/marketing/checkout-reminder')
        .set(admin)
        .send({ enabled, ...CONTENT })
        .expect(204);
    const old = await leftCheckout(6);
    expect(await marketing.queueReminders()).toBe(0);
    await save(true);
    // Left before the reminder was switched on: never emailed.
    expect(await marketing.queueReminders()).toBe(0);

    await ctx.platform.marketingCampaign.update({
      where: { id: REMINDER_ID },
      data: { enabledAt: new Date(Date.now() - 5.5 * HOUR) },
    });
    const due = await leftCheckout(4);
    const recent = await leftCheckout(1);
    const buyer = await leftCheckout(4);
    await marketing.queueReminders();
    await ctx.platform.subscription.update({
      where: { storeId: buyer.storeId },
      data: { providerPhase: 'regular' },
    });
    await marketing.sendDue();
    await marketing.sendDue();
    expect(sentTo(due.email)).toHaveLength(1);
    // `old` and `buyer` may have had the earlier test campaign, never this reminder.
    const reminded = await ctx.platform.marketingDelivery.findMany({
      where: { campaignId: REMINDER_ID, status: 'SENT' },
    });
    const addresses = reminded.map((d) => d.email);
    expect(addresses).toContain(due.email);
    for (const other of [old, recent, buyer]) expect(addresses).not.toContain(other.email);
    await save(false);
  });

  it('lists MakeeShop invoices and merchant orders apart, with the PDF for staff', async () => {
    const m = await merchantWithStore(ctx);
    const plan = await ctx.platform.plan.findFirstOrThrow({ where: { code: 'standard' } });
    await ctx
      .http()
      .post(`/api/v1/admin/stores/${m.store.id}/billing/plan`)
      .set(m.auth)
      .send({ planId: plan.id })
      .expect((res) => expect(res.status).toBeLessThan(300));
    const list = (side: string) =>
      ctx
        .http()
        .get(`/api/v1/platform/invoices?side=${side}&q=${m.store.subdomain}`)
        .set(admin)
        .expect(200);
    const { body } = await list('platform');
    expect(body.items).toMatchObject([
      { amount: 11_682, tax: 1_782, currency: 'INR', status: 'PAID', store: { id: m.store.id } },
    ]);
    expect(body.items[0].number).toMatch(/^MES\//);
    expect((await list('merchant')).body.items).toEqual([]);
    const pdf = await ctx
      .http()
      .get(`/api/v1/platform/invoices/${body.items[0].id}/pdf`)
      .set(admin)
      .expect(200);
    expect(Buffer.from(pdf.body.base64, 'base64').subarray(0, 4).toString()).toBe('%PDF');
  });
});
