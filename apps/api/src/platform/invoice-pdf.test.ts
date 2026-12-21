import { withPlatformGst } from '@repo/contracts';
import { describe, expect, it } from 'vitest';
import {
  financialYear,
  invoiceNumber,
  invoiceTotals,
  renderInvoicePdf,
  splitGst,
} from './invoice-pdf.js';

describe('invoice PDF', () => {
  it('numbers invoices in one series per Indian financial year', () => {
    expect(financialYear(new Date('2026-03-31T12:00:00Z'))).toBe('2025-26');
    expect(financialYear(new Date('2026-04-01T00:00:00+05:30'))).toBe('2026-27');
    expect(invoiceNumber({ number: 7, issuedAt: new Date('2026-12-08T00:00:00Z') })).toBe(
      'MES/2026-27/000007',
    );
  });

  it('splits GST-inclusive prices: CGST+SGST in the same state, IGST across states', () => {
    // Rs 799 incl. 18%: taxable 677.12, tax 121.88.
    expect(splitGst(79_900, '27ABCDE1234F1Z5', null)).toEqual({
      taxable: 67_712,
      cgst: 6_094,
      sgst: 6_094,
      igst: 0,
    });
    expect(splitGst(79_900, '27ABCDE1234F1Z5', '27')).toMatchObject({ igst: 0 });
    expect(splitGst(79_900, '27ABCDE1234F1Z5', '07')).toEqual({
      taxable: 67_712,
      cgst: 0,
      sgst: 0,
      igst: 12_188,
    });
  });

  it('gets back the exact price that GST was added to', () => {
    expect(withPlatformGst(9_900, 'INR')).toBe(11_682);
    expect(splitGst(11_682, '27ABCDE1234F1Z5', '07')).toEqual({
      taxable: 9_900,
      cgst: 0,
      sgst: 0,
      igst: 1_782,
    });
    for (let price = 100; price < 3_000; price++) {
      expect(splitGst(withPlatformGst(price, 'INR'), '27ABCDE1234F1Z5', null).taxable).toBe(price);
    }
    expect(withPlatformGst(9_900, 'USD')).toBe(9_900);
  });

  it('shows 18% GST without a GSTIN, and splits it by state with one', () => {
    const paid = { amount: 11_682, currency: 'INR' };
    expect(invoiceTotals(paid, '', '07')).toEqual({ price: 9_900, taxes: [['GST @ 18%', 1_782]] });
    expect(invoiceTotals(paid, '27ABCDE1234F1Z5', '07').taxes).toEqual([['IGST @ 18%', 1_782]]);
    expect(invoiceTotals(paid, '27ABCDE1234F1Z5', null).taxes).toEqual([
      ['CGST @ 9%', 891],
      ['SGST @ 9%', 891],
    ]);
    expect(invoiceTotals({ amount: 9_900, currency: 'USD' }, '', null)).toEqual({
      price: 9_900,
      taxes: [],
    });
  });

  it('renders a PDF, with or without a GST registration', async () => {
    const invoice = {
      number: 1,
      issuedAt: new Date('2026-12-08T12:00:00Z'),
      planName: 'Standard',
      amount: 79_900,
      currency: 'INR',
      periodStart: new Date('2026-12-08T12:00:00Z'),
      periodEnd: new Date('2027-01-07T12:00:00Z'),
      reference: 'inv_123',
    };
    const buyer = {
      storeName: 'Chai Co — Delhi',
      ownerName: 'Asha',
      ownerEmail: 'asha@example.com',
      gstin: null,
      legalName: null,
      address: null,
      stateCode: null,
      stateName: null,
    };
    for (const gstin of ['27ABCDE1234F1Z5', '']) {
      const bytes = await renderInvoicePdf(
        invoice,
        {
          legalName: 'MakeeShop Pvt Ltd',
          address: 'Pune, Maharashtra',
          gstin,
          email: 'billing@example.com',
        },
        buyer,
      );
      expect(Buffer.from(bytes.slice(0, 5)).toString('latin1')).toBe('%PDF-');
      expect(bytes.length).toBeGreaterThan(1000);
    }
  });
});
