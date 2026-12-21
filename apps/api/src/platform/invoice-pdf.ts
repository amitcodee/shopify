import { PLATFORM_GST_PERCENT } from '@repo/contracts';
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';

/** Who issues MakeeShop's invoices (platform settings). Empty GSTIN = not GST-registered. */
export interface InvoiceSeller {
  legalName: string;
  address: string;
  gstin: string;
  email: string;
}

/** The store billed. GST details only when the store saved its GST registration. */
export interface InvoiceBuyer {
  storeName: string;
  ownerName: string;
  ownerEmail: string;
  gstin: string | null;
  legalName: string | null;
  address: string | null;
  stateCode: string | null;
  stateName: string | null;
}

export interface InvoiceData {
  number: number;
  issuedAt: Date;
  planName: string;
  /** Total paid, in minor units, GST included. */
  amount: number;
  currency: string;
  periodStart: Date;
  periodEnd: Date;
  reference: string | null;
}

/** GST rate on SaaS subscriptions. */
const GST_RATE_PERCENT = PLATFORM_GST_PERCENT;

/** India's financial year (April–March) of `date`, e.g. "2026-27". */
export function financialYear(date: Date): string {
  const ist = new Date(date.getTime() + 330 * 60_000);
  const start = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** Printed invoice number: one consecutive series, labelled with the financial year. */
export function invoiceNumber(invoice: Pick<InvoiceData, 'number' | 'issuedAt'>): string {
  return `MES/${financialYear(invoice.issuedAt)}/${String(invoice.number).padStart(6, '0')}`;
}

export interface TaxSplit {
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
}

/**
 * Splits a paid amount (GST included) back into price and tax; a price charged with GST added on
 * top comes back to the exact paisa. Inside the seller's state (or for a buyer without a GSTIN, whose
 * place of supply is the seller's state) it is CGST + SGST; across states it is IGST.
 */
export function splitGst(
  amount: number,
  sellerGstin: string,
  buyerStateCode: string | null,
): TaxSplit {
  const taxable = Math.round((amount * 100) / (100 + GST_RATE_PERCENT));
  const tax = amount - taxable;
  const interState = buyerStateCode !== null && buyerStateCode !== sellerGstin.slice(0, 2);
  if (interState) return { taxable, cgst: 0, sgst: 0, igst: tax };
  const cgst = Math.floor(tax / 2);
  return { taxable, cgst, sgst: tax - cgst, igst: 0 };
}

// Standard PDF fonts have no ₹ glyph, so amounts read "Rs. 1,234.00" (or the currency code).
function money(amount: number, currency: string): string {
  const value = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
  return currency === 'INR' ? `Rs. ${value}` : `${currency} ${value}`;
}

const day = (date: Date) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(date);

/** Keeps only characters the standard fonts can draw (WinAnsi). */
function safe(text: string): string {
  return text
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/₹/g, 'Rs.')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, '?');
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of safe(text).split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

const INK = rgb(0.06, 0.09, 0.16);
const MUTED = rgb(0.39, 0.45, 0.55);
const BRAND = rgb(0.05, 0.48, 0.25);
const RULE = rgb(0.89, 0.91, 0.94);

/**
 * The amount rows of an invoice. Rupee charges always show the price and the 18% GST; the split
 * into CGST + SGST or IGST needs the seller's GSTIN (its state), so without one it is one GST row.
 */
export function invoiceTotals(
  invoice: Pick<InvoiceData, 'amount' | 'currency'>,
  sellerGstin: string,
  buyerStateCode: string | null,
): { price: number; taxes: [label: string, amount: number][] } {
  if (invoice.currency !== 'INR') return { price: invoice.amount, taxes: [] };
  const split = splitGst(invoice.amount, sellerGstin, buyerStateCode);
  if (sellerGstin.length !== 15) {
    return {
      price: split.taxable,
      taxes: [[`GST @ ${GST_RATE_PERCENT}%`, invoice.amount - split.taxable]],
    };
  }
  return {
    price: split.taxable,
    taxes:
      split.igst > 0
        ? [[`IGST @ ${GST_RATE_PERCENT}%`, split.igst]]
        : [
            [`CGST @ ${GST_RATE_PERCENT / 2}%`, split.cgst],
            [`SGST @ ${GST_RATE_PERCENT / 2}%`, split.sgst],
          ],
  };
}

/** Renders one MakeeShop subscription invoice as an A4 PDF. */
export async function renderInvoicePdf(
  invoice: InvoiceData,
  seller: InvoiceSeller,
  buyer: InvoiceBuyer,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const number = invoiceNumber(invoice);
  pdf.setTitle(`Invoice ${number}`);
  pdf.setAuthor(seller.legalName || 'MakeeShop');
  pdf.setCreationDate(invoice.issuedAt);
  const page: PDFPage = pdf.addPage([595.28, 841.89]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const left = 48;
  const right = 595.28 - 48;
  let y = 790;

  const text = (value: string, x: number, size = 10, font = regular, color = INK) =>
    page.drawText(safe(value), { x, y, size, font, color });
  const textRight = (value: string, x: number, size = 10, font = regular, color = INK) =>
    page.drawText(safe(value), {
      x: x - font.widthOfTextAtSize(safe(value), size),
      y,
      size,
      font,
      color,
    });
  const rule = () => {
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 1, color: RULE });
  };

  const registered = seller.gstin.length === 15;
  // Header: brand and document title.
  text('MakeeShop', left, 20, bold, BRAND);
  textRight(registered ? 'TAX INVOICE' : 'INVOICE', right, 16, bold);
  y -= 18;
  textRight(
    registered ? 'Original for recipient' : 'Receipt for payment',
    right,
    9,
    regular,
    MUTED,
  );
  y -= 30;

  // Seller and invoice details.
  const sellerLines = [
    seller.legalName || 'MakeeShop',
    ...wrap(seller.address, regular, 9, 260),
    ...(registered ? [`GSTIN: ${seller.gstin}`] : []),
    seller.email,
  ].filter(Boolean);
  const detailLines: [string, string][] = [
    ['Invoice no.', number],
    ['Date', day(invoice.issuedAt)],
    ...(registered
      ? ([['Place of supply', buyer.stateName ?? 'Within the supplier state']] as [
          string,
          string,
        ][])
      : []),
    ...(invoice.reference ? ([['Payment ref.', invoice.reference]] as [string, string][]) : []),
  ];
  const top = y;
  text('From', left, 8, bold, MUTED);
  y -= 14;
  sellerLines.forEach((line, i) => {
    text(line, left, 9, i === 0 ? bold : regular);
    y -= 13;
  });
  const afterSeller = y;
  y = top;
  for (const [label, value] of detailLines) {
    text(label, 330, 9, regular, MUTED);
    textRight(value, right, 9, bold);
    y -= 14;
  }
  y = Math.min(afterSeller, y) - 14;
  rule();
  y -= 20;

  // Buyer.
  text('Bill to', left, 8, bold, MUTED);
  y -= 14;
  const buyerLines = [
    buyer.legalName ?? buyer.storeName,
    ...(buyer.legalName ? [`Store: ${buyer.storeName}`] : []),
    ...(buyer.address ? wrap(buyer.address, regular, 9, 300) : []),
    ...(buyer.gstin ? [`GSTIN: ${buyer.gstin}`] : []),
    `${buyer.ownerName} <${buyer.ownerEmail}>`,
  ];
  buyerLines.forEach((line, i) => {
    text(line, left, 9, i === 0 ? bold : regular);
    y -= 13;
  });
  y -= 16;

  // Line item.
  page.drawRectangle({
    x: left,
    y: y - 6,
    width: right - left,
    height: 22,
    color: rgb(0.95, 0.97, 0.96),
  });
  text('Description', left + 8, 9, bold);
  textRight('Amount', right - 8, 9, bold);
  y -= 30;
  text(`MakeeShop ${invoice.planName} plan subscription`, left + 8, 10, bold);
  const { price, taxes } = invoiceTotals(invoice, seller.gstin, buyer.stateCode);
  textRight(money(price, invoice.currency), right - 8, 10);
  y -= 14;
  text(
    `Service period: ${day(invoice.periodStart)} to ${day(invoice.periodEnd)}`,
    left + 8,
    9,
    regular,
    MUTED,
  );
  y -= 22;
  rule();
  y -= 18;

  // Totals.
  const totals: [string, string, boolean][] = [];
  if (taxes.length > 0) {
    totals.push([registered ? 'Taxable value' : 'Price', money(price, invoice.currency), false]);
    for (const [label, tax] of taxes) totals.push([label, money(tax, invoice.currency), false]);
  }
  totals.push(['Total paid', money(invoice.amount, invoice.currency), true]);
  for (const [label, value, strong] of totals) {
    text(label, 330, strong ? 11 : 9, strong ? bold : regular, strong ? INK : MUTED);
    textRight(value, right - 8, strong ? 11 : 9, strong ? bold : regular);
    y -= strong ? 18 : 15;
  }
  y -= 20;

  // Notes.
  const notes = [
    'Paid in full. Thank you for using MakeeShop.',
    registered
      ? 'Tax is not payable on reverse charge. This is a computer-generated invoice and needs no signature.'
      : 'This is a computer-generated receipt and needs no signature.',
    `Questions about this invoice? Write to ${seller.email}.`,
  ];
  for (const note of notes) {
    for (const line of wrap(note, regular, 8, right - left)) {
      text(line, left, 8, regular, MUTED);
      y -= 12;
    }
  }

  return pdf.save();
}
