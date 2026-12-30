import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/auth.guard.js';
import { TenantDb } from '../database/database.module.js';
import { StoreUrls } from '../orders/store-urls.js';
import { AllowLockedStore, CurrentShop, StorefrontGuard } from '../storefront/storefront.guard.js';
import type { ShopContext } from '../storefront/store-resolver.js';

/** Where a short order link (`/o/<code>`) leads on the storefront. */
@ApiTags('Storefront')
@Public()
@UseGuards(StorefrontGuard)
@Controller('storefront')
export class ShortLinkController {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly urls: StoreUrls,
  ) {}

  @AllowLockedStore()
  @Get('short-links/:code')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async resolve(
    @CurrentShop() shop: ShopContext,
    @Param('code') code: string,
  ): Promise<{ path: string }> {
    if (!/^[A-Za-z0-9]{6,32}$/.test(code)) throw new NotFoundException('Link not found.');
    const link = await this.tenantDb.run(shop.id, (tx) =>
      tx.orderShortLink.findFirst({
        where: { code, storeId: shop.id },
        select: { orderId: true, draftOrderId: true, purpose: true },
      }),
    );
    if (!link) throw new NotFoundException('Link not found.');
    if (link.draftOrderId) {
      return { path: `/invoices/${this.urls.draftInvoiceToken(link.draftOrderId)}` };
    }
    if (!link.orderId) throw new NotFoundException('Link not found.');
    return {
      path:
        link.purpose === 'confirm'
          ? `/orders/confirm/${this.urls.codConfirmationToken(link.orderId)}`
          : `/orders/${this.urls.orderAccessToken(link.orderId)}`,
    };
  }
}
