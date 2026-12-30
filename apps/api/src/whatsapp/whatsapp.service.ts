import {
  BadRequestException,
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  WHATSAPP_MESSAGE_LABELS,
  type WhatsappAuto,
  type WhatsappLinkState,
  type WhatsappMessage,
  type WhatsappMessageKind,
  type WhatsappOrderInfo,
  type WhatsappPairing,
  type WhatsappQr,
  type WhatsappStatus,
  addressSchema,
  whatsappRecipient,
} from '@repo/contracts';
import type {
  PrismaClient,
  StoreWhatsappLink,
  WhatsappMessage as WhatsappMessageRow,
} from '@repo/db';
import sharp from 'sharp';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { PLATFORM_DB, TenantDb } from '../database/database.module.js';
import {
  GatewayError,
  type GatewaySession,
  type GatewaySessionStatus,
  WHATSAPP_GATEWAY,
  type WhatsappGateway,
} from './openwa-gateway.js';
import { PlanFeatureError } from '../platform/plans.service.js';
import { MEDIA_KEY, OBJECT_STORAGE, type ObjectStorage } from '../storage/storage.js';
import { WhatsappNotifier, whatsappAccess, whatsappKindsFor } from './whatsapp-notifier.js';
import { whatsappTestText } from './whatsapp-texts.js';

/** A claimed message is not picked up again for this long (a crashed worker frees it). */
const LEASE_SECONDS = 120;
/** Waits before the 2nd, 3rd… attempt; after the last one the message is marked failed. */
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];
/** One message per store per run: with the 5 s job that is at most 12 a minute per number. */
const SAME_STORE_DELAY_MS = 4_000;
/** Manual sends and tests a store may queue in an hour (unofficial clients get banned for bursts). */
const HOURLY_MANUAL_LIMIT = 60;
/** WhatsApp's limit for the words under a photo. */
const CAPTION_MAX = 1024;
/** Longest side of the photo sent: sharp on a phone, small to upload. */
const PHOTO_WIDTH = 800;

function linkState(status: GatewaySessionStatus): WhatsappLinkState {
  switch (status) {
    case 'ready':
      return 'ready';
    case 'qr_ready':
      return 'scan';
    case 'created':
    case 'initializing':
    case 'authenticating':
      return 'connecting';
    case 'failed':
      return 'failed';
    default:
      return 'disconnected';
  }
}

function autoOf(link: StoreWhatsappLink | null): WhatsappAuto {
  return {
    orderConfirmed: link?.autoOrderConfirm ?? true,
    codConfirm: link?.autoCodConfirm ?? true,
    shipped: link?.autoShipped ?? true,
    delivery: link?.autoDelivery ?? true,
    cancelled: link?.autoCancelled ?? true,
  };
}

function sessionName(storeId: string): string {
  return `store-${storeId}`;
}

/** What the merchant reads when the gateway refuses or is down. */
function merchantError(error: unknown): Error {
  if (error instanceof GatewayError) {
    if (error.kind === 'unavailable') {
      return new ServiceUnavailableException(
        'WhatsApp is not reachable right now. Try again in a minute.',
      );
    }
    return new BadRequestException(error.message);
  }
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * WhatsApp order updates: linking the store's number through the gateway, the automatic
 * settings, manual sends, and the queue that delivers messages.
 */
@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly notifier: WhatsappNotifier,
    @Inject(PLATFORM_DB) private readonly platformDb: PrismaClient,
    @Inject(WHATSAPP_GATEWAY) private readonly gateway: WhatsappGateway,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
  ) {}

  private row(storeId: string): Promise<StoreWhatsappLink | null> {
    return this.tenantDb.run(storeId, (tx) =>
      tx.storeWhatsappLink.findUnique({ where: { storeId } }),
    );
  }

  private async toStatus(storeId: string, link: StoreWhatsappLink | null): Promise<WhatsappStatus> {
    return {
      access: await whatsappAccess(this.platformDb, storeId),
      available: this.gateway.configured,
      state: link ? (link.state as WhatsappLinkState) : 'not_connected',
      phone: link?.phone ?? null,
      problem: link?.problem ?? null,
      auto: autoOf(link),
    };
  }

  /** Linking and sending need a plan with WhatsApp order updates, and a paid subscription. */
  private async requireAccess(storeId: string): Promise<void> {
    const access = await whatsappAccess(this.platformDb, storeId);
    if (access === 'upgrade') throw new PlanFeatureError('whatsapp_updates');
    if (access === 'trial') {
      throw new HttpException(
        {
          title: 'Paid subscription needed',
          code: 'feature_needs_paid_subscription',
          feature: 'whatsapp_updates',
          detail:
            'WhatsApp order updates start with your first payment. Subscribe now to use them during your trial.',
        },
        402,
      );
    }
  }

  /** Saves what the gateway says about the session on the store's link. */
  private async record(
    link: StoreWhatsappLink,
    session: GatewaySession,
  ): Promise<StoreWhatsappLink> {
    const state = linkState(session.status);
    const phone = session.phone ?? link.phone;
    const problem = state === 'ready' || state === 'scan' ? null : session.lastError;
    if (state === link.state && phone === link.phone && problem === link.problem) return link;
    return this.tenantDb.run(link.storeId, (tx) =>
      tx.storeWhatsappLink.update({
        where: { storeId: link.storeId },
        data: {
          state,
          phone,
          problem,
          ...(state === 'ready' && link.state !== 'ready' ? { connectedAt: new Date() } : {}),
        },
      }),
    );
  }

  /** The link as the gateway sees it now (falls back to the last saved state when it is down). */
  async status(storeId: string): Promise<WhatsappStatus> {
    const link = await this.row(storeId);
    if (!link || !this.gateway.configured) return await this.toStatus(storeId, link);
    try {
      return await this.toStatus(
        storeId,
        await this.record(link, await this.gateway.getSession(link.sessionId)),
      );
    } catch (error) {
      if (error instanceof GatewayError && error.kind === 'not_found') {
        // The gateway lost the session (its data was reset): the number has to be linked again.
        const saved = await this.tenantDb.run(storeId, (tx) =>
          tx.storeWhatsappLink.update({
            where: { storeId },
            data: { state: 'disconnected', problem: 'The WhatsApp link was lost. Connect again.' },
          }),
        );
        return await this.toStatus(storeId, saved);
      }
      return await this.toStatus(storeId, link);
    }
  }

  /** Starts linking: creates the store's gateway session when needed and starts it. */
  async connect(storeId: string, actor: AuthUser, meta: RequestMeta): Promise<WhatsappStatus> {
    if (!this.gateway.configured) {
      throw new ServiceUnavailableException('WhatsApp order updates are not available yet.');
    }
    await this.requireAccess(storeId);
    let link = await this.row(storeId);
    try {
      let session: GatewaySession | null = null;
      if (link) {
        session = await this.gateway.getSession(link.sessionId).catch((error: unknown) => {
          if (error instanceof GatewayError && error.kind === 'not_found') return null;
          throw error;
        });
      }
      if (!session) {
        const name = sessionName(storeId);
        session = await this.gateway.createSession(name).catch(async (error: unknown) => {
          // A session left over from an earlier link: use it.
          if (error instanceof GatewayError && error.kind === 'conflict') {
            const existing = await this.gateway.findSessionByName(name);
            if (existing) return existing;
          }
          throw error;
        });
      }
      const sessionId = session.id;
      const created = !link;
      link = await this.tenantDb.run(storeId, async (tx) => {
        const saved = await tx.storeWhatsappLink.upsert({
          where: { storeId },
          create: { storeId, sessionId, state: 'connecting' },
          update: { sessionId, problem: null },
        });
        if (created) {
          await this.audit.record(tx, {
            storeId,
            actorUserId: actor.id,
            action: 'whatsapp.link_started',
            entityType: 'whatsapp_link',
            entityId: saved.id,
            meta,
          });
        }
        return saved;
      });
      if (session.status !== 'ready' && session.status !== 'qr_ready') {
        await this.gateway.startSession(sessionId);
        session = await this.gateway.getSession(sessionId);
      }
      return await this.toStatus(storeId, await this.record(link, session));
    } catch (error) {
      throw merchantError(error);
    }
  }

  /** The QR to scan, while the link waits for one. Polled by the settings page. */
  async qr(storeId: string): Promise<WhatsappQr> {
    const link = await this.row(storeId);
    if (!link) return { state: 'not_connected', qr: null };
    try {
      const session = await this.gateway.getSession(link.sessionId);
      const saved = await this.record(link, session);
      const qr = session.status === 'qr_ready' ? await this.gateway.qr(link.sessionId) : null;
      return { state: saved.state as WhatsappLinkState, qr };
    } catch (error) {
      throw merchantError(error);
    }
  }

  /** Link without a second screen: WhatsApp shows where to type this code on the phone. */
  async pairingCode(storeId: string, phone: string): Promise<WhatsappPairing> {
    await this.requireAccess(storeId);
    const link = await this.row(storeId);
    if (!link) throw new ConflictException('Start connecting WhatsApp first.');
    try {
      return { code: await this.gateway.pairingCode(link.sessionId, phone) };
    } catch (error) {
      if (error instanceof GatewayError && error.kind === 'not_ready') {
        throw new ConflictException('WhatsApp is still starting. Try again in a few seconds.');
      }
      throw merchantError(error);
    }
  }

  async updateSettings(
    storeId: string,
    auto: WhatsappAuto,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<WhatsappStatus> {
    const link = await this.tenantDb.run(storeId, async (tx) => {
      const existing = await tx.storeWhatsappLink.findUnique({ where: { storeId } });
      if (!existing) throw new ConflictException('Connect WhatsApp first.');
      const saved = await tx.storeWhatsappLink.update({
        where: { storeId },
        data: {
          autoOrderConfirm: auto.orderConfirmed,
          autoCodConfirm: auto.codConfirm,
          autoShipped: auto.shipped,
          autoDelivery: auto.delivery,
          autoCancelled: auto.cancelled,
        },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'whatsapp.settings_updated',
        entityType: 'whatsapp_link',
        entityId: saved.id,
        data: { auto },
        meta,
      });
      return saved;
    });
    return await this.toStatus(storeId, link);
  }

  /** Unlinks the number: waiting messages are dropped and the gateway session is removed. */
  async disconnect(storeId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    const link = await this.tenantDb.run(storeId, async (tx) => {
      const existing = await tx.storeWhatsappLink.findUnique({ where: { storeId } });
      if (!existing) return null;
      await tx.storeWhatsappLink.delete({ where: { storeId } });
      await tx.whatsappMessage.updateMany({
        where: { storeId, status: 'PENDING' },
        data: { status: 'FAILED', lastError: 'WhatsApp was disconnected.' },
      });
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'whatsapp.disconnected',
        entityType: 'whatsapp_link',
        entityId: existing.id,
        meta,
      });
      return existing;
    });
    if (link && this.gateway.configured) await this.gateway.removeSession(link.sessionId);
  }

  /** Too many manual sends in an hour risk the store's number: stop before WhatsApp does. */
  private async checkManualLimit(storeId: string): Promise<void> {
    const recent = await this.tenantDb.run(storeId, (tx) =>
      tx.whatsappMessage.count({
        where: { storeId, manual: true, createdAt: { gt: new Date(Date.now() - 60 * 60_000) } },
      }),
    );
    if (recent >= HOURLY_MANUAL_LIMIT) {
      throw new ConflictException(
        `You can send ${HOURLY_MANUAL_LIMIT} WhatsApp messages by hand in an hour. Try again later.`,
      );
    }
  }

  private async readyLink(storeId: string): Promise<StoreWhatsappLink> {
    const link = await this.row(storeId);
    if (!link || !link.phone) {
      throw new ConflictException('Connect your WhatsApp number in Settings → WhatsApp first.');
    }
    return link;
  }

  /** Sends a test message right away, so the merchant sees the link works. */
  async sendTest(storeId: string, phone: string, actor: AuthUser): Promise<void> {
    await this.requireAccess(storeId);
    const link = await this.readyLink(storeId);
    await this.checkManualLimit(storeId);
    const message = await this.tenantDb.run(storeId, async (tx) => {
      const store = await tx.store.findUniqueOrThrow({
        where: { id: storeId },
        select: { name: true },
      });
      return tx.whatsappMessage.create({
        data: {
          storeId,
          kind: 'test',
          phone,
          body: whatsappTestText(store.name),
          manual: true,
          actorUserId: actor.id,
          // Sent below, not by the job.
          nextAttemptAt: new Date(Date.now() + LEASE_SECONDS * 1000),
        },
      });
    });
    try {
      const sent = await this.gateway.sendText(link.sessionId, phone, message.body, message.id);
      await this.platformDb.whatsappMessage.update({
        where: { id: message.id },
        data: { status: 'SENT', attempts: 1, sentAt: new Date(), gatewayId: sent.messageId },
      });
    } catch (error) {
      const reason = error instanceof GatewayError ? this.failureText(error) : 'Could not send.';
      await this.platformDb.whatsappMessage.update({
        where: { id: message.id },
        data: { status: 'FAILED', attempts: 1, lastError: reason },
      });
      throw new BadRequestException(reason);
    }
  }

  /** A message sent by hand from the order page. Goes through the queue like the automatic ones. */
  async sendForOrder(
    storeId: string,
    orderId: string,
    kind: WhatsappMessageKind,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<WhatsappOrderInfo> {
    await this.requireAccess(storeId);
    await this.readyLink(storeId);
    await this.checkManualLimit(storeId);
    await this.tenantDb.run(storeId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        select: { id: true },
      });
      if (!order) throw new NotFoundException('Order not found.');
      const result = await this.notifier.queue(tx, storeId, orderId, kind, {
        manual: true,
        actorUserId: actor.id,
      });
      if (!result.queued) {
        throw new BadRequestException(
          result.reason === 'no_phone'
            ? 'This order has no mobile number WhatsApp can reach.'
            : 'This message does not fit the order as it stands now.',
        );
      }
      await this.audit.record(tx, {
        storeId,
        actorUserId: actor.id,
        action: 'whatsapp.message_sent',
        entityType: 'order',
        entityId: orderId,
        data: { kind },
        meta,
      });
    });
    return this.orderInfo(storeId, orderId);
  }

  /** For the order page: can a message go out, to whom, which kinds, and what went out before. */
  async orderInfo(storeId: string, orderId: string): Promise<WhatsappOrderInfo> {
    return this.tenantDb.run(storeId, async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        include: {
          customer: { select: { phone: true } },
          _count: { select: { fulfillments: true } },
        },
      });
      if (!order) throw new NotFoundException('Order not found.');
      const link = await tx.storeWhatsappLink.findUnique({ where: { storeId } });
      const address = addressSchema.safeParse(order.shippingAddress);
      const messages = await tx.whatsappMessage.findMany({
        where: { storeId, orderId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return {
        available: this.gateway.configured,
        ready:
          this.gateway.configured &&
          Boolean(link?.phone) &&
          (await whatsappAccess(tx, storeId)) === 'ok',
        recipient:
          whatsappRecipient(address.success ? address.data.phone : null) ??
          whatsappRecipient(order.customer?.phone),
        kinds: whatsappKindsFor({
          status: order.status,
          fulfillmentStatus: order.fulfillmentStatus,
          paymentProvider: order.paymentProvider,
          hasShipment: order._count.fulfillments > 0,
        }),
        messages: messages.map((m) => this.toMessage(m, order.number)),
      };
    });
  }

  /** The store's recent messages, newest first. */
  async messages(storeId: string): Promise<WhatsappMessage[]> {
    return this.tenantDb.run(storeId, async (tx) => {
      const rows = await tx.whatsappMessage.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { order: { select: { number: true } } },
      });
      return rows.map((m) => this.toMessage(m, m.order?.number ?? null));
    });
  }

  private toMessage(
    m: {
      id: string;
      orderId: string | null;
      kind: string;
      phone: string;
      status: string;
      manual: boolean;
      lastError: string | null;
      createdAt: Date;
      sentAt: Date | null;
    },
    orderNumber: number | null,
  ): WhatsappMessage {
    return {
      id: m.id,
      orderId: m.orderId,
      orderNumber,
      kind: m.kind,
      phone: m.phone,
      status: m.status as WhatsappMessage['status'],
      manual: m.manual,
      error: m.status === 'SENT' ? null : m.lastError,
      createdAt: m.createdAt.toISOString(),
      sentAt: m.sentAt?.toISOString() ?? null,
    };
  }

  private failureText(error: GatewayError): string {
    switch (error.kind) {
      case 'unreachable_recipient':
        return 'This number is not on WhatsApp, or WhatsApp will not start a chat with it.';
      case 'not_ready':
      case 'not_found':
        return 'Your WhatsApp number is not connected. Connect it again in Settings → WhatsApp.';
      case 'unavailable':
        return 'WhatsApp was not reachable.';
      default:
        return error.message.slice(0, 200);
    }
  }

  /**
   * Sends waiting messages. Each batch is claimed with a lease (SKIP LOCKED) and sent outside
   * any transaction, so several workers can run this. At most one message per store per run:
   * unofficial WhatsApp clients are restricted for bursts.
   */
  async deliverDue(limit = 10): Promise<number> {
    if (!this.gateway.configured) return 0;
    const claimed = await this.platformDb.$queryRaw<{ id: string; storeId: string }[]>`
      UPDATE "WhatsappMessage" SET "nextAttemptAt" = now() + make_interval(secs => ${LEASE_SECONDS})
      WHERE id IN (
        SELECT id FROM "WhatsappMessage"
        WHERE status = 'PENDING' AND "nextAttemptAt" <= now()
        ORDER BY "nextAttemptAt", id
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED)
      RETURNING id, "storeId"`;
    // Ids are time-ordered: a store's messages go out in the order they were queued.
    claimed.sort((x, y) => x.id.localeCompare(y.id));
    const stores = new Set<string>();
    let sent = 0;
    for (const { id, storeId } of claimed) {
      if (stores.has(storeId)) {
        await this.platformDb.whatsappMessage.update({
          where: { id },
          data: { nextAttemptAt: new Date(Date.now() + SAME_STORE_DELAY_MS) },
        });
        continue;
      }
      stores.add(storeId);
      await this.deliver(id);
      sent += 1;
    }
    return sent;
  }

  /**
   * Sends one queued message: as the caption of its product photo when it has one, else (or when
   * the photo cannot be read or WhatsApp will not take it) as text with a card for its link.
   */
  private async send(
    sessionId: string,
    message: WhatsappMessageRow,
  ): Promise<{ messageId: string | null }> {
    const photo =
      message.imageKey && message.body.length <= CAPTION_MAX
        ? await this.photo(message.imageKey)
        : null;
    if (photo) {
      try {
        return await this.gateway.sendImage(
          sessionId,
          message.phone,
          { data: photo, mimetype: 'image/jpeg' },
          message.body,
          `${message.id}:photo`,
        );
      } catch (error) {
        if (!(error instanceof GatewayError) || error.kind !== 'rejected') throw error;
      }
    }
    return this.gateway.sendText(
      sessionId,
      message.phone,
      message.body,
      message.id,
      message.previewUrl && message.previewTitle
        ? { url: message.previewUrl, title: message.previewTitle }
        : null,
    );
  }

  /** The stored photo as a JPEG WhatsApp shows in the chat (it shows WebP only as a sticker). */
  private async photo(key: string): Promise<Buffer | null> {
    if (!MEDIA_KEY.test(key)) return null;
    try {
      const stored = await this.storage.get(key);
      if (!stored) return null;
      return await sharp(stored)
        .resize({
          width: PHOTO_WIDTH,
          height: PHOTO_WIDTH,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 82 })
        .toBuffer();
    } catch {
      return null;
    }
  }

  private async deliver(id: string): Promise<void> {
    const message = await this.platformDb.whatsappMessage.findUnique({ where: { id } });
    if (!message || message.status !== 'PENDING') return;
    const link = await this.platformDb.storeWhatsappLink.findUnique({
      where: { storeId: message.storeId },
    });
    if (!link) {
      await this.finish(message, 'FAILED', 'WhatsApp was disconnected.');
      return;
    }
    const attempts = message.attempts + 1;
    try {
      const result = await this.send(link.sessionId, message);
      await this.platformDb.whatsappMessage.update({
        where: { id },
        data: {
          status: 'SENT',
          attempts,
          lastError: null,
          sentAt: new Date(),
          gatewayId: result.messageId,
        },
      });
      await this.timeline(message, true, null);
      if (link.state !== 'ready') {
        await this.platformDb.storeWhatsappLink.update({
          where: { id: link.id },
          data: { state: 'ready', problem: null },
        });
      }
    } catch (error) {
      const gatewayError =
        error instanceof GatewayError ? error : new GatewayError('unavailable', String(error));
      const reason = this.failureText(gatewayError);
      const delay = RETRY_DELAYS_MS[attempts - 1];
      const final =
        gatewayError.kind === 'unreachable_recipient' ||
        gatewayError.kind === 'rejected' ||
        delay === undefined;
      if (gatewayError.kind === 'not_ready' || gatewayError.kind === 'not_found') {
        await this.platformDb.storeWhatsappLink.update({
          where: { id: link.id },
          data: { state: 'disconnected', problem: reason },
        });
        // After a gateway restart the saved WhatsApp login reconnects on its own once started.
        if (gatewayError.kind === 'not_ready') {
          await this.gateway.startSession(link.sessionId).catch(() => undefined);
        }
      }
      if (final) {
        await this.platformDb.whatsappMessage.update({
          where: { id },
          data: { status: 'FAILED', attempts, lastError: reason },
        });
        await this.timeline(message, false, reason);
      } else {
        await this.platformDb.whatsappMessage.update({
          where: { id },
          data: { attempts, lastError: reason, nextAttemptAt: new Date(Date.now() + delay) },
        });
      }
      this.logger.warn(
        `WhatsApp message ${id} attempt ${attempts} failed: ${gatewayError.message}`,
      );
    }
  }

  private async finish(
    message: { id: string; storeId: string; orderId: string | null; kind: string; phone: string },
    status: 'FAILED',
    reason: string,
  ): Promise<void> {
    await this.platformDb.whatsappMessage.update({
      where: { id: message.id },
      data: { status, lastError: reason },
    });
    await this.timeline(message, false, reason);
  }

  /** The order timeline shows what went out on WhatsApp, and what did not. */
  private async timeline(
    message: { storeId: string; orderId: string | null; kind: string; phone: string },
    ok: boolean,
    reason: string | null,
  ): Promise<void> {
    if (!message.orderId) return;
    const label = WHATSAPP_MESSAGE_LABELS[message.kind as WhatsappMessageKind] ?? 'Message';
    await this.platformDb.orderEvent.create({
      data: {
        storeId: message.storeId,
        orderId: message.orderId,
        type: ok ? 'whatsapp_sent' : 'whatsapp_failed',
        message: ok
          ? `WhatsApp sent to +${message.phone}: ${label}.`
          : `WhatsApp not sent to +${message.phone} (${label}): ${reason ?? 'failed'}`,
        data: { kind: message.kind },
      },
    });
  }
}
