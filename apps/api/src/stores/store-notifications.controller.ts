import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type AdminNotification,
  formatMoney,
  NOTIFICATION_WINDOW_MS,
  type Notifications,
  storeNotificationsQuerySchema,
} from '@repo/contracts';
import type { z } from 'zod';
import type { StoreContext } from '../common/request.js';
import { CurrentStore } from '../common/request.js';
import { ZodPipe } from '../common/zod.js';
import { TenantDb } from '../database/database.module.js';
import { StoreAccessGuard } from '../tenancy/store-access.guard.js';

const RECENT = 10;

/** New orders and customers since the merchant last opened those lists (sidebar badges, bell). */
@ApiTags('Stores')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/notifications')
export class StoreNotificationsController {
  constructor(private readonly tenantDb: TenantDb) {}

  @Get()
  get(
    @CurrentStore() store: StoreContext,
    @Query(new ZodPipe(storeNotificationsQuerySchema))
    query: z.output<typeof storeNotificationsQuerySchema>,
  ): Promise<Notifications> {
    const window = new Date(Date.now() - NOTIFICATION_WINDOW_MS);
    const since = (iso?: string) => {
      const at = iso ? new Date(iso) : window;
      return at > window ? at : window;
    };
    const canOrders = store.permissions.includes('orders:read');
    const canCustomers = store.permissions.includes('customers:read');
    return this.tenantDb.run(store.id, async (tx) => {
      // placedAt: an order counts when it is paid or COD-confirmed, even if created earlier.
      const placed = { storeId: store.id };
      const [newOrders, newCustomers, orders, customers] = await Promise.all([
        canOrders
          ? tx.order.count({ where: { ...placed, placedAt: { gt: since(query.orders) } } })
          : null,
        canCustomers
          ? tx.customer.count({
              where: { storeId: store.id, createdAt: { gt: since(query.customers) } },
            })
          : null,
        canOrders
          ? tx.order.findMany({
              where: { ...placed, placedAt: { gt: window } },
              orderBy: { placedAt: 'desc' },
              take: RECENT,
              select: {
                id: true,
                number: true,
                total: true,
                currency: true,
                email: true,
                createdAt: true,
                placedAt: true,
              },
            })
          : [],
        canCustomers
          ? tx.customer.findMany({
              where: { storeId: store.id, createdAt: { gt: window } },
              orderBy: { createdAt: 'desc' },
              take: RECENT,
              select: { id: true, name: true, email: true, createdAt: true },
            })
          : [],
      ]);
      const recent: AdminNotification[] = [
        ...orders.map((o) => ({
          kind: 'order' as const,
          id: o.id,
          title: `New order #${o.number}`,
          detail: `${formatMoney(o.total, o.currency, 'en-IN')} · ${o.email}`,
          at: (o.placedAt ?? o.createdAt).toISOString(),
        })),
        ...customers.map((c) => ({
          kind: 'customer' as const,
          id: c.id,
          title: `New customer: ${c.name || c.email}`,
          detail: c.email,
          at: c.createdAt.toISOString(),
        })),
      ]
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, RECENT);
      const counts: Record<string, number> = {};
      if (newOrders !== null) counts.orders = newOrders;
      if (newCustomers !== null) counts.customers = newCustomers;
      return { counts, recent };
    });
  }
}
