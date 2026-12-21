import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  type checkoutReminderInputSchema,
  type ImportLeadsResult,
  type importLeadsInputSchema,
  type leadQuerySchema,
  type MarketingAudience,
  marketingAudienceSchema,
  type MarketingContent,
  type MarketingLeadPage,
  type MarketingOverview,
  type sendCampaignInputSchema,
} from '@repo/contracts';
import type { Prisma, PrismaClient } from '@repo/db';
import type { z } from 'zod';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { ENV, type Env } from '../config/env.js';
import { PLATFORM_DB } from '../database/database.module.js';
import { EMAIL_SENDER, type EmailMessage, type EmailSender } from '../email/email.js';
import { platformEmail } from '../email/platform-email.js';
import { OutboxService } from '../outbox/outbox.service.js';
import { marketingBanners, marketingDrafts } from './marketing-drafts.js';
import { PlatformSettingsService } from './platform-settings.service.js';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
/** A checkout counts as left once this much time passes without a payment. */
const REMINDER_DELAY_MS = 3 * HOUR_MS;
/** The reminder is about something recent; older checkouts are for a campaign to reach. */
const REMINDER_MAX_AGE_MS = 7 * DAY_MS;
const ABANDONED_WINDOW_MS = 30 * DAY_MS;
const MAX_ATTEMPTS = 3;
/** The one automatic campaign. */
export const REMINDER_ID = '00000000-0000-4000-8000-00000000c0de';

interface Person {
  email: string;
  name: string | null;
}

/** The store pays for a plan (or has authorised its mandate, or was given the plan by staff). */
const SUBSCRIBED: Prisma.SubscriptionWhereInput = {
  status: { in: ['TRIALING', 'ACTIVE', 'PAST_DUE'] },
  provider: { not: 'none' },
  OR: [{ providerPhase: null }, { providerPhase: { not: 'pending_auth' } }],
};
const OWNS_SUBSCRIBED_STORE: Prisma.UserWhereInput = {
  memberships: { some: { role: 'OWNER', store: { subscription: SUBSCRIBED } } },
};
/** Merchants who confirmed their address; staff and disabled accounts are never marketed to. */
const REACHABLE: Prisma.UserWhereInput = {
  platformRole: 'NONE',
  disabledAt: null,
  emailVerifiedAt: { not: null },
};

/** `{{name}}` becomes the first name ("there" when unknown). */
export function personalise(text: string, name: string | null): string {
  const first = name?.trim().split(/\s+/)[0] || 'there';
  return text.replace(/\{\{\s*name\s*\}\}/gi, () => first);
}

/**
 * MakeeShop's own marketing emails. They are sent here at a slow, capped pace instead of through
 * the outbox, so a large campaign never delays order emails or sign-in codes.
 */
@Injectable()
export class MarketingService {
  private readonly logger = new Logger(MarketingService.name);

  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    @Inject(ENV) private readonly env: Env,
    @Inject(EMAIL_SENDER) private readonly sender: EmailSender,
    private readonly outbox: OutboxService,
    private readonly settings: PlatformSettingsService,
  ) {}

  private get siteUrl(): string {
    return this.env.STOREFRONT_PUBLIC_URL.replace('{subdomain}.', '');
  }

  // ── Audiences ───────────────────────────────────────────────────────────────

  /** Owners who opened a plan checkout between the two times and never finished it. */
  private async abandoned(from: Date, to: Date): Promise<Person[]> {
    const unfinished = await this.db.subscription.findMany({
      where: { providerPhase: 'pending_auth', store: { status: 'ACTIVE' } },
      select: { storeId: true },
    });
    if (unfinished.length === 0) return [];
    const started = await this.db.auditLog.findMany({
      where: {
        storeId: { in: unfinished.map((s) => s.storeId) },
        action: 'billing.checkout_started',
        createdAt: { gte: from, lte: to },
      },
      select: { storeId: true },
      distinct: ['storeId'],
    });
    if (started.length === 0) return [];
    return this.db.user.findMany({
      where: {
        ...REACHABLE,
        memberships: { some: { role: 'OWNER', storeId: { in: started.map((s) => s.storeId) } } },
        // Someone already paying for another store is a customer, not a lost sale.
        NOT: OWNS_SUBSCRIBED_STORE,
      },
      select: { email: true, name: true },
    });
  }

  /** Everyone in an audience, without the people who unsubscribed. */
  async people(audience: MarketingAudience, now = new Date()): Promise<Person[]> {
    const users = (where: Prisma.UserWhereInput): Promise<Person[]> =>
      this.db.user.findMany({
        where: { ...REACHABLE, ...where },
        select: { email: true, name: true },
      });
    let people: Person[];
    switch (audience) {
      case 'checkout_abandoned':
        people = await this.abandoned(new Date(now.getTime() - ABANDONED_WINDOW_MS), now);
        break;
      case 'not_subscribed':
        people = await users({
          memberships: { some: { role: 'OWNER', store: { status: 'ACTIVE' } } },
          NOT: OWNS_SUBSCRIBED_STORE,
        });
        break;
      case 'subscribed':
        people = await users(OWNS_SUBSCRIBED_STORE);
        break;
      case 'no_store':
        people = await users({ memberships: { none: {} } });
        break;
      case 'all_users':
        people = await users({});
        break;
      case 'leads': {
        const leads = await this.db.marketingLead.findMany({
          select: { email: true, name: true },
        });
        const joined = await this.registered(leads.map((l) => l.email));
        people = leads.filter((l) => !joined.has(l.email));
        break;
      }
    }
    const optOuts = await this.db.marketingOptOut.findMany({ select: { email: true } });
    const out = new Set(optOuts.map((o) => o.email));
    return people.filter((p) => !out.has(p.email));
  }

  /** Which of these addresses belong to a MakeeShop account. */
  private async registered(emails: string[]): Promise<Set<string>> {
    const found = new Set<string>();
    for (let i = 0; i < emails.length; i += 5000) {
      const rows = await this.db.user.findMany({
        where: { email: { in: emails.slice(i, i + 5000) } },
        select: { email: true },
      });
      for (const row of rows) found.add(row.email);
    }
    return found;
  }

  // ── Overview and sending ────────────────────────────────────────────────────

  async overview(now = new Date()): Promise<MarketingOverview> {
    const drafts = marketingDrafts(this.siteUrl, this.env.ADMIN_PUBLIC_URL);
    const [audiences, reminder, campaigns, queued, sentToday, unsubscribed] = await Promise.all([
      Promise.all(
        marketingAudienceSchema.options.map(async (id) => ({
          id,
          count: (await this.people(id, now)).length,
          draft: drafts[id],
        })),
      ),
      this.db.marketingCampaign.findUnique({ where: { id: REMINDER_ID } }),
      this.db.marketingCampaign.findMany({
        where: { automatic: false },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      this.db.marketingDelivery.count({ where: { status: { in: ['QUEUED', 'SENDING'] } } }),
      this.sentSince(new Date(now.getTime() - DAY_MS)),
      this.db.marketingOptOut.count(),
    ]);
    const counts = await this.db.marketingDelivery.groupBy({
      by: ['campaignId', 'status'],
      where: { campaignId: { in: [REMINDER_ID, ...campaigns.map((c) => c.id)] } },
      _count: { _all: true },
    });
    const count = (campaignId: string, ...statuses: string[]) =>
      counts
        .filter((c) => c.campaignId === campaignId && statuses.includes(c.status))
        .reduce((sum, c) => sum + c._count._all, 0);
    const text = reminder ?? drafts.checkout_abandoned;
    return {
      audiences,
      reminder: {
        subject: text.subject,
        heading: text.heading,
        body: text.body,
        buttonLabel: text.buttonLabel,
        buttonUrl: text.buttonUrl,
        enabled: reminder?.enabled ?? false,
        sent: count(REMINDER_ID, 'SENT'),
      },
      campaigns: campaigns.map((c) => ({
        id: c.id,
        audience: marketingAudienceSchema.parse(c.audience),
        subject: c.subject,
        status: c.stoppedAt ? 'STOPPED' : count(c.id, 'QUEUED', 'SENDING') > 0 ? 'SENDING' : 'SENT',
        recipients: count(c.id, 'QUEUED', 'SENDING', 'SENT', 'FAILED', 'SKIPPED'),
        sent: count(c.id, 'SENT'),
        failed: count(c.id, 'FAILED'),
        createdAt: c.createdAt.toISOString(),
      })),
      queued,
      sentToday,
      dailyLimit: this.env.MARKETING_DAILY_LIMIT,
      unsubscribed,
    };
  }

  private sentSince(since: Date): Promise<number> {
    return this.db.marketingDelivery.count({ where: { status: 'SENT', sentAt: { gte: since } } });
  }

  /** Queues a campaign for everyone in the audience right now. */
  async sendCampaign(
    input: z.output<typeof sendCampaignInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<{ id: string; recipients: number }> {
    const { audience, ...content } = input;
    const people = await this.people(audience);
    if (people.length === 0) {
      throw new BadRequestException('There is nobody in this group to email.');
    }
    const id = await this.db.$transaction(
      async (tx) => {
        const campaign = await tx.marketingCampaign.create({
          data: { audience, ...content, createdById: actor.id },
        });
        for (let i = 0; i < people.length; i += 1000) {
          await tx.marketingDelivery.createMany({
            data: people.slice(i, i + 1000).map((p) => ({
              campaignId: campaign.id,
              email: p.email,
              name: p.name,
            })),
            skipDuplicates: true,
          });
        }
        return campaign.id;
      },
      { timeout: 60_000 },
    );
    await this.audit(actor, meta, 'marketing.campaign_sent', id, {
      audience,
      subject: content.subject,
      recipients: people.length,
    });
    return { id, recipients: people.length };
  }

  /** Emails the draft to the admin writing it. */
  async sendTest(input: z.output<typeof sendCampaignInputSchema>, actor: AuthUser): Promise<void> {
    const message = await this.compose(input, { email: actor.email, name: actor.name }, 'test');
    await this.outbox.enqueueEmail(this.db, null, {
      ...message,
      subject: `[Test] ${message.subject}`,
    });
  }

  /** Stops a campaign: people not emailed yet are skipped. */
  async stop(campaignId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    const { count } = await this.db.marketingCampaign.updateMany({
      where: { id: campaignId, automatic: false, stoppedAt: null },
      data: { stoppedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException('Campaign not found.');
    await this.skipQueued(campaignId);
    await this.audit(actor, meta, 'marketing.campaign_stopped', campaignId);
  }

  private async skipQueued(campaignId: string): Promise<void> {
    await this.db.marketingDelivery.updateMany({
      where: { campaignId, status: 'QUEUED' },
      data: { status: 'SKIPPED' },
    });
  }

  // ── Checkout reminder ───────────────────────────────────────────────────────

  async saveReminder(
    input: z.output<typeof checkoutReminderInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<void> {
    const before = await this.db.marketingCampaign.findUnique({ where: { id: REMINDER_ID } });
    const alreadyOn = before?.enabled ? before.enabledAt : null;
    const data = { ...input, enabledAt: input.enabled ? (alreadyOn ?? new Date()) : null };
    await this.db.marketingCampaign.upsert({
      where: { id: REMINDER_ID },
      create: { id: REMINDER_ID, audience: 'checkout_abandoned', automatic: true, ...data },
      update: data,
    });
    if (!input.enabled) await this.skipQueued(REMINDER_ID);
    await this.audit(actor, meta, 'marketing.reminder_saved', REMINDER_ID, {
      enabled: input.enabled,
    });
  }

  /** Adds people who left a plan checkout since the reminder was switched on, once each. */
  async queueReminders(now = new Date()): Promise<number> {
    const reminder = await this.db.marketingCampaign.findUnique({ where: { id: REMINDER_ID } });
    if (!reminder?.enabled || !reminder.enabledAt) return 0;
    const from = new Date(
      Math.max(reminder.enabledAt.getTime(), now.getTime() - REMINDER_MAX_AGE_MS),
    );
    const to = new Date(now.getTime() - REMINDER_DELAY_MS);
    if (from >= to) return 0;
    const people = await this.abandoned(from, to);
    if (people.length === 0) return 0;
    const { count } = await this.db.marketingDelivery.createMany({
      data: people.map((p) => ({ campaignId: REMINDER_ID, email: p.email, name: p.name })),
      skipDuplicates: true,
    });
    return count;
  }

  // ── Delivery (background job) ───────────────────────────────────────────────

  /** Sends the next few queued emails, within the daily limit. Safe in several workers. */
  async sendDue(batch = 20, now = new Date()): Promise<number> {
    await this.queueReminders(now);
    // A worker that died mid-send: the email may have gone out, so it is not sent again.
    await this.db.marketingDelivery.updateMany({
      where: { status: 'SENDING', availableAt: { lt: new Date(now.getTime() - HOUR_MS) } },
      data: { status: 'FAILED', lastError: 'Interrupted while sending' },
    });
    const left =
      this.env.MARKETING_DAILY_LIMIT - (await this.sentSince(new Date(now.getTime() - DAY_MS)));
    const limit = Math.min(batch, left);
    if (limit <= 0) return 0;
    const due = await this.db.$queryRaw<{ id: string }[]>`
      UPDATE "MarketingDelivery" SET status = 'SENDING', "availableAt" = now()
      WHERE id IN (
        SELECT id FROM "MarketingDelivery"
        WHERE status = 'QUEUED' AND "availableAt" <= now()
        ORDER BY "createdAt"
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING id`;
    let sent = 0;
    for (const { id } of due) if (await this.deliver(id)) sent++;
    return sent;
  }

  private async deliver(id: string): Promise<boolean> {
    const delivery = await this.db.marketingDelivery.findUniqueOrThrow({
      where: { id },
      include: { campaign: true },
    });
    const { campaign, email } = delivery;
    const update = (data: Prisma.MarketingDeliveryUpdateInput) =>
      this.db.marketingDelivery.update({ where: { id }, data });
    // Things may have changed since the email was queued.
    const optedOut = await this.db.marketingOptOut.findUnique({ where: { email } });
    const bought =
      campaign.audience === 'checkout_abandoned' &&
      (await this.db.user.count({ where: { email, ...OWNS_SUBSCRIBED_STORE } })) > 0;
    if (optedOut || bought || campaign.stoppedAt || !campaign.enabled) {
      await update({ status: 'SKIPPED' });
      return false;
    }
    try {
      await this.sender.send(await this.compose(campaign, delivery, id));
    } catch (error) {
      const attempts = delivery.attempts + 1;
      this.logger.warn(`Marketing email ${id} attempt ${attempts} failed: ${String(error)}`);
      await update({
        attempts,
        lastError: String(error).slice(0, 500),
        status: attempts >= MAX_ATTEMPTS ? 'FAILED' : 'QUEUED',
        availableAt: new Date(Date.now() + attempts * HOUR_MS),
      });
      return false;
    }
    await update({ status: 'SENT', sentAt: new Date(), attempts: { increment: 1 } });
    return true;
  }

  private async compose(
    content: MarketingContent & { audience: string },
    to: { email: string; name: string | null },
    token: string,
  ): Promise<EmailMessage> {
    const settings = await this.settings.get();
    const fill = (text: string) => personalise(text, to.name);
    const unsubscribeUrl = `${this.env.ADMIN_PUBLIC_URL}/unsubscribe/${token}`;
    const paragraphs = fill(content.body)
      .split(/\r?\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const sender = [settings.legalName, settings.registeredAddress].filter(Boolean).join(', ');
    const message = platformEmail(
      {
        to: to.email,
        subject: fill(content.subject),
        preheader: (paragraphs[1] ?? paragraphs[0] ?? '').slice(0, 140),
        heading: fill(content.heading),
        intro: paragraphs,
        button: { label: content.buttonLabel, url: content.buttonUrl },
        footnote: `This is a marketing email from MakeeShop.${sender ? ` ${sender}.` : ''}`,
        marketing: {
          ...marketingBanners[marketingAudienceSchema.parse(content.audience)],
          links: [
            { label: 'Website', url: this.siteUrl },
            { label: 'Designs', url: `${this.siteUrl}/templates` },
            { label: 'Pricing', url: `${this.siteUrl}/pricing` },
            { label: 'Help', url: `${this.siteUrl}/guides` },
            { label: 'Contact us', url: `${this.siteUrl}/contact` },
          ],
          unsubscribeUrl,
        },
      },
      this.siteUrl,
    );
    return {
      ...message,
      bulk: true,
      headers: {
        // One-click unsubscribe in Gmail and Yahoo (RFC 8058).
        'List-Unsubscribe': `<${unsubscribeUrl}/one-click>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    };
  }

  /** From the link in an email: that address gets no more marketing. */
  async unsubscribe(deliveryId: string): Promise<void> {
    const delivery = await this.db.marketingDelivery.findUnique({
      where: { id: deliveryId },
      select: { email: true },
    });
    if (!delivery) throw new NotFoundException('This link is not valid.');
    await this.db.marketingOptOut.upsert({
      where: { email: delivery.email },
      create: { email: delivery.email },
      update: {},
    });
  }

  // ── Leads ───────────────────────────────────────────────────────────────────

  async leads(query: z.output<typeof leadQuerySchema>): Promise<MarketingLeadPage> {
    const { q, page, pageSize } = query;
    const where: Prisma.MarketingLeadWhereInput = q
      ? {
          OR: [
            { email: { contains: q.toLowerCase() } },
            { name: { contains: q, mode: 'insensitive' } },
            { source: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.db.marketingLead.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.marketingLead.count({ where }),
    ]);
    const emails = rows.map((r) => r.email);
    const [joined, optOuts] = await Promise.all([
      this.registered(emails),
      this.db.marketingOptOut.findMany({ where: { email: { in: emails } } }),
    ]);
    const out = new Set(optOuts.map((o) => o.email));
    return {
      items: rows.map((r) => ({
        id: r.id,
        email: r.email,
        name: r.name,
        phone: r.phone,
        source: r.source,
        state: out.has(r.email) ? 'unsubscribed' : joined.has(r.email) ? 'joined' : 'lead',
        createdAt: r.createdAt.toISOString(),
      })),
      page,
      pageSize,
      total,
    };
  }

  async importLeads(
    input: z.output<typeof importLeadsInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<ImportLeadsResult> {
    const byEmail = new Map(input.rows.map((r) => [r.email, r]));
    const users = await this.registered([...byEmail.keys()]);
    const rows = [...byEmail.values()].filter((r) => !users.has(r.email));
    const { count } = await this.db.marketingLead.createMany({
      data: rows.map((r) => ({
        email: r.email,
        name: r.name || null,
        phone: r.phone || null,
        source: input.source,
        createdById: actor.id,
      })),
      skipDuplicates: true,
    });
    await this.audit(actor, meta, 'marketing.leads_imported', null, {
      source: input.source,
      added: count,
      consentConfirmed: true,
    });
    return {
      added: count,
      duplicates: input.rows.length - users.size - count,
      existingUsers: users.size,
    };
  }

  async deleteLead(leadId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    const { count } = await this.db.marketingLead.deleteMany({ where: { id: leadId } });
    if (count === 0) throw new NotFoundException('Lead not found.');
    await this.audit(actor, meta, 'marketing.lead_deleted', leadId);
  }

  private async audit(
    actor: AuthUser,
    meta: RequestMeta,
    action: string,
    targetId: string | null,
    data?: Prisma.InputJsonValue,
  ): Promise<void> {
    await this.db.platformAuditLog.create({
      data: {
        actorUserId: actor.id,
        action,
        targetType: 'marketing',
        targetId,
        data,
        ipAddress: meta.ipAddress,
      },
    });
  }
}
