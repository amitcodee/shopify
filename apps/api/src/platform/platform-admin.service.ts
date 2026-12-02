import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  Paginated,
  Plan as PlanDto,
  PlatformAuditEntry,
  PlatformOverview,
  PlatformPayment,
  PlatformPaymentPage,
  PlatformSettings,
  PlatformStore,
  PlatformStoreDetail,
  PlatformUser,
  PlatformUserDetail,
  planInputSchema,
  platformPaymentQuerySchema,
  platformStoreQuerySchema,
  setStorePlanInputSchema,
} from '@repo/contracts';
import { Prisma, type PrismaClient } from '@repo/db';
import type { z } from 'zod';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { PLATFORM_DB } from '../database/database.module.js';
import { StoreResolver } from '../storefront/store-resolver.js';
import { PlatformSettingsService } from './platform-settings.service.js';
import {
  addDays,
  billingState,
  PlansService,
  startOfMonthUtc,
  toPlanDto,
} from './plans.service.js';

/** Sandbox payments: the mock provider and merchants' own gateways in test mode. */
function isTestProvider(provider: string): boolean {
  return provider === 'mock' || /^own_.+_test$/.test(provider);
}

/** Excludes sandbox payments from money totals (they are listed, never counted). */
const LIVE_PROVIDER = {
  NOT: [{ provider: 'mock' }, { provider: { endsWith: '_test' } }],
} satisfies Prisma.PaymentWhereInput;
const LIVE_ORDER = {
  NOT: [{ paymentProvider: 'mock' }, { paymentProvider: { endsWith: '_test' } }],
} satisfies Prisma.OrderWhereInput;

/**
 * Cross-tenant platform administration. Uses the BYPASSRLS connection deliberately; every
 * mutation is written to the platform audit log.
 */
@Injectable()
export class PlatformAdminService {
  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    private readonly plans: PlansService,
    private readonly settings: PlatformSettingsService,
    private readonly resolver: StoreResolver,
  ) {}

  private async log(
    actor: AuthUser,
    action: string,
    targetType: string,
    targetId: string | null,
    meta: RequestMeta,
    data?: Prisma.InputJsonValue,
  ): Promise<void> {
    await this.db.platformAuditLog.create({
      data: {
        actorUserId: actor.id,
        action,
        targetType,
        targetId,
        data,
        ipAddress: meta.ipAddress,
      },
    });
  }

  async overview(): Promise<PlatformOverview> {
    await this.plans.ensureDefaults(this.db);
    const since = addDays(new Date(), -30);
    const [stores, active, users, merchants, subscriptions, gmv, paidOrders, fees, accepting] =
      await Promise.all([
        this.db.store.count(),
        this.db.store.count({ where: { status: 'ACTIVE' } }),
        this.db.user.count(),
        this.db.merchant.count(),
        this.db.subscription.findMany({ include: { plan: true } }),
        this.db.order.groupBy({
          by: ['currency'],
          where: { paidAt: { gte: since } },
          _sum: { total: true },
        }),
        this.db.order.count({ where: { paidAt: { gte: since } } }),
        this.db.payment.groupBy({
          by: ['currency'],
          where: { status: 'SUCCEEDED', order: { paidAt: { gte: since } } },
          _sum: { applicationFee: true },
        }),
        this.db.paymentAccount.count({ where: { status: 'ACTIVE', chargesEnabled: true } }),
      ]);
    const breakdown = new Map<string, number>();
    for (const s of subscriptions)
      breakdown.set(s.plan.name, (breakdown.get(s.plan.name) ?? 0) + 1);
    return {
      stores: { total: stores, active, suspended: stores - active },
      users,
      merchants,
      // Paying subscriptions only: comped ("manual") stores and trials bring in nothing.
      mrr: subscriptions
        .filter(
          (s) =>
            ['ACTIVE', 'PAST_DUE'].includes(s.status) &&
            s.provider !== 'manual' &&
            s.plan.currency === 'INR',
        )
        .reduce((sum, s) => sum + s.plan.priceMonthly, 0),
      mrrCurrency: 'INR',
      paidOrders30d: paidOrders,
      gmv30d: gmv.map((g) => ({ currency: g.currency, amount: g._sum.total ?? 0 })),
      fees30d: fees.map((f) => ({ currency: f.currency, amount: f._sum.applicationFee ?? 0 })),
      storesAcceptingPayments: accepting,
      planBreakdown: [...breakdown.entries()].map(([plan, count]) => ({ plan, stores: count })),
    };
  }

  async stores(
    query: z.output<typeof platformStoreQuerySchema>,
  ): Promise<Paginated<PlatformStore>> {
    const where: Prisma.StoreWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { subdomain: { contains: query.q.toLowerCase() } },
        { merchant: { owner: { email: { contains: query.q.toLowerCase() } } } },
      ];
    }
    const [rows, total] = await Promise.all([
      this.db.store.findMany({
        where,
        include: {
          merchant: { include: { owner: { select: { email: true } } } },
          subscription: { include: { plan: true } },
          paymentAccount: { select: { status: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.db.store.count({ where }),
    ]);
    const ids = rows.map((r) => r.id);
    const monthStart = startOfMonthUtc();
    const [products, members, orders] = await Promise.all([
      this.db.product.groupBy({
        by: ['storeId'],
        where: { storeId: { in: ids } },
        _count: { _all: true },
      }),
      this.db.storeMember.groupBy({
        by: ['storeId'],
        where: { storeId: { in: ids } },
        _count: { _all: true },
      }),
      this.db.order.groupBy({
        by: ['storeId'],
        // Same rule as the plan quota: paid orders plus confirmed cash-on-delivery orders.
        where: {
          storeId: { in: ids },
          OR: [
            { paidAt: { gte: monthStart } },
            {
              paidAt: null,
              paymentProvider: 'cod',
              status: 'OPEN',
              createdAt: { gte: monthStart },
            },
          ],
        },
        _count: { _all: true },
      }),
    ]);
    const count = (list: { storeId: string; _count: { _all: number } }[], id: string) =>
      list.find((x) => x.storeId === id)?._count._all ?? 0;
    return {
      items: rows.map((s) => ({
        id: s.id,
        name: s.name,
        subdomain: s.subdomain,
        status: s.status,
        suspendedReason: s.suspendedReason,
        ownerEmail: s.merchant.owner.email,
        plan: s.subscription?.plan.name ?? '—',
        subscriptionStatus: s.subscription?.status ?? 'TRIALING',
        paymentsStatus: s.paymentAccount?.status ?? null,
        usage: {
          products: count(products, s.id),
          staff: count(members, s.id),
          ordersThisMonth: count(orders, s.id),
        },
        createdAt: s.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async storeDetail(storeId: string): Promise<PlatformStoreDetail> {
    const store = await this.db.store.findUnique({
      where: { id: storeId },
      include: {
        merchant: { include: { owner: { select: { id: true, email: true, name: true } } } },
        subscription: { include: { plan: true } },
        paymentAccount: true,
        storeGateways: { orderBy: { createdAt: 'asc' } },
        domains: { orderBy: { createdAt: 'asc' } },
        members: {
          include: { user: { select: { email: true, name: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!store) throw new NotFoundException('Store not found.');
    const since = addDays(new Date(), -30);
    const paid = { storeId, paidAt: { not: null } } satisfies Prisma.OrderWhereInput;
    const [
      products,
      customers,
      orders,
      paidOrders,
      reviews,
      salesAll,
      sales30,
      refunds,
      recent,
      invoices,
      templates,
      audit,
    ] = await Promise.all([
      this.db.product.count({ where: { storeId } }),
      this.db.customer.count({ where: { storeId } }),
      this.db.order.count({ where: { storeId } }),
      this.db.order.count({ where: paid }),
      this.db.productReview.count({ where: { storeId } }),
      this.db.order.groupBy({
        by: ['currency'],
        where: { ...paid, ...LIVE_ORDER },
        _sum: { total: true },
      }),
      this.db.order.groupBy({
        by: ['currency'],
        where: { storeId, paidAt: { gte: since }, ...LIVE_ORDER },
        _sum: { total: true },
      }),
      this.db.refund.findMany({
        where: { storeId, status: 'SUCCEEDED', payment: LIVE_PROVIDER },
        select: { amount: true, order: { select: { currency: true } } },
      }),
      this.db.order.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          number: true,
          total: true,
          currency: true,
          status: true,
          financialStatus: true,
          paymentProvider: true,
          createdAt: true,
        },
      }),
      this.db.platformInvoice.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        take: 24,
      }),
      this.db.templatePurchase.findMany({ where: { storeId }, orderBy: { createdAt: 'desc' } }),
      this.db.platformAuditLog.findMany({
        where: { targetType: 'store', targetId: storeId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);
    const actors = await this.db.user.findMany({
      where: { id: { in: [...new Set(audit.map((a) => a.actorUserId))] } },
      select: { id: true, email: true },
    });
    const refundTotals = new Map<string, number>();
    for (const r of refunds)
      refundTotals.set(r.order.currency, (refundTotals.get(r.order.currency) ?? 0) + r.amount);
    const sub = store.subscription;
    const gst = store.gstRegistration as { gstin?: string } | null;
    const theme = store.themeSettings as { template?: unknown } | null;
    return {
      id: store.id,
      name: store.name,
      subdomain: store.subdomain,
      contactEmail: store.contactEmail,
      currency: store.currency,
      timezone: store.timezone,
      status: store.status,
      suspendedReason: store.suspendedReason,
      billingLocked: store.billingLocked,
      closedAt: store.closedAt?.toISOString() ?? null,
      deletionScheduledAt: store.deletionScheduledAt?.toISOString() ?? null,
      template: typeof theme?.template === 'string' ? theme.template : store.themePreset,
      codEnabled: store.codEnabled,
      gstin: gst?.gstin ?? null,
      createdAt: store.createdAt.toISOString(),
      owner: store.merchant.owner,
      domains: store.domains.map((d) => ({
        hostname: d.hostname,
        verified: d.verifiedAt !== null,
      })),
      subscription: sub
        ? {
            plan: sub.plan.name,
            status: sub.status,
            provider: sub.provider,
            providerRef: sub.providerRef,
            currentPeriodStart: sub.currentPeriodStart.toISOString(),
            currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
            trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
            graceEndsAt: sub.graceEndsAt?.toISOString() ?? null,
            cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
            lastSyncedAt: sub.lastSyncedAt?.toISOString() ?? null,
          }
        : null,
      gateways: store.storeGateways.map((g) => ({
        provider: g.provider,
        mode: g.mode,
        keyHint: g.keyHint,
        active: g.active,
        verifiedAt: g.verifiedAt.toISOString(),
      })),
      payoutAccount: store.paymentAccount
        ? {
            provider: store.paymentAccount.provider,
            status: store.paymentAccount.status,
            chargesEnabled: store.paymentAccount.chargesEnabled,
            payoutsEnabled: store.paymentAccount.payoutsEnabled,
          }
        : null,
      members: store.members.map((m) => ({
        userId: m.userId,
        email: m.user.email,
        name: m.user.name,
        role: m.role,
        joinedAt: m.createdAt.toISOString(),
      })),
      counts: { products, customers, orders, paidOrders, reviews },
      salesAllTime: salesAll.map((g) => ({ currency: g.currency, amount: g._sum.total ?? 0 })),
      sales30d: sales30.map((g) => ({ currency: g.currency, amount: g._sum.total ?? 0 })),
      refundedAllTime: [...refundTotals].map(([currency, amount]) => ({ currency, amount })),
      recentOrders: recent.map((o) => ({
        id: o.id,
        number: o.number,
        total: o.total,
        currency: o.currency,
        status: o.status,
        financialStatus: o.financialStatus,
        paymentProvider: o.paymentProvider,
        test: isTestProvider(o.paymentProvider),
        createdAt: o.createdAt.toISOString(),
      })),
      invoices: invoices.map((i) => ({
        id: i.id,
        planName: i.planName,
        amount: i.amount,
        currency: i.currency,
        status: i.status,
        periodStart: i.periodStart.toISOString(),
        periodEnd: i.periodEnd.toISOString(),
        createdAt: i.createdAt.toISOString(),
      })),
      templatePurchases: templates.map((t) => ({
        id: t.id,
        styleLabel: t.styleLabel,
        amount: t.amount,
        currency: t.currency,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        paidAt: t.paidAt?.toISOString() ?? null,
      })),
      audit: audit.map((a) => ({
        action: a.action,
        actorEmail: actors.find((x) => x.id === a.actorUserId)?.email ?? null,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }

  async userDetail(userId: string): Promise<PlatformUserDetail> {
    const user = await this.db.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          include: {
            store: {
              select: {
                id: true,
                name: true,
                subdomain: true,
                status: true,
                subscription: { select: { status: true, plan: { select: { name: true } } } },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        sessions: {
          where: { expiresAt: { gt: new Date() } },
          orderBy: { lastUsedAt: 'desc' },
          take: 10,
        },
        _count: { select: { apiTokens: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found.');
    const last = await this.db.session.findFirst({
      where: { userId },
      orderBy: { lastUsedAt: 'desc' },
      select: { lastUsedAt: true },
    });
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      platformRole: user.platformRole,
      disabled: user.disabledAt !== null,
      emailVerified: user.emailVerifiedAt !== null,
      twoFactorEnabled: user.totpEnabledAt !== null,
      lockedUntil:
        user.lockedUntil && user.lockedUntil > new Date() ? user.lockedUntil.toISOString() : null,
      failedLoginCount: user.failedLoginCount,
      createdAt: user.createdAt.toISOString(),
      lastActiveAt: last?.lastUsedAt.toISOString() ?? null,
      stores: user.memberships.map((m) => ({
        id: m.store.id,
        name: m.store.name,
        subdomain: m.store.subdomain,
        role: m.role,
        status: m.store.status,
        plan: m.store.subscription?.plan.name ?? '—',
        subscriptionStatus: m.store.subscription?.status ?? 'TRIALING',
      })),
      sessions: user.sessions.map((s) => ({
        createdAt: s.createdAt.toISOString(),
        lastUsedAt: s.lastUsedAt.toISOString(),
        expiresAt: s.expiresAt.toISOString(),
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
      })),
      apiTokens: user._count.apiTokens,
    };
  }

  async payments(query: z.output<typeof platformPaymentQuerySchema>): Promise<PlatformPaymentPage> {
    const skip = (query.page - 1) * query.pageSize;
    const take = query.pageSize;
    const q = query.q?.toLowerCase();
    const storeIds = q
      ? (
          await this.db.store.findMany({
            where: {
              OR: [{ name: { contains: q, mode: 'insensitive' } }, { subdomain: { contains: q } }],
            },
            select: { id: true },
          })
        ).map((s) => s.id)
      : undefined;
    const byStore = storeIds ? { storeId: { in: storeIds } } : {};

    let items: PlatformPayment[];
    let total: number;
    if (query.kind === 'subscriptions') {
      const status = (['OPEN', 'PAID', 'VOID'] as const).find((x) => x === query.status);
      const where: Prisma.PlatformInvoiceWhereInput = { ...byStore, ...(status ? { status } : {}) };
      const [rows, count] = await Promise.all([
        this.db.platformInvoice.findMany({
          where,
          include: { subscription: { select: { provider: true } } },
          orderBy: { createdAt: 'desc' },
          skip,
          take,
        }),
        this.db.platformInvoice.count({ where }),
      ]);
      const stores = await this.storeRefs(rows.map((r) => r.storeId));
      total = count;
      items = rows.map((r) => ({
        id: r.id,
        kind: 'subscriptions',
        store: stores.get(r.storeId) ?? null,
        description: `${r.planName} · ${r.periodStart.toISOString().slice(0, 10)} to ${r.periodEnd.toISOString().slice(0, 10)}`,
        amount: r.amount,
        currency: r.currency,
        status: r.status,
        provider: r.subscription?.provider ?? null,
        providerRef: r.providerRef,
        fee: 0,
        refunded: 0,
        createdAt: r.createdAt.toISOString(),
      }));
    } else if (query.kind === 'templates') {
      const where: Prisma.TemplatePurchaseWhereInput = {
        ...byStore,
        ...(query.status ? { status: query.status.toUpperCase() } : {}),
      };
      const [rows, count] = await Promise.all([
        this.db.templatePurchase.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
        this.db.templatePurchase.count({ where }),
      ]);
      const stores = await this.storeRefs(rows.map((r) => r.storeId));
      total = count;
      items = rows.map((r) => ({
        id: r.id,
        kind: 'templates',
        store: stores.get(r.storeId) ?? null,
        description: `Premium template: ${r.styleLabel}${r.provider === 'mock' ? ' (test)' : ''}`,
        amount: r.amount,
        currency: r.currency,
        status: r.status,
        provider: r.provider,
        providerRef: r.providerPaymentId ?? r.providerOrderId,
        fee: 0,
        refunded: 0,
        createdAt: r.createdAt.toISOString(),
      }));
    } else {
      const status = (['PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED'] as const).find(
        (x) => x === query.status,
      );
      const where: Prisma.PaymentWhereInput = { ...byStore, ...(status ? { status } : {}) };
      const [rows, count] = await Promise.all([
        this.db.payment.findMany({
          where,
          include: {
            order: { select: { number: true } },
            refunds: { where: { status: 'SUCCEEDED' }, select: { amount: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take,
        }),
        this.db.payment.count({ where }),
      ]);
      const stores = await this.storeRefs(rows.map((r) => r.storeId));
      total = count;
      items = rows.map((r) => ({
        id: r.id,
        kind: 'sales',
        store: stores.get(r.storeId) ?? null,
        description: `Order #${r.order.number}${isTestProvider(r.provider) ? ' (test)' : ''}`,
        amount: r.amount,
        currency: r.currency,
        status: r.status,
        provider: r.provider,
        providerRef: r.providerPaymentId ?? r.providerRef,
        fee: r.applicationFee,
        refunded: r.refunds.reduce((sum, x) => sum + x.amount, 0),
        createdAt: r.createdAt.toISOString(),
      }));
    }
    return {
      items,
      page: query.page,
      pageSize: query.pageSize,
      total,
      summary: await this.paymentSummary(),
    };
  }

  private async paymentSummary(): Promise<PlatformPaymentPage['summary']> {
    const since = addDays(new Date(), -30);
    const [inv, inv30, tpl, tpl30, sales, sales30, refunds, subs, templates, salesCount] =
      await Promise.all([
        this.db.platformInvoice.groupBy({
          by: ['currency'],
          where: { status: 'PAID' },
          _sum: { amount: true },
        }),
        this.db.platformInvoice.groupBy({
          by: ['currency'],
          where: { status: 'PAID', createdAt: { gte: since } },
          _sum: { amount: true },
        }),
        this.db.templatePurchase.groupBy({
          by: ['currency'],
          where: { status: 'PAID', provider: { not: 'mock' } },
          _sum: { amount: true },
        }),
        this.db.templatePurchase.groupBy({
          by: ['currency'],
          where: { status: 'PAID', paidAt: { gte: since }, provider: { not: 'mock' } },
          _sum: { amount: true },
        }),
        this.db.payment.groupBy({
          by: ['currency'],
          where: { status: 'SUCCEEDED', ...LIVE_PROVIDER },
          _sum: { amount: true },
        }),
        this.db.payment.groupBy({
          by: ['currency'],
          where: { status: 'SUCCEEDED', createdAt: { gte: since }, ...LIVE_PROVIDER },
          _sum: { amount: true },
        }),
        this.db.refund.findMany({
          where: { status: 'SUCCEEDED', payment: LIVE_PROVIDER },
          select: { amount: true, payment: { select: { currency: true } } },
        }),
        this.db.platformInvoice.count(),
        this.db.templatePurchase.count(),
        this.db.payment.count(),
      ]);
    const merge = (...lists: { currency: string; _sum: { amount: number | null } }[][]) => {
      const totals = new Map<string, number>();
      for (const list of lists)
        for (const g of list)
          totals.set(g.currency, (totals.get(g.currency) ?? 0) + (g._sum.amount ?? 0));
      return [...totals].map(([currency, amount]) => ({ currency, amount }));
    };
    const refundTotals = new Map<string, number>();
    for (const r of refunds)
      refundTotals.set(r.payment.currency, (refundTotals.get(r.payment.currency) ?? 0) + r.amount);
    return {
      platformRevenueAllTime: merge(inv, tpl),
      platformRevenue30d: merge(inv30, tpl30),
      salesAllTime: merge(sales),
      sales30d: merge(sales30),
      refundsAllTime: [...refundTotals].map(([currency, amount]) => ({ currency, amount })),
      counts: { subscriptions: subs, templates, sales: salesCount },
    };
  }

  private async storeRefs(ids: string[]) {
    const rows = await this.db.store.findMany({
      where: { id: { in: [...new Set(ids)] } },
      select: { id: true, name: true, subdomain: true },
    });
    return new Map(rows.map((s) => [s.id, s]));
  }

  async setStoreStatus(
    storeId: string,
    suspend: boolean,
    reason: string | null,
    actor: AuthUser,
    meta: RequestMeta,
  ) {
    const store = await this.db.store.findUnique({ where: { id: storeId } });
    if (!store) throw new NotFoundException('Store not found.');
    await this.db.store.update({
      where: { id: storeId },
      data: { status: suspend ? 'SUSPENDED' : 'ACTIVE', suspendedReason: suspend ? reason : null },
    });
    this.resolver.invalidate();
    await this.log(
      actor,
      suspend ? 'store.suspended' : 'store.reactivated',
      'store',
      storeId,
      meta,
      { reason },
    );
  }

  async setStorePlan(
    storeId: string,
    input: z.output<typeof setStorePlanInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ) {
    const plan = await this.db.plan.findUnique({ where: { id: input.planId } });
    if (!plan) throw new NotFoundException('Plan not found.');
    const store = await this.db.store.findUnique({ where: { id: storeId } });
    if (!store) throw new NotFoundException('Store not found.');
    const subscription = await this.plans.subscriptionFor(storeId, this.db);
    const now = new Date();
    const updated = await this.db.subscription.update({
      where: { id: subscription.id },
      data: {
        planId: plan.id,
        status: input.status,
        currentPeriodStart: now,
        // A comp has no billing behind it: it runs until an operator changes it.
        currentPeriodEnd: addDays(
          now,
          input.status === 'ACTIVE' ? 36_500 : this.plans.periodDays(),
        ),
        trialEndsAt: input.status === 'TRIALING' ? addDays(now, this.plans.periodDays()) : null,
        pendingPlanId: null,
        graceEndsAt: null,
        cancelAtPeriodEnd: false,
        providerRef: null,
        providerPhase: null,
        provider: 'manual',
      },
    });
    await this.db.store.update({
      where: { id: storeId },
      data: { billingLocked: billingState(updated).locked },
    });
    this.resolver.invalidate();
    await this.log(actor, 'store.plan_set', 'store', storeId, meta, {
      plan: plan.code,
      status: input.status,
    });
  }

  async listPlans(): Promise<PlanDto[]> {
    return (await this.plans.list(false, this.db)).map(toPlanDto);
  }

  async savePlan(
    planId: string | null,
    input: z.output<typeof planInputSchema>,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<PlanDto> {
    try {
      const before = planId ? await this.db.plan.findUnique({ where: { id: planId } }) : null;
      // Provider plans are immutable: a new price needs new ones (existing subscribers keep
      // theirs until they change plan).
      const priceChanged =
        before !== null &&
        (before.priceMonthly !== input.priceMonthly ||
          before.currency !== input.currency ||
          before.introPrice !== input.introPrice);
      const plan = planId
        ? await this.db.plan.update({
            where: { id: planId },
            data: { ...input, ...(priceChanged ? { providerPlans: {} } : {}) },
          })
        : await this.db.plan.create({ data: input });
      await this.log(actor, planId ? 'plan.updated' : 'plan.created', 'plan', plan.id, meta, {
        code: plan.code,
      });
      return toPlanDto(plan);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002')
          throw new ConflictException('A plan with this code already exists.');
        if (error.code === 'P2025') throw new NotFoundException('Plan not found.');
      }
      throw error;
    }
  }

  async users(
    q: string | undefined,
    page: number,
    pageSize: number,
  ): Promise<Paginated<PlatformUser>> {
    const where: Prisma.UserWhereInput = q
      ? {
          OR: [
            { email: { contains: q.toLowerCase() } },
            { name: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.db.user.findMany({
        where,
        include: { _count: { select: { memberships: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.user.count({ where }),
    ]);
    return {
      items: rows.map((u) => ({
        id: u.id,
        email: u.email,
        name: u.name,
        platformRole: u.platformRole,
        disabled: u.disabledAt !== null,
        stores: u._count.memberships,
        createdAt: u.createdAt.toISOString(),
      })),
      page,
      pageSize,
      total,
    };
  }

  async setUserDisabled(userId: string, disabled: boolean, actor: AuthUser, meta: RequestMeta) {
    if (userId === actor.id) throw new BadRequestException('You cannot disable your own account.');
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found.');
    await this.db.$transaction([
      this.db.user.update({
        where: { id: userId },
        data: { disabledAt: disabled ? new Date() : null },
      }),
      ...(disabled ? [this.db.session.deleteMany({ where: { userId } })] : []),
    ]);
    await this.log(actor, disabled ? 'user.disabled' : 'user.enabled', 'user', userId, meta);
  }

  getSettings(): Promise<PlatformSettings> {
    return this.settings.get();
  }

  async saveSettings(
    input: PlatformSettings,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<PlatformSettings> {
    const saved = await this.settings.save(input, actor.id);
    await this.log(actor, 'settings.updated', 'platform', null, meta, input);
    return saved;
  }

  async auditLog(page: number, pageSize: number): Promise<Paginated<PlatformAuditEntry>> {
    const [rows, total] = await Promise.all([
      this.db.platformAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.db.platformAuditLog.count(),
    ]);
    const actors = await this.db.user.findMany({
      where: { id: { in: [...new Set(rows.map((r) => r.actorUserId))] } },
      select: { id: true, email: true },
    });
    return {
      items: rows.map((r) => ({
        id: r.id,
        actor: actors.find((a) => a.id === r.actorUserId) ?? null,
        action: r.action,
        targetType: r.targetType,
        targetId: r.targetId,
        data: r.data ?? null,
        createdAt: r.createdAt.toISOString(),
      })),
      page,
      pageSize,
      total,
    };
  }
}
