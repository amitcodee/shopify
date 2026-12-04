import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  signup,
  type TestContext,
} from './utils.js';

describe('Platform support access (time-limited store access for super admins)', () => {
  let ctx: TestContext;
  let admin: { Authorization: string };
  let adminId: string;
  let support: { Authorization: string };
  let m: Awaited<ReturnType<typeof merchantWithStore>>;
  const reason = 'Merchant reported checkout errors on ticket 42';

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
    const superAdmin = await signup(ctx);
    adminId = superAdmin.user.id;
    await ctx.platform.user.update({
      where: { id: adminId },
      data: { platformRole: 'SUPER_ADMIN' },
    });
    admin = { Authorization: `Bearer ${superAdmin.token}` };
    const supportUser = await signup(ctx);
    await ctx.platform.user.update({
      where: { id: supportUser.user.id },
      data: { platformRole: 'SUPPORT' },
    });
    support = { Authorization: `Bearer ${supportUser.token}` };
    m = await merchantWithStore(ctx);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  const base = () => `/api/v1/platform/stores/${m.store.id}/support-access`;
  const storeApi = (path = '') => `/api/v1/admin/stores/${m.store.id}${path}`;

  it('gives a super admin no store access without a grant', async () => {
    await ctx.http().get(storeApi()).set(admin).expect(404);
    await ctx.http().get(storeApi('/products')).set(admin).expect(404);
  });

  it('lets only super admins start it, with a real reason', async () => {
    await ctx.http().post(base()).set(support).send({ reason }).expect(403);
    await ctx.http().post(base()).set(m.auth).send({ reason }).expect(403);
    await ctx.http().post(base()).set(admin).send({ reason: 'help' }).expect(400);
  });

  it('opens the store with ADMIN rights, audits it twice and emails the owner', async () => {
    const started = await ctx.http().post(base()).set(admin).send({ reason }).expect(201);
    expect(started.body).toMatchObject({ reason, active: true, user: { id: adminId } });

    const store = await ctx.http().get(storeApi()).set(admin).expect(200);
    expect(store.body.role).toBe('ADMIN');
    expect(store.body.supportAccessEndsAt).toBe(started.body.expiresAt);
    const created = await ctx
      .http()
      .post(storeApi('/products'))
      .set(admin)
      .send({ title: 'Fixed by support', variants: [{ price: 100 }] })
      .expect(201);
    expect(created.body.title).toBe('Fixed by support');

    // Owner-only actions stay out of reach.
    const plan = await ctx.platform.plan.findFirstOrThrow({ where: { isDefault: true } });
    await ctx
      .http()
      .post(storeApi('/billing/plan'))
      .set(admin)
      .send({ planId: plan.id })
      .expect(403);

    const platformLog = await ctx.platform.platformAuditLog.findMany({
      where: { targetId: m.store.id, action: 'store.support_access.started' },
    });
    expect(platformLog).toHaveLength(1);
    const storeLog = await ctx.platform.auditLog.findMany({
      where: { storeId: m.store.id, actorUserId: adminId },
      orderBy: { createdAt: 'asc' },
    });
    expect(storeLog.map((e) => e.action)).toEqual(
      expect.arrayContaining(['platform.support_access.started', 'product.created']),
    );
    const mail = await ctx.platform.outboxMessage.findMany({ where: { tenantId: m.store.id } });
    const access = mail.find((x) =>
      String((x.payload as { subject?: string }).subject).startsWith('Platform support opened'),
    );
    expect(access?.payload).toMatchObject({ to: m.session.user.email });
    expect(String((access?.payload as { text: string }).text)).toContain(reason);

    // The owner sees the grant in the platform list too (read-only for SUPPORT).
    const list = await ctx.http().get(base()).set(support).expect(200);
    expect(list.body[0]).toMatchObject({ active: true, reason });
  });

  it('ends on request, and an expired grant no longer works', async () => {
    await ctx.http().delete(base()).set(admin).expect(204);
    await ctx.http().get(storeApi()).set(admin).expect(404);
    const ended = await ctx.platform.auditLog.findFirst({
      where: { storeId: m.store.id, action: 'platform.support_access.ended' },
    });
    expect(ended).not.toBeNull();

    await ctx.http().post(base()).set(admin).send({ reason }).expect(201);
    await ctx.http().get(storeApi()).set(admin).expect(200);
    await ctx.platform.platformStoreAccess.updateMany({
      where: { storeId: m.store.id, endedAt: null },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await ctx.http().get(storeApi()).set(admin).expect(404);
  });

  it('does not let a support role or another store member in through a grant', async () => {
    await ctx.platform.platformStoreAccess.create({
      data: {
        storeId: m.store.id,
        userId: (await ctx.platform.user.findFirstOrThrow({ where: { platformRole: 'SUPPORT' } }))
          .id,
        reason,
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    await ctx.http().get(storeApi()).set(support).expect(404);
    const other = await merchantWithStore(ctx);
    await ctx.http().get(storeApi()).set(other.auth).expect(404);
  });
});
