import {
  Controller,
  Get,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type PlatformCustomerPage,
  platformCustomerQuerySchema,
  type PlatformOrder,
  type PlatformOrderDetail,
  type PlatformOrderPage,
  platformOrderQuerySchema,
  type PlatformProductPage,
  platformProductQuerySchema,
  type PlatformStoreRef,
} from '@repo/contracts';
import { type Prisma, type PrismaClient } from '@repo/db';
import type { z } from 'zod';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ZodPipe } from '../common/zod.js';
import { PLATFORM_DB } from '../database/database.module.js';
import { MediaUrls } from '../storage/storage.module.js';
import { PlatformAdminGuard } from './platform-admin.controller.js';
import { isTestProvider } from './platform-admin.service.js';

/** Orders that took money (refunded ones too): what "orders" and "spent" count for customers. */
const PAID_STATES = ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'] as const;

function iso(date: Date | null): string | null {
  return date ? date.toISOString() : null;
}

/**
 * Read-only, cross-store views of products, orders and customers for platform staff. Uses the
 * platform database role (row-level security does not apply), so every query here is reachable
 * only through `PlatformAdminGuard`, and nothing here writes store data.
 */
@Injectable()
export class PlatformCommerceService {
  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    private readonly media: MediaUrls,
  ) {}

  private async stores(
    ids: string[],
  ): Promise<Map<string, PlatformStoreRef & { currency: string }>> {
    const rows = await this.db.store.findMany({
      where: { id: { in: [...new Set(ids)] } },
      select: { id: true, name: true, subdomain: true, currency: true },
    });
    return new Map(rows.map((s) => [s.id, s]));
  }

  private static ref(store: (PlatformStoreRef & { currency: string }) | undefined, id: string) {
    return store
      ? { id: store.id, name: store.name, subdomain: store.subdomain }
      : { id, name: '(deleted store)', subdomain: '' };
  }

  async products(query: z.output<typeof platformProductQuerySchema>): Promise<PlatformProductPage> {
    const q = query.q;
    const where: Prisma.ProductWhereInput = {
      ...(query.storeId ? { storeId: query.storeId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.productType
        ? { productType: { equals: query.productType, mode: 'insensitive' } }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { vendor: { contains: q, mode: 'insensitive' } },
              { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };
    const [rows, total, types] = await Promise.all([
      this.db.product.findMany({
        where,
        select: {
          id: true,
          storeId: true,
          title: true,
          handle: true,
          status: true,
          productType: true,
          vendor: true,
          createdAt: true,
          images: { orderBy: { position: 'asc' }, take: 1, select: { storageKey: true } },
          variants: {
            orderBy: { position: 'asc' },
            select: { sku: true, price: true, trackInventory: true, inventoryQuantity: true },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.db.product.count({ where }),
      this.db.product.groupBy({
        by: ['productType'],
        where: {
          productType: { not: null },
          ...(query.storeId ? { storeId: query.storeId } : {}),
        },
        _count: { _all: true },
        orderBy: { _count: { productType: 'desc' } },
        take: 50,
      }),
    ]);
    const stores = await this.stores(rows.map((r) => r.storeId));
    return {
      items: rows.map((p) => {
        const store = stores.get(p.storeId);
        const prices = p.variants.map((v) => v.price);
        const tracked = p.variants.filter((v) => v.trackInventory);
        return {
          id: p.id,
          store: PlatformCommerceService.ref(store, p.storeId),
          title: p.title,
          handle: p.handle,
          status: p.status,
          productType: p.productType,
          vendor: p.vendor,
          imageUrl: p.images[0] ? this.media.url(p.images[0].storageKey) : null,
          sku: p.variants.find((v) => v.sku)?.sku ?? null,
          variantCount: p.variants.length,
          priceMin: prices.length ? Math.min(...prices) : 0,
          priceMax: prices.length ? Math.max(...prices) : 0,
          currency: store?.currency ?? 'USD',
          inventory: tracked.length ? tracked.reduce((n, v) => n + v.inventoryQuantity, 0) : null,
          createdAt: p.createdAt.toISOString(),
        };
      }),
      page: query.page,
      pageSize: query.pageSize,
      total,
      productTypes: types.map((t) => t.productType).filter((t): t is string => Boolean(t?.trim())),
    };
  }

  async orders(query: z.output<typeof platformOrderQuerySchema>): Promise<PlatformOrderPage> {
    const q = query.q?.replace(/^#/, '');
    const where: Prisma.OrderWhereInput = {
      ...(query.storeId ? { storeId: query.storeId } : {}),
      // Checkouts that never got paid are noise for monitoring; show them only when asked.
      status: query.status ?? { not: 'PENDING_PAYMENT' },
      ...(query.financialStatus ? { financialStatus: query.financialStatus } : {}),
      ...(query.fulfillmentStatus ? { fulfillmentStatus: query.fulfillmentStatus } : {}),
      ...(query.customerId ? { customerId: query.customerId } : {}),
      ...(q
        ? /^\d{1,9}$/.test(q)
          ? { number: Number(q) }
          : { email: { contains: q, mode: 'insensitive' } }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.db.order.findMany({
        where,
        select: ORDER_SUMMARY,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.db.order.count({ where }),
    ]);
    const stores = await this.stores(rows.map((r) => r.storeId));
    return {
      items: rows.map((o) =>
        toOrder(o, PlatformCommerceService.ref(stores.get(o.storeId), o.storeId)),
      ),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async order(orderId: string): Promise<PlatformOrderDetail> {
    const o = await this.db.order.findUnique({
      where: { id: orderId },
      select: {
        ...ORDER_SUMMARY,
        subtotal: true,
        discountTotal: true,
        shippingTotal: true,
        taxTotal: true,
        taxesIncluded: true,
        discountCode: true,
        shippingMethod: true,
        shippingAddress: true,
        paidAt: true,
        cancelledAt: true,
        cancelReason: true,
        customerId: true,
        lines: {
          orderBy: { id: 'asc' },
          select: {
            id: true,
            title: true,
            variantTitle: true,
            sku: true,
            quantity: true,
            unitPrice: true,
            discountTotal: true,
          },
        },
        payments: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            provider: true,
            status: true,
            amount: true,
            providerRef: true,
            providerPaymentId: true,
            createdAt: true,
          },
        },
        refunds: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, amount: true, status: true, reason: true, createdAt: true },
        },
        fulfillments: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            trackingCompany: true,
            trackingNumber: true,
            trackingUrl: true,
            createdAt: true,
          },
        },
        events: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, type: true, message: true, createdAt: true },
        },
      },
    });
    if (!o) throw new NotFoundException('Order not found.');
    const store = (await this.stores([o.storeId])).get(o.storeId);
    const address = o.shippingAddress;
    return {
      ...toOrder(o, PlatformCommerceService.ref(store, o.storeId)),
      subtotal: o.subtotal,
      discountTotal: o.discountTotal,
      shippingTotal: o.shippingTotal,
      taxTotal: o.taxTotal,
      taxesIncluded: o.taxesIncluded,
      discountCode: o.discountCode,
      shippingMethod: o.shippingMethod,
      shippingAddress:
        address && typeof address === 'object' && !Array.isArray(address) ? address : null,
      paidAt: iso(o.paidAt),
      cancelledAt: iso(o.cancelledAt),
      cancelReason: o.cancelReason,
      customerId: o.customerId,
      lines: o.lines,
      payments: o.payments.map((p) => ({
        id: p.id,
        provider: p.provider,
        status: p.status,
        amount: p.amount,
        providerRef: p.providerPaymentId ?? p.providerRef,
        createdAt: p.createdAt.toISOString(),
      })),
      refunds: o.refunds.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      fulfillments: o.fulfillments.map((f) => ({ ...f, createdAt: f.createdAt.toISOString() })),
      events: o.events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
    };
  }

  async customers(
    query: z.output<typeof platformCustomerQuerySchema>,
  ): Promise<PlatformCustomerPage> {
    const q = query.q;
    const where: Prisma.CustomerWhereInput = {
      ...(query.storeId ? { storeId: query.storeId } : {}),
      ...(query.state === 'disabled'
        ? { disabledAt: { not: null } }
        : query.state === 'account'
          ? { disabledAt: null, passwordHash: { not: null } }
          : query.state === 'guest'
            ? { disabledAt: null, passwordHash: null }
            : {}),
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' } },
              { name: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };
    const [rows, total] = await Promise.all([
      this.db.customer.findMany({
        where,
        select: {
          id: true,
          storeId: true,
          email: true,
          name: true,
          phone: true,
          passwordHash: true,
          disabledAt: true,
          acceptsMarketing: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.db.customer.count({ where }),
    ]);
    const ids = rows.map((r) => r.id);
    const [stores, sums, refunds] = await Promise.all([
      this.stores(rows.map((r) => r.storeId)),
      ids.length
        ? this.db.order.groupBy({
            by: ['customerId'],
            where: { customerId: { in: ids }, financialStatus: { in: [...PAID_STATES] } },
            _count: { _all: true },
            _sum: { total: true },
            _max: { createdAt: true },
          })
        : Promise.resolve([]),
      ids.length
        ? this.db.refund.findMany({
            where: { status: 'SUCCEEDED', order: { customerId: { in: ids } } },
            select: { amount: true, order: { select: { customerId: true } } },
          })
        : Promise.resolve([]),
    ]);
    const refundedBy = new Map<string, number>();
    for (const r of refunds) {
      const id = r.order.customerId;
      if (id) refundedBy.set(id, (refundedBy.get(id) ?? 0) + r.amount);
    }
    const byCustomer = new Map(sums.map((s) => [s.customerId, s]));
    return {
      items: rows.map((c) => {
        const store = stores.get(c.storeId);
        const sum = byCustomer.get(c.id);
        return {
          id: c.id,
          store: PlatformCommerceService.ref(store, c.storeId),
          email: c.email,
          name: c.name,
          phone: c.phone,
          state: c.disabledAt ? 'disabled' : c.passwordHash ? 'account' : 'guest',
          acceptsMarketing: c.acceptsMarketing,
          orders: sum?._count._all ?? 0,
          totalSpent: (sum?._sum.total ?? 0) - (refundedBy.get(c.id) ?? 0),
          currency: store?.currency ?? 'USD',
          lastOrderAt: iso(sum?._max.createdAt ?? null),
          createdAt: c.createdAt.toISOString(),
        };
      }),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }
}

const ORDER_SUMMARY = {
  id: true,
  storeId: true,
  number: true,
  email: true,
  status: true,
  financialStatus: true,
  fulfillmentStatus: true,
  total: true,
  currency: true,
  paymentProvider: true,
  createdAt: true,
  customer: { select: { name: true } },
  lines: { select: { quantity: true } },
} satisfies Prisma.OrderSelect;

type OrderSummaryRow = Prisma.OrderGetPayload<{ select: typeof ORDER_SUMMARY }>;

function toOrder(o: OrderSummaryRow, store: PlatformStoreRef): PlatformOrder {
  return {
    id: o.id,
    store,
    number: o.number,
    email: o.email,
    customerName: o.customer?.name ?? null,
    status: o.status,
    financialStatus: o.financialStatus,
    fulfillmentStatus: o.fulfillmentStatus,
    total: o.total,
    currency: o.currency,
    itemCount: o.lines.reduce((n, l) => n + l.quantity, 0),
    paymentProvider: o.paymentProvider,
    test: isTestProvider(o.paymentProvider),
    createdAt: o.createdAt.toISOString(),
  };
}

@ApiTags('Platform')
@ApiBearerAuth()
@UseGuards(PlatformAdminGuard)
@Controller('platform')
export class PlatformCommerceController {
  constructor(private readonly commerce: PlatformCommerceService) {}

  @Get('products')
  products(
    @Query(new ZodPipe(platformProductQuerySchema))
    query: z.output<typeof platformProductQuerySchema>,
  ) {
    return this.commerce.products(query);
  }

  @Get('orders')
  orders(
    @Query(new ZodPipe(platformOrderQuerySchema)) query: z.output<typeof platformOrderQuerySchema>,
  ) {
    return this.commerce.orders(query);
  }

  @Get('orders/:orderId')
  order(@Param('orderId', UuidParam) orderId: string) {
    return this.commerce.order(orderId);
  }

  @Get('customers')
  customers(
    @Query(new ZodPipe(platformCustomerQuerySchema))
    query: z.output<typeof platformCustomerQuerySchema>,
  ) {
    return this.commerce.customers(query);
  }
}
