import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { gstRegistrationSchema } from '@repo/contracts';
import type { PrismaClient } from '@repo/db';
import { PLATFORM_DB } from '../database/database.module.js';
import { invoiceNumber, renderInvoicePdf } from './invoice-pdf.js';
import { PlatformSettingsService } from './platform-settings.service.js';

export interface InvoiceFile {
  filename: string;
  /** The PDF, base64-encoded (JSON responses and the email outbox carry it as text). */
  base64: string;
}

/** MakeeShop's invoices to stores, as PDF files. */
@Injectable()
export class PlatformInvoices {
  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    private readonly settings: PlatformSettingsService,
  ) {}

  /** The PDF of one of `storeId`'s invoices; another store's invoice is "not found". */
  async pdf(storeId: string, invoiceId: string): Promise<InvoiceFile> {
    const invoice = await this.db.platformInvoice.findFirst({
      where: { id: invoiceId, storeId, status: 'PAID' },
    });
    if (!invoice) throw new NotFoundException('Invoice not found.');
    const [settings, store] = await Promise.all([
      this.settings.get(),
      this.db.store.findUnique({
        where: { id: storeId },
        select: {
          name: true,
          gstRegistration: true,
          members: {
            where: { role: 'OWNER' },
            select: { user: { select: { name: true, email: true } } },
          },
        },
      }),
    ]);
    const owner = store?.members[0]?.user;
    const gst = gstRegistrationSchema.safeParse(store?.gstRegistration);
    const registration = gst.success ? gst.data : null;
    const issuedAt = invoice.createdAt;
    const bytes = await renderInvoicePdf(
      {
        number: invoice.number,
        issuedAt,
        planName: invoice.planName,
        amount: invoice.amount,
        currency: invoice.currency,
        periodStart: invoice.periodStart,
        periodEnd: invoice.periodEnd,
        reference: invoice.providerRef,
      },
      {
        legalName: settings.legalName,
        address: settings.registeredAddress,
        gstin: settings.gstin,
        email: settings.supportEmail,
      },
      {
        storeName: store?.name ?? 'Store',
        ownerName: owner?.name ?? '',
        ownerEmail: owner?.email ?? '',
        gstin: registration?.gstin ?? null,
        legalName: registration?.legalName ?? null,
        address: registration?.address ?? null,
        stateCode: registration?.stateCode ?? null,
        stateName: registration?.stateName ?? null,
      },
    );
    const label = invoiceNumber({ number: invoice.number, issuedAt }).replace(/\//g, '-');
    return {
      filename: `MakeeShop-invoice-${label}.pdf`,
      base64: Buffer.from(bytes).toString('base64'),
    };
  }
}
