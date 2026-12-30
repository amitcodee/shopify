import { randomBytes, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type CourierEvent,
  type CourierEventResult,
  type CourierLink,
  type CourierOverview,
  type CourierProvider,
  courierProviderSchema,
  type CourierSecret,
  type CourierSettingsInput,
  type CourierStatus,
  type DeliveryStatus,
} from '@repo/contracts';
import type { CourierLink as CourierLinkRow, PrismaClient, TenantTx } from '@repo/db';
import { AuditService } from '../audit/audit.service.js';
import { hashToken } from '../auth/session.service.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { ENV, type Env } from '../config/env.js';
import { PLATFORM_DB, TenantDb } from '../database/database.module.js';
import { OrdersService } from '../orders/orders.service.js';
import {
  CourierPayloadError,
  type CourierUpdate,
  parseCourierUpdate,
} from './courier-providers.js';

/** A parcel only moves forward; a late or repeated update never takes it back. */
const RANK: Record<DeliveryStatus, number> = {
  IN_TRANSIT: 0,
  OUT_FOR_DELIVERY: 1,
  DELIVERED: 2,
  RETURNED: 2,
};

const EVENTS_SHOWN = 30;

function newToken(): string {
  return `mk_${randomBytes(24).toString('base64url')}`;
}

@Injectable()
export class CourierUpdatesService {
  private readonly logger = new Logger(CourierUpdatesService.name);

  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly orders: OrdersService,
    @Inject(PLATFORM_DB) private readonly platformDb: PrismaClient,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private webhookUrl(linkId: string): string {
    const base = (this.env.PUBLIC_API_URL ?? `http://localhost:${this.env.API_PORT}`).replace(
      /\/+$/,
      '',
    );
    return `${base}/api/v1/webhooks/courier/${linkId}`;
  }

  private toLink(row: CourierLinkRow): CourierLink {
    return {
      id: row.id,
      provider: courierProviderSchema.parse(row.provider),
      webhookUrl: this.webhookUrl(row.id),
      tokenHint: row.tokenHint,
      enabled: row.enabled,
      notifyCustomer: row.notifyCustomer,
      autoFulfill: row.autoFulfill,
      lastEventAt: row.lastEventAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  overview(storeId: string): Promise<CourierOverview> {
    return this.tenantDb.run(storeId, async (tx) => {
      const [links, events] = await Promise.all([
        tx.courierLink.findMany({ where: { storeId }, orderBy: { createdAt: 'asc' } }),
        tx.courierEvent.findMany({
          where: { storeId },
          orderBy: { createdAt: 'desc' },
          take: EVENTS_SHOWN,
        }),
      ]);
      return {
        links: links.map((l) => this.toLink(l)),
        events: events.map((e): CourierEvent => ({
          id: e.id,
          provider: courierProviderSchema.parse(e.provider),
          orderId: e.orderId,
          orderNumber: e.orderNumber,
          trackingNumber: e.trackingNumber,
          courier: e.courier,
          rawStatus: e.rawStatus,
          status: e.status as CourierStatus | null,
          result: e.result as CourierEventResult,
          createdAt: e.createdAt.toISOString(),
        })),
      };
    });
  }

  /** Makes the store's webhook for a provider. The token is readable only in this answer. */
  async connect(
    storeId: string,
    provider: CourierProvider,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<CourierSecret> {
    const token = newToken();
    return this.tenantDb.run(storeId, async (tx) => {
      const existing = await tx.courierLink.findUnique({
        where: { storeId_provider: { storeId, provider } },
      });
      if (existing) throw new ConflictException('This is already set up.');
      const row = await tx.courierLink.create({
        data: { storeId, provider, tokenHash: hashToken(token), tokenHint: token.slice(-4) },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'courier_updates.connected',
        entityType: 'courier_link',
        entityId: row.id,
        data: { provider },
        meta,
      });
      return { link: this.toLink(row), token };
    });
  }

  /** A new token for the same URL; the old one stops working at once. */
  async rotateToken(
    storeId: string,
    linkId: string,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<CourierSecret> {
    const token = newToken();
    return this.tenantDb.run(storeId, async (tx) => {
      const row = await this.find(tx, storeId, linkId);
      const updated = await tx.courierLink.update({
        where: { id: row.id },
        data: { tokenHash: hashToken(token), tokenHint: token.slice(-4) },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'courier_updates.token_changed',
        entityType: 'courier_link',
        entityId: row.id,
        meta,
      });
      return { link: this.toLink(updated), token };
    });
  }

  async updateSettings(
    storeId: string,
    linkId: string,
    input: Required<CourierSettingsInput>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<CourierLink> {
    return this.tenantDb.run(storeId, async (tx) => {
      const row = await this.find(tx, storeId, linkId);
      const updated = await tx.courierLink.update({ where: { id: row.id }, data: input });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'courier_updates.settings_changed',
        entityType: 'courier_link',
        entityId: row.id,
        data: input,
        meta,
      });
      return this.toLink(updated);
    });
  }

  async remove(storeId: string, linkId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const row = await this.find(tx, storeId, linkId);
      await tx.courierLink.delete({ where: { id: row.id } });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'courier_updates.removed',
        entityType: 'courier_link',
        entityId: row.id,
        data: { provider: row.provider },
        meta,
      });
    });
  }

  private async find(tx: TenantTx, storeId: string, linkId: string): Promise<CourierLinkRow> {
    const row = await tx.courierLink.findFirst({ where: { id: linkId, storeId } });
    if (!row) throw new NotFoundException('Not found.');
    return row;
  }

  /**
   * A courier's webhook call. Answers quickly and never fails for an update it cannot use:
   * couriers do not retry, and Shiprocket saves the URL only if its test call gets a 200.
   */
  async receive(
    linkId: string,
    token: string | null,
    body: unknown,
  ): Promise<{ ok: true; result: CourierEventResult }> {
    const link = /^[0-9a-f-]{36}$/.test(linkId)
      ? await this.platformDb.courierLink.findUnique({ where: { id: linkId } })
      : null;
    if (!link) throw new NotFoundException('Unknown webhook.');
    const given = Buffer.from(hashToken(token ?? ''));
    const expected = Buffer.from(link.tokenHash);
    if (!token || given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new UnauthorizedException('Wrong token.');
    }
    const provider = courierProviderSchema.parse(link.provider);
    let update: CourierUpdate;
    try {
      update = parseCourierUpdate(provider, body);
    } catch (error) {
      // Our own format: whoever wires it up should see what is wrong with the body.
      if (error instanceof CourierPayloadError && provider === 'custom') {
        throw new BadRequestException(error.message);
      }
      return { ok: true, result: 'ignored' };
    }
    if (!link.enabled) return { ok: true, result: 'ignored' };
    try {
      const result = await this.tenantDb.run(link.storeId, (tx) => this.apply(tx, link, update));
      return { ok: true, result };
    } catch (error) {
      // The courier cannot do anything with our failure; the merchant sees nothing changed.
      this.logger.error(`Courier update failed for link ${link.id}: ${String(error)}`);
      return { ok: true, result: 'ignored' };
    }
  }

  private async apply(
    tx: TenantTx,
    link: CourierLinkRow,
    update: CourierUpdate,
  ): Promise<CourierEventResult> {
    const storeId = link.storeId;
    const outcome = await this.change(tx, link, update);
    await tx.courierEvent.create({
      data: {
        storeId,
        provider: link.provider,
        orderId: outcome.orderId,
        orderNumber: outcome.orderNumber ?? update.orderNumber,
        trackingNumber: update.trackingNumber,
        courier: update.courier,
        rawStatus: update.rawStatus,
        status: update.status,
        result: outcome.result,
      },
    });
    await tx.courierLink.update({ where: { id: link.id }, data: { lastEventAt: new Date() } });
    return outcome.result;
  }

  private async change(
    tx: TenantTx,
    link: CourierLinkRow,
    update: CourierUpdate,
  ): Promise<{ result: CourierEventResult; orderId: string | null; orderNumber?: number }> {
    const storeId = link.storeId;
    // The shipment with this tracking number, else the order the courier names.
    let shipment = update.trackingNumber
      ? await tx.fulfillment.findFirst({
          where: {
            storeId,
            trackingNumber: { equals: update.trackingNumber, mode: 'insensitive' },
          },
          orderBy: { createdAt: 'desc' },
        })
      : null;
    const orderRef = shipment
      ? { id: shipment.orderId }
      : update.orderNumber
        ? await tx.order.findFirst({
            where: { storeId, number: update.orderNumber },
            select: { id: true },
          })
        : null;
    if (!orderRef) return { result: 'no_match', orderId: null };

    // Couriers send duplicates and several updates at once: one at a time per order.
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderRef.id}::uuid AND "storeId" = ${storeId}::uuid FOR UPDATE`;
    const order = await tx.order.findFirstOrThrow({
      where: { id: orderRef.id, storeId },
      select: { id: true, number: true, status: true, fulfillmentStatus: true },
    });
    const found = { orderId: order.id, orderNumber: order.number };
    if (update.status === null) return { result: 'ignored', ...found };
    if (order.status === 'CANCELLED') return { result: 'not_ready', ...found };

    let changed = false;
    shipment ??= await tx.fulfillment.findFirst({
      where: { storeId, orderId: order.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!shipment) {
      if (!link.autoFulfill) return { result: 'ignored', ...found };
      if (order.status !== 'OPEN' || order.fulfillmentStatus === 'FULFILLED') {
        return { result: 'not_ready', ...found };
      }
      const id = await this.orders.fulfillByCourier(tx, storeId, order.id, {
        trackingCompany: update.courier ?? undefined,
        trackingNumber: update.trackingNumber ?? undefined,
        trackingUrl: update.trackingUrl ?? undefined,
        notifyCustomer: link.notifyCustomer,
      });
      shipment = await tx.fulfillment.findFirstOrThrow({ where: { id, storeId } });
      changed = true;
    } else if (!shipment.trackingNumber && update.trackingNumber) {
      // Shipped by hand without tracking: the courier's details complete it.
      shipment = await tx.fulfillment.update({
        where: { id: shipment.id },
        data: {
          trackingNumber: update.trackingNumber,
          trackingCompany: shipment.trackingCompany ?? update.courier,
          trackingUrl: shipment.trackingUrl ?? update.trackingUrl,
        },
      });
      changed = true;
    }

    const target: DeliveryStatus = update.status === 'SHIPPED' ? 'IN_TRANSIT' : update.status;
    if (RANK[target] > RANK[shipment.deliveryStatus]) {
      changed =
        (await this.orders.deliveryByCourier(tx, storeId, order.id, shipment.id, {
          status: target,
          notifyCustomer: link.notifyCustomer,
        })) || changed;
    }
    return { result: changed ? 'applied' : 'unchanged', ...found };
  }
}
