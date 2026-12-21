import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type {
  PlatformInvoicePage,
  platformInvoiceQuerySchema,
  PlatformInvoiceRow,
} from '@repo/contracts';
import type { Prisma, PrismaClient } from '@repo/db';
import type { z } from 'zod';
import { PLATFORM_DB } from '../database/database.module.js';
import { invoiceNumber, invoiceTotals } from './invoice-pdf.js';
import { isTestProvider, PlatformAdminService } from './platform-admin.service.js';
import { type InvoiceFile, PlatformInvoices } from './platform-invoices.js';

type ByStore = { storeId?: { in: string[] } };
type Paging = { skip: number; take: number };
type Rows = { items: PlatformInvoiceRow[]; total: number };

/** Invoices for platform staff: MakeeShop's own to stores, or merchants' paid orders. */
@Injectable()
export class PlatformInvoiceList {
  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    private readonly admin: PlatformAdminService,
    private readonly invoices: PlatformInvoices,
  ) {}

  async list(query: z.output<typeof platformInvoiceQuerySchema>): Promise<PlatformInvoicePage> {
    const { side, q, page, pageSize } = query;
    const matches = q
      ? await this.db.store.findMany({
          where: {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { subdomain: { contains: q.toLowerCase() } },
            ],
          },
          select: { id: true },
        })
      : null;
    const byStore: ByStore = matches ? { storeId: { in: matches.map((s) => s.id) } } : {};
    const paging = { skip: (page - 1) * pageSize, take: pageSize };
    const [{ items, total }, sum] = await Promise.all([
      side === 'platform' ? this.platform(byStore, paging) : this.merchant(byStore, paging),
      this.admin.paymentSummary(),
    ]);
    return {
      items,
      total,
      page,
      pageSize,
      revenue: {
        platformAllTime: sum.platformRevenueAllTime,
        platform30d: sum.platformRevenue30d,
        merchantAllTime: sum.salesAllTime,
        merchant30d: sum.sales30d,
      },
    };
  }

  private async platform(byStore: ByStore, paging: Paging): Promise<Rows> {
    const where: Prisma.PlatformInvoiceWhereInput = { ...byStore, status: 'PAID' };
    const [rows, total] = await Promise.all([
      this.db.platformInvoice.findMany({
        where,
        include: { subscription: { select: { provider: true } } },
        orderBy: { number: 'desc' },
        ...paging,
      }),
      this.db.platformInvoice.count({ where }),
    ]);
    const stores = await this.stores(rows.map((r) => r.storeId));
    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        number: invoiceNumber({ number: r.number, issuedAt: r.createdAt }),
        store: stores.get(r.storeId) ?? null,
        description: `${r.planName} plan`,
        amount: r.amount,
        // Same figure as the "GST" row on the PDF.
        tax: r.amount - invoiceTotals(r, '', null).price,
        currency: r.currency,
        status: r.status,
        test: r.subscription?.provider === 'mock',
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  private async merchant(byStore: ByStore, paging: Paging): Promise<Rows> {
    const where: Prisma.OrderWhereInput = {
      ...byStore,
      financialStatus: { in: ['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'] },
    };
    const [rows, total] = await Promise.all([
      this.db.order.findMany({
        where,
        select: {
          id: true,
          storeId: true,
          number: true,
          email: true,
          total: true,
          taxTotal: true,
          currency: true,
          financialStatus: true,
          paymentProvider: true,
          createdAt: true,
          invoice: { select: { number: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...paging,
      }),
      this.db.order.count({ where }),
    ]);
    const stores = await this.stores(rows.map((r) => r.storeId));
    return {
      total,
      items: rows.map((o) => ({
        id: o.id,
        number: o.invoice?.number ?? null,
        store: stores.get(o.storeId) ?? null,
        description: `Order #${o.number} · ${o.email}`,
        amount: o.total,
        tax: o.taxTotal,
        currency: o.currency,
        status: o.financialStatus,
        test: isTestProvider(o.paymentProvider),
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  private async stores(ids: string[]) {
    const rows = await this.db.store.findMany({
      where: { id: { in: [...new Set(ids)] } },
      select: { id: true, name: true, subdomain: true },
    });
    return new Map(rows.map((s) => [s.id, s]));
  }

  async pdf(invoiceId: string): Promise<InvoiceFile> {
    const invoice = await this.db.platformInvoice.findUnique({
      where: { id: invoiceId },
      select: { storeId: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found.');
    return this.invoices.pdf(invoice.storeId, invoiceId);
  }
}
