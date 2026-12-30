import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '@repo/db';
import { PLATFORM_DB } from '../database/database.module.js';
import { PaymentWebhooksService } from './payment-webhooks.service.js';
import { parseOwnProviderName } from './store-gateways/adapters.js';
import { StoreGatewaysService } from './store-gateways/store-gateways.service.js';

/** A payment this young is still on the gateway's page (and its webhook may be on its way). */
const ASK_AFTER_MS = 45_000;
/** After a day an unpaid order has expired; nothing left to ask. */
const GIVE_UP_AFTER_MS = 24 * 60 * 60_000;
const BATCH = 25;
/** A shopper reloading the order page does not make us ask the gateway more often than this. */
const ASK_AGAIN_AFTER_MS = 4_000;

const PAYMENT_FIELDS = {
  id: true,
  storeId: true,
  provider: true,
  providerRef: true,
  amount: true,
  currency: true,
} as const;

interface PendingPayment {
  id: string;
  storeId: string;
  provider: string;
  providerRef: string;
  amount: number;
  currency: string;
}

/**
 * Asks merchants' own gateways about payments that are still pending here. A merchant who has
 * not added our webhook at the gateway (or whose webhook failed) would otherwise never see a
 * paid order: the money is taken but the order stays "awaiting payment". The gateway's answer
 * goes through the same path as its webhook, so an order is never marked paid twice.
 */
@Injectable()
export class PaymentSyncService {
  private readonly logger = new Logger(PaymentSyncService.name);

  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    private readonly gateways: StoreGatewaysService,
    private readonly webhooks: PaymentWebhooksService,
  ) {}

  /** Checks one batch, the ones not asked about longest first; returns how many changed. */
  async syncDue(now = new Date()): Promise<number> {
    const payments = await this.db.payment.findMany({
      where: {
        status: 'PENDING',
        provider: { startsWith: 'own_' },
        createdAt: {
          lt: new Date(now.getTime() - ASK_AFTER_MS),
          gt: new Date(now.getTime() - GIVE_UP_AFTER_MS),
        },
        order: { status: 'PENDING_PAYMENT' },
      },
      orderBy: { updatedAt: 'asc' },
      take: BATCH,
      select: PAYMENT_FIELDS,
    });
    let changed = 0;
    for (const payment of payments) {
      if (await this.check(payment, now)) changed++;
    }
    return changed;
  }

  /**
   * Asks right away about one order, for the shopper who has just come back from the gateway's
   * page and is looking at the order: they should see "paid" at once, not a minute later. Asked
   * at most once every few seconds per payment, however often the page is opened.
   */
  async syncOrder(storeId: string, orderNumber: number, now = new Date()): Promise<boolean> {
    const payments = await this.db.payment.findMany({
      where: {
        storeId,
        status: 'PENDING',
        provider: { startsWith: 'own_' },
        updatedAt: { lt: new Date(now.getTime() - ASK_AGAIN_AFTER_MS) },
        order: { storeId, number: orderNumber, status: 'PENDING_PAYMENT' },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: PAYMENT_FIELDS,
    });
    let changed = false;
    for (const payment of payments) {
      if (await this.check(payment, now)) changed = true;
    }
    return changed;
  }

  /** Asks the gateway about one payment; true when it turned out paid and was applied. */
  private async check(payment: PendingPayment, now: Date): Promise<boolean> {
    // Touch it so the next run starts with the ones not asked about longest.
    await this.db.payment.update({ where: { id: payment.id }, data: { updatedAt: now } });
    const gateway = parseOwnProviderName(payment.provider);
    if (!gateway) return false;
    try {
      const adapter = await this.gateways.adapterFor(payment.storeId, gateway);
      if (!adapter?.paymentStatus) return false;
      const outcome = await adapter.paymentStatus({
        providerRef: payment.providerRef,
        amount: payment.amount,
        currency: payment.currency,
      });
      // Only a clear "paid" is acted on: an unpaid order simply runs out of time as before.
      if (outcome?.kind !== 'payment_succeeded') return false;
      if (outcome.amount !== payment.amount || outcome.currency !== payment.currency) {
        this.logger.warn(
          `Payment ${payment.id}: the gateway reports ${outcome.amount} ${outcome.currency}, expected ${payment.amount} ${payment.currency}; left pending.`,
        );
        return false;
      }
      await this.webhooks.applyStoreGateway(payment.storeId, gateway, outcome);
      return true;
    } catch (error) {
      this.logger.warn(`Payment ${payment.id}: status check failed: ${String(error)}`);
      return false;
    }
  }
}
