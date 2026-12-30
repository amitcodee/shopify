import { Injectable } from '@nestjs/common';
import type { TenantTx } from '@repo/db';

/**
 * Queues a confirmed order for the store's shipping service, inside the order's transaction.
 * Does nothing for stores without an account or with automatic sending off; never throws for
 * that, so order changes cannot fail because of shipping.
 */
@Injectable()
export class ShippingNotifier {
  async orderConfirmed(tx: TenantTx, storeId: string, orderId: string): Promise<boolean> {
    const account = await tx.shippingAccount.findFirst({
      where: { storeId, autoPush: true, pickupLocation: { not: null } },
      select: { provider: true },
    });
    if (!account) return false;
    await tx.shippingPush.createMany({
      data: [{ storeId, orderId, provider: account.provider }],
      skipDuplicates: true,
    });
    return true;
  }
}
