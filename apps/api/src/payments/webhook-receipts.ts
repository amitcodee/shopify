import { ServiceUnavailableException } from '@nestjs/common';
import type { PrismaClient } from '@repo/db';

/** How long a receipt may stay unprocessed before a redelivery may take it over. */
export const RECEIPT_LEASE_MS = 2 * 60_000;

/** Another delivery of the same event is being applied right now; the provider should retry. */
export class WebhookInFlightError extends ServiceUnavailableException {
  constructor() {
    super('This event is being processed. Retry later.');
  }
}

/**
 * Records that an event arrived and decides whether this delivery should apply it. A receipt only
 * means "done" once processedAt is set: one left behind by a crashed or killed process is taken
 * over after the lease instead of silently swallowing every retry.
 *
 * Returns 'claimed' (apply it, then set processedAt; on failure delete the receipt) or
 * 'duplicate' (already applied). Throws WebhookInFlightError while another delivery holds it.
 */
export async function claimWebhookReceipt(
  db: PrismaClient,
  key: { provider: string; eventId: string },
  type: string,
): Promise<'claimed' | 'duplicate'> {
  const inserted = await db.webhookEvent.createMany({
    data: [{ ...key, type }],
    skipDuplicates: true,
  });
  if (inserted.count === 1) return 'claimed';
  const unprocessed = { ...key, processedAt: null };
  const reclaimed = await db.webhookEvent.updateMany({
    where: { ...unprocessed, receivedAt: { lt: new Date(Date.now() - RECEIPT_LEASE_MS) } },
    data: { receivedAt: new Date() },
  });
  if (reclaimed.count === 1) return 'claimed';
  if ((await db.webhookEvent.count({ where: unprocessed })) > 0) throw new WebhookInFlightError();
  return 'duplicate';
}
