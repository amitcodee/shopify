import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sniffSupportFile } from '../src/support/support.js';
import {
  createTestApp,
  merchantWithStore,
  resetDatabase,
  signup,
  type TestContext,
} from './utils.js';

// A 1×1 PNG.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

describe('Support tickets', () => {
  let ctx: TestContext;
  let staff: { Authorization: string };
  let staffId: string;
  let m: Awaited<ReturnType<typeof merchantWithStore>>;
  let other: Awaited<ReturnType<typeof merchantWithStore>>;
  let ticketId: string;
  let attachmentId: string;

  const storeBase = (s = m) => `/api/v1/admin/stores/${s.store.id}/support/tickets`;
  const platformBase = '/api/v1/platform/support/tickets';

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetDatabase(ctx.owner);
    const supportUser = await signup(ctx);
    staffId = supportUser.user.id;
    await ctx.platform.user.update({ where: { id: staffId }, data: { platformRole: 'SUPPORT' } });
    staff = { Authorization: `Bearer ${supportUser.token}` };
    m = await merchantWithStore(ctx);
    other = await merchantWithStore(ctx);
  });

  afterAll(async () => {
    await ctx?.close();
  });

  it('recognises files by their bytes, not their name', () => {
    expect(sniffSupportFile(PNG, 'shot.png')).toBe('image/png');
    expect(sniffSupportFile(Buffer.from('%PDF-1.7\n'), 'x.pdf')).toBe('application/pdf');
    expect(sniffSupportFile(Buffer.from('a,b\n1,2\n'), 'orders.csv')).toBe('text/csv');
    expect(sniffSupportFile(Buffer.from('<script>alert(1)</script>'), 'evil.png')).toBeNull();
    expect(sniffSupportFile(Buffer.from('<html></html>'), 'page.html')).toBeNull();
    expect(sniffSupportFile(Buffer.from([0x4d, 0x5a, 0x00, 0x01]), 'notes.txt')).toBeNull();
  });

  it('lets a merchant open a ticket with an attachment, and emails support', async () => {
    const res = await ctx
      .http()
      .post(storeBase())
      .set(m.auth)
      .field('subject', 'Payouts are not arriving')
      .field('category', 'payments')
      .field('priority', 'HIGH')
      .field('body', 'Nothing since Monday. Screenshot attached.')
      .attach('files', PNG, 'payout.png');
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body).toMatchObject({
      subject: 'Payouts are not arriving',
      status: 'OPEN',
      priority: 'HIGH',
      messageCount: 1,
    });
    ticketId = res.body.id;
    attachmentId = res.body.messages[0].attachments[0].id;
    expect(res.body.messages[0].attachments[0]).toMatchObject({
      filename: 'payout.png',
      contentType: 'image/png',
      size: PNG.length,
    });
    const mail = await ctx.platform.outboxMessage.findMany({ where: { tenantId: m.store.id } });
    expect(
      mail.some((x) =>
        String((x.payload as { subject: string }).subject).includes('Payouts are not arriving'),
      ),
    ).toBe(true);

    const download = await ctx
      .http()
      .get(`${storeBase()}/${ticketId}/attachments/${attachmentId}`)
      .set(m.auth)
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(download.headers['content-disposition']).toMatch(/^attachment;/);
    expect(download.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(download.body as Buffer, PNG)).toBe(0);
  });

  it('rejects files that are not what they claim', async () => {
    await ctx
      .http()
      .post(storeBase())
      .set(m.auth)
      .field('subject', 'Bad file')
      .field('category', 'other')
      .field('body', 'see file')
      .attach('files', Buffer.from('<script>alert(1)</script>'), 'pic.png')
      .expect(400);
  });

  it('keeps tickets inside their store', async () => {
    await ctx
      .http()
      .get(`${storeBase(m)}/${ticketId}`)
      .set(other.auth)
      .expect(404);
    await ctx
      .http()
      .get(`${storeBase(other)}/${ticketId}`)
      .set(other.auth)
      .expect(404);
    await ctx
      .http()
      .get(`${storeBase(other)}/${ticketId}/attachments/${attachmentId}`)
      .set(other.auth)
      .expect(404);
    const list = await ctx.http().get(storeBase(other)).set(other.auth).expect(200);
    expect(list.body.total).toBe(0);
    await ctx.http().get(platformBase).set(m.auth).expect(403);
  });

  it('lets support staff reply, keep internal notes private, and assign the ticket', async () => {
    const queue = await ctx
      .http()
      .get(platformBase)
      .query({ status: 'active' })
      .set(staff)
      .expect(200);
    expect(queue.body.items.map((t: { id: string }) => t.id)).toContain(ticketId);
    expect(queue.body.counts.OPEN).toBeGreaterThanOrEqual(1);

    const note = await ctx
      .http()
      .post(`${platformBase}/${ticketId}/messages`)
      .set(staff)
      .field('body', 'Gateway shows a KYC hold. Internal only.')
      .field('internal', 'true')
      .attach('files', PNG, 'internal.png')
      .expect(201);
    expect(note.body.status).toBe('OPEN');
    const internalAttachment = note.body.messages.at(-1).attachments[0].id as string;

    const reply = await ctx
      .http()
      .post(`${platformBase}/${ticketId}/messages`)
      .set(staff)
      .field('body', 'Your payout account needs one more document. Upload it in Payments.')
      .expect(201);
    expect(reply.body).toMatchObject({ status: 'PENDING', assignedTo: { id: staffId } });

    const seen = await ctx.http().get(`${storeBase()}/${ticketId}`).set(m.auth).expect(200);
    expect(seen.body.messages.map((x: { body: string }) => x.body)).toEqual([
      'Nothing since Monday. Screenshot attached.',
      'Your payout account needs one more document. Upload it in Payments.',
    ]);
    expect(seen.body.messages[1]).toMatchObject({ fromStaff: true, author: null });
    await ctx
      .http()
      .get(`${storeBase()}/${ticketId}/attachments/${internalAttachment}`)
      .set(m.auth)
      .expect(404);

    const opener = await ctx.platform.outboxMessage.findMany({ where: { tenantId: m.store.id } });
    expect(
      opener.some(
        (x) =>
          (x.payload as { to: string }).to === m.session.user.email &&
          String((x.payload as { subject: string }).subject).includes('Support replied'),
      ),
    ).toBe(true);
    expect(
      opener.some((x) => String((x.payload as { text: string }).text).includes('KYC hold')),
    ).toBe(false);

    await ctx
      .http()
      .patch(`${platformBase}/${ticketId}`)
      .set(staff)
      .send({ assignedToId: m.session.user.id })
      .expect(400);
    const unassigned = await ctx
      .http()
      .patch(`${platformBase}/${ticketId}`)
      .set(staff)
      .send({ assignedToId: null, priority: 'URGENT' })
      .expect(200);
    expect(unassigned.body).toMatchObject({ assignedTo: null, priority: 'URGENT' });
  });

  it('reopens on a merchant reply, resolves, and refuses replies once closed', async () => {
    const reply = await ctx
      .http()
      .post(`${storeBase()}/${ticketId}/messages`)
      .set(m.auth)
      .field('body', 'Uploaded the document.')
      .expect(201);
    expect(reply.body.status).toBe('OPEN');

    const resolved = await ctx
      .http()
      .post(`${storeBase()}/${ticketId}/resolve`)
      .set(m.auth)
      .expect(201);
    expect(resolved.body.status).toBe('RESOLVED');
    expect(resolved.body.resolvedAt).not.toBeNull();

    await ctx
      .http()
      .patch(`${platformBase}/${ticketId}`)
      .set(staff)
      .send({ status: 'CLOSED' })
      .expect(200);
    await ctx
      .http()
      .post(`${storeBase()}/${ticketId}/messages`)
      .set(m.auth)
      .field('body', 'One more thing')
      .expect(409);
    await ctx.http().get(`${storeBase()}/${randomUUID()}`).set(m.auth).expect(404);
  });
});
