import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  ShippingAccount,
  ShippingConnectInput,
  ShippingOrderInfo,
  ShippingPush,
  ShippingSettingsInput,
  ShippingStatus,
} from '@repo/contracts';
import type {
  PrismaClient,
  ShippingAccount as AccountRow,
  ShippingPush as PushRow,
} from '@repo/db';
import { AuditService } from '../audit/audit.service.js';
import { decryptSecret, encryptSecret } from '../common/crypto.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { decryptionKeys, ENV, type Env } from '../config/env.js';
import { PLATFORM_DB, TenantDb } from '../database/database.module.js';
import { SHIPROCKET_CLIENT, type ShippingClient, ShippingError } from './shiprocket-client.js';
import { OrderNotShippable, toShiprocketOrder } from './shiprocket-order.js';

const PROVIDER = 'shiprocket';
/** Shiprocket's token lasts about ten days; sign in again a little earlier. */
const TOKEN_TTL_MS = 8 * 24 * 60 * 60 * 1000;
/** While one worker sends an order, others leave it alone. */
const LEASE_SECONDS = 120;
/** Later tries when Shiprocket is down or busy; after the last one the order is "Not sent". */
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000];
const PUSHES_SHOWN = 30;

function maskEmail(email: string): string {
  const [name = '', domain = ''] = email.split('@');
  return `${name.slice(0, 2)}\u2022\u2022\u2022@${domain}`;
}

@Injectable()
export class ShippingAccountsService {
  private readonly logger = new Logger(ShippingAccountsService.name);

  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    @Inject(PLATFORM_DB) private readonly platformDb: PrismaClient,
    @Inject(SHIPROCKET_CLIENT) private readonly client: ShippingClient,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private seal(value: string): string {
    return encryptSecret(this.env.APP_ENCRYPTION_KEY, value);
  }

  private open(value: string): string {
    return decryptSecret(decryptionKeys(this.env), value);
  }

  private toPush(row: PushRow & { order?: { number: number } | null }): ShippingPush {
    return {
      id: row.id,
      orderId: row.orderId,
      orderNumber: row.order?.number ?? null,
      status: row.status as ShippingPush['status'],
      manual: row.manual,
      error: row.lastError,
      externalOrderId: row.externalOrderId,
      externalShipmentId: row.externalShipmentId,
      createdAt: row.createdAt.toISOString(),
      sentAt: row.sentAt?.toISOString() ?? null,
    };
  }

  /** A working token: the stored one while it is fresh, else a new sign-in. */
  private async token(account: AccountRow, fresh = false): Promise<string> {
    if (
      !fresh &&
      account.tokenEnc &&
      account.tokenExpiresAt &&
      account.tokenExpiresAt > new Date()
    ) {
      return this.open(account.tokenEnc);
    }
    const { email, password } = JSON.parse(this.open(account.credentialsEnc)) as {
      email: string;
      password: string;
    };
    const token = await this.client.login(email, password);
    await this.platformDb.shippingAccount.update({
      where: { id: account.id },
      data: {
        tokenEnc: this.seal(token),
        tokenExpiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        problem: null,
      },
    });
    return token;
  }

  /** Runs a call with the account's token, signing in again once when it was rejected. */
  private async withToken<T>(account: AccountRow, call: (token: string) => Promise<T>): Promise<T> {
    try {
      return await call(await this.token(account));
    } catch (error) {
      if (!(error instanceof ShippingError) || error.kind !== 'auth') throw error;
      return call(await this.token(account, true));
    }
  }

  private async pickupNames(account: AccountRow): Promise<string[]> {
    try {
      return (await this.withToken(account, (t) => this.client.pickupLocations(t))).map(
        (l) => l.name,
      );
    } catch {
      return [];
    }
  }

  private toAccount(row: AccountRow, pickupLocations: string[]): ShippingAccount {
    return {
      provider: PROVIDER,
      accountHint: row.accountHint,
      pickupLocation: row.pickupLocation,
      pickupLocations,
      autoPush: row.autoPush,
      defaultWeightGrams: row.defaultWeightGrams,
      lengthCm: row.lengthCm,
      breadthCm: row.breadthCm,
      heightCm: row.heightCm,
      problem:
        row.problem ??
        (row.pickupLocation
          ? null
          : 'Add a pickup address in Shiprocket, then choose it here. Orders are not sent until then.'),
      connectedAt: row.verifiedAt.toISOString(),
    };
  }

  async status(storeId: string): Promise<ShippingStatus> {
    const { account, pushes } = await this.tenantDb.run(storeId, async (tx) => ({
      account: await tx.shippingAccount.findFirst({ where: { storeId, provider: PROVIDER } }),
      pushes: await tx.shippingPush.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        take: PUSHES_SHOWN,
        include: { order: { select: { number: true } } },
      }),
    }));
    return {
      account: account ? this.toAccount(account, await this.pickupNames(account)) : null,
      pushes: pushes.map((p) => this.toPush(p)),
    };
  }

  /**
   * Connects the store's Shiprocket API user. The login is proven against Shiprocket before it
   * is saved, and stored encrypted.
   */
  async connect(
    storeId: string,
    input: ShippingConnectInput,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<ShippingStatus> {
    let token: string;
    let pickups: { name: string; primary: boolean }[];
    try {
      token = await this.client.login(input.email, input.password);
      pickups = await this.client.pickupLocations(token).catch(() => []);
    } catch (error) {
      if (error instanceof ShippingError && error.kind === 'auth') {
        throw new BadRequestException(
          'Shiprocket did not accept this email and password. Use an API user from Shiprocket (Settings → API), not your own Shiprocket login.',
        );
      }
      throw new BadRequestException('Could not reach Shiprocket. Please try again in a minute.');
    }
    await this.tenantDb.run(storeId, async (tx) => {
      const existing = await tx.shippingAccount.findFirst({
        where: { storeId, provider: PROVIDER },
      });
      const pickupLocation =
        pickups.find((p) => p.name === existing?.pickupLocation)?.name ??
        pickups.find((p) => p.primary)?.name ??
        pickups[0]?.name ??
        null;
      const data = {
        credentialsEnc: this.seal(JSON.stringify({ email: input.email, password: input.password })),
        accountHint: maskEmail(input.email),
        tokenEnc: this.seal(token),
        tokenExpiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        pickupLocation,
        problem: null,
        verifiedAt: new Date(),
      };
      const row = existing
        ? await tx.shippingAccount.update({ where: { id: existing.id }, data })
        : await tx.shippingAccount.create({ data: { storeId, provider: PROVIDER, ...data } });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'shipping_account.connected',
        entityType: 'shipping_account',
        entityId: row.id,
        data: { provider: PROVIDER },
        meta,
      });
    });
    return this.status(storeId);
  }

  async updateSettings(
    storeId: string,
    input: Required<ShippingSettingsInput>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<ShippingStatus> {
    await this.tenantDb.run(storeId, async (tx) => {
      const row = await tx.shippingAccount.findFirst({ where: { storeId, provider: PROVIDER } });
      if (!row) throw new NotFoundException('Connect Shiprocket first.');
      await tx.shippingAccount.update({
        where: { id: row.id },
        data: {
          pickupLocation: input.pickupLocation,
          autoPush: input.autoPush,
          defaultWeightGrams: Number(input.defaultWeightGrams),
          lengthCm: Number(input.lengthCm),
          breadthCm: Number(input.breadthCm),
          heightCm: Number(input.heightCm),
          problem: null,
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'shipping_account.settings_changed',
        entityType: 'shipping_account',
        entityId: row.id,
        data: { pickupLocation: input.pickupLocation, autoPush: input.autoPush },
        meta,
      });
    });
    return this.status(storeId);
  }

  /** Forgets the login. Orders already at Shiprocket stay there. */
  async disconnect(storeId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    await this.tenantDb.run(storeId, async (tx) => {
      const row = await tx.shippingAccount.findFirst({ where: { storeId, provider: PROVIDER } });
      if (!row) return;
      await tx.shippingAccount.delete({ where: { id: row.id } });
      await tx.shippingPush.updateMany({
        where: { storeId, status: 'PENDING' },
        data: { status: 'FAILED', lastError: 'Shiprocket was disconnected.' },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'shipping_account.disconnected',
        entityType: 'shipping_account',
        entityId: row.id,
        meta,
      });
    });
  }

  private canSend(
    order: { status: string; fulfillmentStatus: string },
    push: PushRow | null,
    ready: boolean,
  ): boolean {
    return (
      ready &&
      order.status === 'OPEN' &&
      order.fulfillmentStatus !== 'FULFILLED' &&
      (!push || push.status === 'FAILED')
    );
  }

  async orderInfo(storeId: string, orderId: string): Promise<ShippingOrderInfo> {
    return this.tenantDb.run(storeId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        select: { number: true, status: true, fulfillmentStatus: true },
      });
      if (!order) throw new NotFoundException('Order not found.');
      const account = await tx.shippingAccount.findFirst({
        where: { storeId, provider: PROVIDER },
      });
      const push = await tx.shippingPush.findFirst({ where: { storeId, orderId } });
      const ready = Boolean(account?.pickupLocation);
      return {
        ready,
        provider: account ? PROVIDER : null,
        push: push ? this.toPush({ ...push, order }) : null,
        canSend: this.canSend(order, push, ready),
      };
    });
  }

  /** Sends an order from the order page, or tries again after a failure. */
  async sendForOrder(
    storeId: string,
    orderId: string,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<ShippingOrderInfo> {
    await this.tenantDb.run(storeId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        select: { status: true, fulfillmentStatus: true },
      });
      if (!order) throw new NotFoundException('Order not found.');
      const account = await tx.shippingAccount.findFirst({
        where: { storeId, provider: PROVIDER },
      });
      const push = await tx.shippingPush.findFirst({ where: { storeId, orderId } });
      if (!account?.pickupLocation) {
        throw new ConflictException('Connect Shiprocket and choose a pickup address first.');
      }
      if (!this.canSend(order, push, true)) {
        throw new ConflictException(
          push && push.status !== 'FAILED'
            ? 'This order was already sent to Shiprocket.'
            : 'Only open orders that are not shipped yet can be sent.',
        );
      }
      const data = {
        status: 'PENDING',
        manual: true,
        attempts: 0,
        nextAttemptAt: new Date(),
        lastError: null,
      };
      if (push) await tx.shippingPush.update({ where: { id: push.id }, data });
      else
        await tx.shippingPush.create({ data: { storeId, orderId, provider: PROVIDER, ...data } });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'order.sent_to_shipping',
        entityType: 'order',
        entityId: orderId,
        data: { provider: PROVIDER },
        meta,
      });
    });
    return this.orderInfo(storeId, orderId);
  }

  /** Job: sends queued orders to Shiprocket. Returns how many were tried. */
  async deliverDue(limit = 10): Promise<number> {
    const claimed = await this.platformDb.$queryRaw<{ id: string }[]>`
      UPDATE "ShippingPush" SET "nextAttemptAt" = now() + make_interval(secs => ${LEASE_SECONDS})
      WHERE id IN (
        SELECT id FROM "ShippingPush"
        WHERE status = 'PENDING' AND "nextAttemptAt" <= now()
        ORDER BY "nextAttemptAt", id
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED)
      RETURNING id`;
    for (const { id } of claimed) {
      try {
        await this.deliver(id);
      } catch (error) {
        this.logger.error(`Sending order push ${id} failed: ${String(error)}`);
      }
    }
    return claimed.length;
  }

  private async deliver(id: string): Promise<void> {
    const push = await this.platformDb.shippingPush.findUnique({ where: { id } });
    if (!push || push.status !== 'PENDING') return;
    const account = await this.platformDb.shippingAccount.findFirst({
      where: { storeId: push.storeId, provider: push.provider },
    });
    const order = await this.platformDb.order.findFirst({
      where: { id: push.orderId, storeId: push.storeId },
      include: { lines: { orderBy: { id: 'asc' } }, customer: { select: { phone: true } } },
    });
    if (!account?.pickupLocation) {
      return this.finish(push, 'FAILED', 'Shiprocket is not connected, or has no pickup address.');
    }
    if (!order || order.status !== 'OPEN' || order.fulfillmentStatus === 'FULFILLED') {
      return this.finish(push, 'FAILED', 'The order is cancelled or already shipped.');
    }
    const attempts = push.attempts + 1;
    try {
      const body = toShiprocketOrder(
        { ...order, customerPhone: order.customer?.phone ?? null },
        { ...account, pickupLocation: account.pickupLocation },
      );
      const result = await this.withToken(account, (t) => this.client.createOrder(t, body));
      await this.platformDb.shippingPush.update({
        where: { id },
        data: {
          status: 'SENT',
          attempts,
          lastError: null,
          sentAt: new Date(),
          externalOrderId: result.orderId,
          externalShipmentId: result.shipmentId,
        },
      });
      await this.timeline(push, 'shipping_sent', 'Order sent to Shiprocket.');
    } catch (error) {
      if (error instanceof OrderNotShippable) return this.finish(push, 'FAILED', error.message);
      const failure =
        error instanceof ShippingError ? error : new ShippingError('unavailable', String(error));
      if (failure.kind === 'auth') {
        const problem =
          'Shiprocket no longer accepts the saved login. Connect it again with the API user\u2019s current password.';
        await this.platformDb.shippingAccount.update({
          where: { id: account.id },
          data: { problem, tokenEnc: null, tokenExpiresAt: null },
        });
        return this.finish(push, 'FAILED', problem);
      }
      const delay = RETRY_DELAYS_MS[attempts - 1];
      if (failure.kind === 'invalid' || delay === undefined) {
        return this.finish(push, 'FAILED', failure.message, attempts);
      }
      await this.platformDb.shippingPush.update({
        where: { id },
        data: {
          attempts,
          lastError: failure.message,
          nextAttemptAt: new Date(Date.now() + delay),
        },
      });
    }
  }

  private async finish(
    push: PushRow,
    status: 'FAILED',
    reason: string,
    attempts = push.attempts + 1,
  ): Promise<void> {
    await this.platformDb.shippingPush.update({
      where: { id: push.id },
      data: { status, attempts, lastError: reason.slice(0, 300) },
    });
    await this.timeline(push, 'shipping_failed', `Not sent to Shiprocket: ${reason}`);
  }

  private async timeline(push: PushRow, type: string, message: string): Promise<void> {
    await this.platformDb.orderEvent.create({
      data: { storeId: push.storeId, orderId: push.orderId, type, message: message.slice(0, 400) },
    });
  }
}
