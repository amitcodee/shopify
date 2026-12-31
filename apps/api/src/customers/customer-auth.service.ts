import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectThrottlerStorage, type ThrottlerStorage } from '@nestjs/throttler';
import type {
  CustomerAccount,
  CustomerRegisterResult,
  CustomerSession,
  PublicOrder,
  customerRegisterInputSchema,
} from '@repo/contracts';
import type { Customer, TenantTx } from '@repo/db';
import type { z } from 'zod';
import { PasswordService } from '../auth/password.service.js';
import { hashToken } from '../auth/session.service.js';
import { publicOrderInclude, toPublicOrder } from '../checkout/checkout.service.js';
import { TenantDb } from '../database/database.module.js';
import { lineImageUrls } from '../orders/line-images.js';
import { StoreUrls } from '../orders/store-urls.js';
import { MediaUrls } from '../storage/storage.module.js';
import { OutboxService } from '../outbox/outbox.service.js';
import { customerLinkEmail } from '../outbox/templates.js';
import type { ShopContext } from '../storefront/store-resolver.js';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const LINK_TTL_MS = 24 * 60 * 60 * 1000;
const INVALID = 'Invalid email or password.';
/** Sign-in attempts per store account, whatever the IP (API-03); then a 15-minute wait. */
const LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** Per-store customer accounts (separate identity realm from staff users). */
@Injectable()
export class CustomerAuthService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly passwords: PasswordService,
    private readonly outbox: OutboxService,
    private readonly urls: StoreUrls,
    private readonly media: MediaUrls,
    @InjectThrottlerStorage() private readonly throttle: ThrottlerStorage,
  ) {}

  async register(
    shop: ShopContext,
    host: string,
    input: z.output<typeof customerRegisterInputSchema>,
  ): Promise<CustomerRegisterResult> {
    const taken = await this.tenantDb.run(shop.id, (tx) =>
      tx.customer.findUnique({
        where: { storeId_email: { storeId: shop.id, email: input.email } },
        select: { passwordHash: true },
      }),
    );
    const conflict = 'An account with this email already exists. Sign in instead.';
    if (taken?.passwordHash) throw new ConflictException(conflict);
    // The chosen password waits on the emailed link, next to a claim only this browser holds.
    // Opening the link here confirms the account with that password. Anyone else opening it
    // (the real owner of an address somebody typed) has no claim and chooses their own, so a
    // stranger's password can never end up on the account.
    const claim = randomBytes(32).toString('base64url');
    const chosen = {
      passwordHash: await this.passwords.hash(input.password),
      claimHash: hashToken(claim),
    };
    return this.tenantDb.run(shop.id, async (tx) => {
      const existing = await tx.customer.findUnique({
        where: { storeId_email: { storeId: shop.id, email: input.email } },
      });
      if (existing?.passwordHash) throw new ConflictException(conflict);
      if (existing) {
        // Guest checkout record: prove email ownership before attaching a password and orders.
        // Nothing from this form is written to a record that has orders (a guest of the store):
        // anyone can type someone else's email here, and the real owner using the link would
        // not see what was submitted (audit SECURITY-04). A record made by an earlier sign-up
        // that was never activated keeps its details pending on the new link (REGRESSION-06).
        const signUpOnly =
          !existing.name &&
          !existing.phone &&
          (await tx.order.count({ where: { storeId: shop.id, customerId: existing.id } })) === 0;
        await this.sendLink(tx, shop, host, existing, 'ACTIVATE', {
          ...chosen,
          ...(signUpOnly ? { name: input.name, phone: input.phone ?? null } : {}),
        });
        return { status: 'activation_sent' as const, claim };
      }
      // New email: same rule. Orders are matched to accounts by email, so an account that never
      // proved its address could collect a real owner's later guest orders (SEC-01). The account
      // starts without a password; the emailed link applies it and signs the customer in.
      // Name and phone wait on the link too, so an unproven sign-up leaves only the email.
      const customer = await tx.customer.create({
        data: {
          storeId: shop.id,
          email: input.email,
          acceptsMarketing: input.acceptsMarketing,
        },
      });
      await this.sendLink(tx, shop, host, customer, 'ACTIVATE', {
        ...chosen,
        name: input.name,
        phone: input.phone ?? null,
      });
      return { status: 'activation_sent' as const, claim };
    });
  }

  async login(shop: ShopContext, email: string, password: string): Promise<CustomerSession> {
    // Counted for unknown emails too, so a 429 says nothing about which accounts exist.
    const account = createHash('sha256').update(`${shop.id}:${email.toLowerCase()}`).digest('hex');
    const attempts = await this.throttle.increment(
      account,
      LOGIN_WINDOW_MS,
      LOGIN_ATTEMPTS,
      LOGIN_WINDOW_MS,
      'customer-login',
    );
    if (attempts.isBlocked) {
      throw new HttpException(
        { detail: 'Too many sign-in attempts. Try again in a few minutes.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const customer = await this.tenantDb.run(shop.id, (tx) =>
      tx.customer.findUnique({ where: { storeId_email: { storeId: shop.id, email } } }),
    );
    const ok = customer?.passwordHash
      ? await this.passwords.verify(customer.passwordHash, password)
      : await this.passwords.verifyAgainstDummy(password);
    if (!customer || !ok || customer.disabledAt) throw new UnauthorizedException(INVALID);
    return this.tenantDb.run(shop.id, (tx) => this.createSession(tx, shop.id, customer));
  }

  async logout(shop: ShopContext, token: string | null): Promise<void> {
    if (!token) return;
    await this.tenantDb.run(shop.id, (tx) =>
      tx.customerSession.deleteMany({ where: { storeId: shop.id, tokenHash: hashToken(token) } }),
    );
  }

  /** Resolves the signed-in customer, or null. */
  async current(shop: ShopContext, token: string | null): Promise<Customer | null> {
    if (!token) return null;
    return this.tenantDb.run(shop.id, async (tx) => {
      const session = await tx.customerSession.findFirst({
        where: { storeId: shop.id, tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
        include: { customer: true },
      });
      return session && !session.customer.disabledAt ? session.customer : null;
    });
  }

  async requireCurrent(shop: ShopContext, token: string | null): Promise<Customer> {
    const customer = await this.current(shop, token);
    if (!customer) throw new UnauthorizedException('Sign in to continue.');
    return customer;
  }

  async requestPasswordReset(shop: ShopContext, host: string, email: string): Promise<void> {
    await this.tenantDb.run(shop.id, async (tx) => {
      const customer = await tx.customer.findUnique({
        where: { storeId_email: { storeId: shop.id, email } },
      });
      // Same response whether or not the account exists (no enumeration).
      if (customer?.passwordHash && !customer.disabledAt) {
        await this.sendLink(tx, shop, host, customer, 'RESET_PASSWORD');
      }
    });
  }

  /** Completes activation or password reset with a single-use emailed token. */
  async completeLink(
    shop: ShopContext,
    purpose: 'ACTIVATE' | 'RESET_PASSWORD',
    token: string,
    password: string,
  ): Promise<CustomerSession> {
    // Refuse a bad link before hashing: Argon2 is deliberately expensive (API-02).
    // The claim below re-checks under the transaction.
    const live = await this.tenantDb.run(shop.id, (tx) =>
      tx.customerToken.findFirst({
        where: {
          storeId: shop.id,
          tokenHash: hashToken(token),
          purpose,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
      }),
    );
    if (!live) throw new NotFoundException('This link is invalid or has expired.');
    const passwordHash = await this.passwords.hash(password);
    return this.tenantDb.run(shop.id, (tx) => this.useLink(tx, shop, purpose, token, passwordHash));
  }

  /**
   * Confirms a sign-up without asking for the password again: the emailed link was opened in
   * the browser that signed up (it holds the claim), so the password chosen there applies.
   * Returns null when this browser did not make the sign-up; the link then asks for a password.
   */
  async verifyEmail(
    shop: ShopContext,
    token: string,
    claim: string,
  ): Promise<CustomerSession | null> {
    return this.tenantDb.run(shop.id, async (tx) => {
      const record = await tx.customerToken.findFirst({
        where: { storeId: shop.id, tokenHash: hashToken(token), purpose: 'ACTIVATE' },
        select: { usedAt: true, expiresAt: true, pending: true },
      });
      if (!record || record.usedAt || record.expiresAt <= new Date()) {
        throw new NotFoundException('This link is invalid or has expired.');
      }
      const pending = (record.pending ?? {}) as { passwordHash?: string; claimHash?: string };
      if (!pending.passwordHash || !pending.claimHash) return null;
      const given = Buffer.from(hashToken(claim));
      const expected = Buffer.from(pending.claimHash);
      if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
      return this.useLink(tx, shop, 'ACTIVATE', token, pending.passwordHash);
    });
  }

  private async useLink(
    tx: TenantTx,
    shop: ShopContext,
    purpose: 'ACTIVATE' | 'RESET_PASSWORD',
    token: string,
    passwordHash: string,
  ): Promise<CustomerSession> {
    const record = await tx.customerToken.findFirst({
      where: { storeId: shop.id, tokenHash: hashToken(token), purpose },
      include: { customer: true },
    });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      throw new NotFoundException('This link is invalid or has expired.');
    }
    // Conditional claim: two concurrent uses of one link cannot both succeed.
    const claimed = await tx.customerToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) throw new NotFoundException('This link is invalid or has expired.');
    await tx.customerSession.deleteMany({
      where: { customerId: record.customerId, storeId: shop.id },
    });
    // Details from the sign-up form apply now that the link proved the address, and only
    // where the record has none yet.
    const pending = (record.pending ?? {}) as { name?: string | null; phone?: string | null };
    const customer = await tx.customer.update({
      where: { id: record.customerId },
      data: {
        passwordHash,
        ...(!record.customer.name && pending.name ? { name: pending.name } : {}),
        ...(!record.customer.phone && pending.phone ? { phone: pending.phone } : {}),
      },
    });
    return this.createSession(tx, shop.id, customer);
  }

  /**
   * The signed-in customer. `withOrders: false` skips the order list and its thumbnails, for
   * pages that only need the name, contact details and counts (checkout, account sidebar).
   */
  async account(
    shop: ShopContext,
    token: string | null,
    withOrders = true,
  ): Promise<CustomerAccount> {
    const customer = await this.requireCurrent(shop, token);
    const placedOrders = {
      storeId: shop.id,
      customerId: customer.id,
      status: { not: 'PENDING_PAYMENT' as const },
    };
    const [orders, addressCount, wishlistCount, images, orderCount] = await this.tenantDb.run(
      shop.id,
      async (tx) => {
        const rows = !withOrders
          ? []
          : await tx.order.findMany({
              where: placedOrders,
              orderBy: { createdAt: 'desc' },
              take: 50,
              include: {
                lines: {
                  select: { title: true, quantity: true, productId: true, variantId: true },
                  orderBy: { id: 'asc' },
                },
                fulfillments: {
                  select: { deliveryStatus: true },
                  orderBy: { createdAt: 'desc' },
                  take: 1,
                },
              },
            });
        return Promise.all([
          Promise.resolve(rows),
          tx.customerAddress.count({ where: { storeId: shop.id, customerId: customer.id } }),
          tx.wishlistItem.count({ where: { storeId: shop.id, customerId: customer.id } }),
          lineImageUrls(
            tx,
            this.media,
            rows.flatMap((o) => o.lines.slice(0, 4)),
          ),
          tx.order.count({ where: placedOrders }),
        ]);
      },
    );
    return {
      id: customer.id,
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
      acceptsMarketing: customer.acceptsMarketing,
      createdAt: customer.createdAt.toISOString(),
      reviewEmails: customer.reviewEmailsOptOutAt === null,
      addressCount,
      wishlistCount,
      orderCount,
      orders: orders.map((o) => ({
        number: o.number,
        status: o.status,
        financialStatus: o.financialStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        cashOnDelivery: o.paymentProvider === 'cod',
        deliveryStatus: o.fulfillments[0]?.deliveryStatus ?? null,
        itemCount: o.lines.reduce((n, l) => n + l.quantity, 0),
        titles: o.lines.slice(0, 3).map((l) => l.title),
        images: o.lines.slice(0, 4).flatMap((l) => {
          const url = images.get(`${l.productId ?? ''}:${l.variantId ?? ''}`);
          return url ? [url] : [];
        }),
        total: o.total,
        currency: o.currency,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  /** The signed-in customer's own choice about review request emails. */
  async setReviewEmails(shop: ShopContext, token: string | null, enabled: boolean): Promise<void> {
    const customer = await this.requireCurrent(shop, token);
    await this.tenantDb.run(shop.id, (tx) =>
      tx.customer.update({
        where: { id: customer.id },
        data: {
          reviewEmailsOptOutAt: enabled ? null : (customer.reviewEmailsOptOutAt ?? new Date()),
        },
      }),
    );
  }

  async accountOrder(
    shop: ShopContext,
    token: string | null,
    number: number,
  ): Promise<PublicOrder> {
    const customer = await this.requireCurrent(shop, token);
    const found = await this.tenantDb.run(shop.id, async (tx) => {
      const order = await tx.order.findFirst({
        where: { storeId: shop.id, customerId: customer.id, number },
        include: publicOrderInclude,
      });
      return order ? { order, images: await lineImageUrls(tx, this.media, order.lines) } : null;
    });
    if (!found) throw new NotFoundException('Order not found.');
    return {
      ...toPublicOrder(shop.name, found.order, found.images),
      statusPath: `/orders/${this.urls.orderAccessToken(found.order.id)}`,
    };
  }

  private async createSession(
    tx: TenantTx,
    storeId: string,
    customer: Customer,
  ): Promise<CustomerSession> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await tx.customerSession.create({
      data: { storeId, customerId: customer.id, tokenHash: hashToken(token), expiresAt },
    });
    return {
      token,
      expiresAt: expiresAt.toISOString(),
      customer: { id: customer.id, email: customer.email, name: customer.name },
    };
  }

  private async sendLink(
    tx: TenantTx,
    shop: ShopContext,
    host: string,
    customer: Customer,
    purpose: 'ACTIVATE' | 'RESET_PASSWORD',
    pending?: {
      name?: string | null;
      phone?: string | null;
      passwordHash?: string;
      claimHash?: string;
    },
  ): Promise<void> {
    const token = randomBytes(32).toString('base64url');
    await tx.customerToken.updateMany({
      where: { customerId: customer.id, storeId: shop.id, purpose, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.customerToken.create({
      data: {
        storeId: shop.id,
        customerId: customer.id,
        purpose,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + LINK_TTL_MS),
        ...(pending ? { pending } : {}),
      },
    });
    const path = purpose === 'ACTIVATE' ? 'activate' : 'reset';
    const url = `${this.urls.originForHost(host)}/account/${path}/${token}`;
    await this.outbox.enqueueEmail(
      tx,
      shop.id,
      customerLinkEmail(customer.email, { storeName: shop.name, purpose, url }),
    );
  }
}
