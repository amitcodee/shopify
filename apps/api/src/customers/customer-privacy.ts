import {
  ConflictException,
  Controller,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { refreshProductRating } from '../catalog/product-reviews.js';
import { TenantDb } from '../database/database.module.js';
import { imageKeys, OBJECT_STORAGE, type ObjectStorage } from '../storage/storage.js';
import {
  AllowBillingLocked,
  AllowClosedStore,
  RequirePermission,
  StoreAccessGuard,
} from '../tenancy/store-access.guard.js';

const REDACTED = '[redacted]';

/**
 * Data-subject requests (GDPR/CCPA style): export everything a store holds about a customer,
 * or redact their personal data. Orders are kept for accounting with PII replaced.
 */
@Injectable()
export class CustomerPrivacyService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  async export(store: StoreContext, customerId: string, actor: AuthUser, meta: RequestMeta) {
    // Full orders (lines, payments, refunds) only for staff who may read orders; customers:write
    // alone gets the profile and reviews, so the export is no way around order permissions.
    const withOrders = store.permissions.includes('orders:read');
    return this.tenantDb.run(store.id, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { id: customerId, storeId: store.id },
        include: {
          orders: withOrders
            ? {
                // Credentials and internal keys are not personal data: the order-status link
                // token hash and the checkout/refund idempotency keys stay out (audit API-07).
                omit: { accessTokenHash: true, checkoutKey: true },
                include: {
                  lines: true,
                  fulfillments: true,
                  refunds: { omit: { idempotencyKey: true } },
                },
              }
            : { select: { id: true }, take: 0 },
          addresses: { omit: { storeId: true, customerId: true } },
          wishlist: {
            select: { createdAt: true, product: { select: { id: true, title: true } } },
          },
          reviews: {
            select: {
              productId: true,
              rating: true,
              title: true,
              body: true,
              authorName: true,
              status: true,
              createdAt: true,
              photos: { select: { storageKey: true } },
            },
          },
        },
      });
      if (!customer) throw new NotFoundException('Customer not found.');
      await this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'customer.exported',
        entityType: 'customer',
        entityId: customerId,
        meta,
      });
      const { passwordHash: _passwordHash, ...profile } = customer;
      const { orders, ...rest } = profile;
      return {
        exportedAt: new Date().toISOString(),
        customer: {
          ...rest,
          ...(withOrders ? { orders } : { ordersOmitted: 'Needs orders:read access.' }),
          hasPassword: customer.passwordHash !== null,
        },
      };
    });
  }

  async redact(
    store: StoreContext,
    customerId: string,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<void> {
    const photos: { storageKey: string; renditionWidths: number[] }[] = [];
    await this.tenantDb.run(store.id, async (tx) => {
      const customer = await tx.customer.findFirst({
        where: { id: customerId, storeId: store.id },
      });
      if (!customer) throw new NotFoundException('Customer not found.');
      const open = await tx.order.count({
        where: { storeId: store.id, customerId, status: 'OPEN', fulfillmentStatus: 'UNFULFILLED' },
      });
      if (open > 0)
        throw new ConflictException('Fulfil or cancel open orders before redacting this customer.');

      const anonymousEmail = `redacted+${customer.id}@invalid`;
      const orders = await tx.order.findMany({
        where: { storeId: store.id, customerId },
        select: { id: true, shippingAddress: true },
      });
      for (const order of orders) {
        const address = order.shippingAddress as Record<string, unknown>;
        await tx.order.update({
          where: { id: order.id },
          data: {
            email: anonymousEmail,
            note: null,
            shippingAddress: {
              name: REDACTED,
              line1: REDACTED,
              city: REDACTED,
              postalCode: REDACTED,
              country: typeof address.country === 'string' ? address.country : 'XX',
            },
          },
        });
      }
      // Never send an abandoned-checkout email for a redacted customer.
      await tx.order.updateMany({
        where: { storeId: store.id, customerId, recoveryStatus: null },
        data: { recoveryStatus: 'SKIPPED' },
      });
      // Reviews carry the customer's words and name: they go, with their photos and marks.
      const reviews = await tx.productReview.findMany({
        where: { storeId: store.id, customerId },
        select: {
          productId: true,
          photos: { select: { storageKey: true, renditionWidths: true } },
        },
      });
      photos.push(...reviews.flatMap((r) => r.photos));
      await tx.productReview.deleteMany({ where: { storeId: store.id, customerId } });
      for (const productId of new Set(reviews.map((r) => r.productId))) {
        await refreshProductRating(tx, store.id, productId);
      }
      const votes = await tx.productReviewVote.findMany({
        where: { storeId: store.id, customerId },
        select: { reviewId: true },
      });
      await tx.productReviewVote.deleteMany({ where: { storeId: store.id, customerId } });
      for (const { reviewId } of votes) {
        await tx.productReview.update({
          where: { id: reviewId },
          data: { helpfulCount: { decrement: 1 } },
        });
      }
      await tx.customerSession.deleteMany({ where: { customerId, storeId: store.id } });
      await tx.customerToken.deleteMany({ where: { customerId, storeId: store.id } });
      await tx.customerAddress.deleteMany({ where: { customerId, storeId: store.id } });
      await tx.wishlistItem.deleteMany({ where: { customerId, storeId: store.id } });
      await tx.customer.update({
        where: { id: customerId },
        data: {
          email: anonymousEmail,
          name: null,
          phone: null,
          note: null,
          tags: [],
          passwordHash: null,
          acceptsMarketing: false,
          disabledAt: new Date(),
        },
      });
      await this.audit.record(tx, {
        storeId: store.id,
        actorUserId: actor.id,
        action: 'customer.redacted',
        entityType: 'customer',
        entityId: customerId,
        data: { orders: orders.length, reviews: reviews.length },
        meta,
      });
    });
    for (const key of photos.flatMap(imageKeys)) {
      await this.storage.delete(key).catch(() => undefined);
    }
  }
}

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/customers/:customerId')
export class CustomerPrivacyController {
  constructor(private readonly privacy: CustomerPrivacyService) {}

  @Get('export')
  // Merchants can take their data out even when billing lapsed or the store is closed.
  @AllowBillingLocked()
  @AllowClosedStore()
  @RequirePermission('customers:write')
  export(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('customerId', UuidParam) customerId: string,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.privacy.export(store, customerId, user, meta);
  }

  @Post('redact')
  @HttpCode(204)
  @RequirePermission('customers:write')
  redact(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('customerId', UuidParam) customerId: string,
    @ReqMeta() meta: RequestMeta,
  ): Promise<void> {
    return this.privacy.redact(store, customerId, user, meta);
  }
}
