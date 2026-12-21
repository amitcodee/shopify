import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '@repo/db';
import { ENV, type Env } from '../config/env.js';
import { PLATFORM_DB } from '../database/database.module.js';
import { platformEmail, type PlatformEmail } from '../email/platform-email.js';
import { OutboxService } from '../outbox/outbox.service.js';
import { PlatformInvoices } from './platform-invoices.js';

/** What happened to a store's MakeeShop subscription, for the email to its owner. */
export type BillingNotice =
  | { kind: 'subscribed'; planName: string; amount: number; currency: string; firstChargeAt: Date }
  | {
      kind: 'payment_received';
      /** The recorded invoice: its PDF is attached. */
      invoiceId: string;
      planName: string;
      amount: number;
      currency: string;
      periodStart: Date;
      periodEnd: Date;
      reference: string | null;
    }
  | { kind: 'payment_failed'; planName: string; onlineUntil: Date }
  | { kind: 'cancelled'; planName: string; onlineUntil: Date | null };

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount / 100);

const day = (date: Date) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(date);

/**
 * Emails a store's owner about its MakeeShop subscription: set up, each payment (the receipt),
 * a failed charge and a cancellation. Sent through the outbox, so a mail outage never breaks
 * billing; a failure to queue is logged, not thrown.
 */
@Injectable()
export class BillingEmails {
  private readonly logger = new Logger(BillingEmails.name);

  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    @Inject(ENV) private readonly env: Env,
    private readonly outbox: OutboxService,
    private readonly invoices: PlatformInvoices,
  ) {}

  async send(storeId: string, notice: BillingNotice): Promise<void> {
    try {
      const store = await this.db.store.findUnique({
        where: { id: storeId },
        select: {
          name: true,
          members: {
            where: { role: 'OWNER' },
            select: { user: { select: { email: true, name: true } } },
          },
        },
      });
      const owner = store?.members[0]?.user;
      if (!store || !owner) return;
      const email = this.compose(notice, {
        to: owner.email,
        name: owner.name,
        store: store.name,
        billingUrl: `${this.env.ADMIN_PUBLIC_URL}/s/${storeId}/settings/billing`,
      });
      const siteUrl = this.env.STOREFRONT_PUBLIC_URL.replace('{subdomain}.', '');
      const message = platformEmail(email, siteUrl);
      if (notice.kind === 'payment_received') {
        // The invoice travels with the receipt; it is also on the billing page.
        const file = await this.invoices.pdf(storeId, notice.invoiceId);
        message.attachments = [
          { filename: file.filename, contentType: 'application/pdf', base64: file.base64 },
        ];
      }
      // Platform mail is not a store's data: queued without a tenant, like account emails.
      await this.outbox.enqueueEmail(this.db, null, message);
    } catch (error) {
      this.logger.error(`Could not queue the ${notice.kind} email for store ${storeId}`, error);
    }
  }

  private compose(
    notice: BillingNotice,
    to: { to: string; name: string; store: string; billingUrl: string },
  ): PlatformEmail {
    const hi = `Hi ${to.name},`;
    const button = { label: 'Open billing', url: to.billingUrl };
    const footnote = `You get this email because you own the store "${to.store}" on MakeeShop.`;
    switch (notice.kind) {
      case 'subscribed':
        return {
          to: to.to,
          subject: `Your ${notice.planName} plan is set up`,
          preheader: `First charge of ${money(notice.amount, notice.currency)} on ${day(notice.firstChargeAt)}.`,
          heading: 'Subscription confirmed',
          intro: [
            hi,
            `"${to.store}" is subscribed to the ${notice.planName} plan. Your first charge of ${money(notice.amount, notice.currency)}${notice.currency === 'INR' ? ' (including GST)' : ''} is made on ${day(notice.firstChargeAt)}; nothing is charged before that.`,
          ],
          button,
          outro: ['You can change or cancel your plan any time from the billing page.'],
          footnote,
        };
      case 'payment_received':
        return {
          to: to.to,
          subject: `Payment received: ${money(notice.amount, notice.currency)} for ${notice.planName}`,
          preheader: `Your MakeeShop receipt for ${to.store}.`,
          heading: 'Thanks for your payment',
          intro: [
            hi,
            `We received your payment for "${to.store}". Here is your receipt:`,
            `Plan: ${notice.planName}`,
            `Amount: ${money(notice.amount, notice.currency)} (including GST)`,
            `Period: ${day(notice.periodStart)} – ${day(notice.periodEnd)}`,
            ...(notice.reference ? [`Reference: ${notice.reference}`] : []),
          ],
          buttonLead: 'Every invoice is on your billing page:',
          button: { label: 'View invoices', url: to.billingUrl },
          footnote,
        };
      case 'payment_failed':
        return {
          to: to.to,
          subject: `Payment failed for your ${notice.planName} plan`,
          preheader: 'Update your payment method to keep your store online.',
          heading: 'We could not take your payment',
          intro: [
            hi,
            `The payment for the ${notice.planName} plan of "${to.store}" did not go through. We will try again automatically.`,
            `Your store stays online until ${day(notice.onlineUntil)}. To avoid a pause, check your card or UPI AutoPay, or subscribe again from the billing page.`,
          ],
          button: { label: 'Fix payment', url: to.billingUrl },
          footnote,
        };
      case 'cancelled':
        return {
          to: to.to,
          subject: `Your ${notice.planName} subscription is cancelled`,
          preheader: 'No further charges will be made.',
          heading: 'Subscription cancelled',
          intro: [
            hi,
            `The ${notice.planName} subscription of "${to.store}" is cancelled and no further charges will be made.`,
            notice.onlineUntil
              ? `Your store stays online until ${day(notice.onlineUntil)}. Subscribe again any time to keep it running after that.`
              : 'Subscribe again any time from the billing page.',
          ],
          button,
          footnote,
        };
    }
  }
}
