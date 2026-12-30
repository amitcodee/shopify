import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PrismaClient } from '@repo/db';
import { PLATFORM_DB } from '../database/database.module.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Data-retention housekeeping (runs daily): removes expired credentials and stale plumbing rows. */
@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name);

  /** Failed outbox messages seen at the last check (null before the first one). */
  private lastFailedCount: number | null = null;

  constructor(@Inject(PLATFORM_DB) private readonly db: PrismaClient) {}

  /**
   * Alert when outbox messages (emails, events) give up after all retries: throws when the
   * count of the last 7 days rose since the previous check, so the job runner logs it as an
   * error and reports it to Sentry (audit OBS-03). Returns the current count.
   */
  async checkFailedOutbox(now = new Date()): Promise<number> {
    const failed = await this.db.outboxMessage.count({
      where: { status: 'FAILED', createdAt: { gte: new Date(now.getTime() - 7 * DAY_MS) } },
    });
    const previous = this.lastFailedCount ?? 0;
    this.lastFailedCount = failed;
    if (failed > previous) {
      throw new Error(
        `${failed - previous} outbox message(s) failed after all retries (${failed} in 7 days); see OutboxMessage.lastError`,
      );
    }
    return failed;
  }

  async cleanup(now = new Date()): Promise<Record<string, number>> {
    const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS);
    const [
      sessions,
      customerSessions,
      carts,
      tokens,
      invitations,
      outbox,
      webhooks,
      domains,
      rateLimits,
      deliveries,
      whatsappMessages,
      courierEvents,
    ] = await Promise.all([
      this.db.session.deleteMany({ where: { expiresAt: { lt: now } } }),
      this.db.customerSession.deleteMany({ where: { expiresAt: { lt: now } } }),
      this.db.cart.deleteMany({ where: { expiresAt: { lt: now } } }),
      this.db.customerToken.deleteMany({
        where: { OR: [{ expiresAt: { lt: daysAgo(7) } }, { usedAt: { lt: daysAgo(7) } }] },
      }),
      this.db.storeInvitation.deleteMany({
        where: { OR: [{ expiresAt: { lt: daysAgo(30) } }, { acceptedAt: { lt: daysAgo(30) } }] },
      }),
      this.db.outboxMessage.deleteMany({
        where: { status: 'SENT', sentAt: { lt: daysAgo(30) } },
      }),
      this.db.webhookEvent.deleteMany({ where: { processedAt: { lt: daysAgo(90) } } }),
      // Stale unverified domain claims.
      this.db.domain.deleteMany({ where: { verifiedAt: null, createdAt: { lt: daysAgo(7) } } }),
      // Finished windows that are not blocking anyone.
      this.db.rateLimitBucket.deleteMany({
        where: {
          windowEndsAt: { lt: now },
          OR: [{ blockedUntil: null }, { blockedUntil: { lt: now } }],
        },
      }),
      // Outbound webhook history (payloads hold order data) is kept for 30 days.
      this.db.webhookDelivery.deleteMany({
        where: { status: { not: 'PENDING' }, createdAt: { lt: daysAgo(30) } },
      }),
      // WhatsApp history (message text holds order data) is kept for 30 days too.
      this.db.whatsappMessage.deleteMany({
        where: { status: { not: 'PENDING' }, createdAt: { lt: daysAgo(30) } },
      }),
      this.db.courierEvent.deleteMany({ where: { createdAt: { lt: daysAgo(30) } } }),
    ]);
    const result = {
      sessions: sessions.count,
      customerSessions: customerSessions.count,
      carts: carts.count,
      customerTokens: tokens.count,
      invitations: invitations.count,
      outbox: outbox.count,
      webhookEvents: webhooks.count,
      unverifiedDomains: domains.count,
      rateLimitBuckets: rateLimits.count,
      webhookDeliveries: deliveries.count,
      whatsappMessages: whatsappMessages.count,
      courierEvents: courierEvents.count,
    };
    this.logger.log(`Cleanup: ${JSON.stringify(result)}`);
    return result;
  }
}
