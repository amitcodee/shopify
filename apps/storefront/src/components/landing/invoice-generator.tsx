'use client';

import {
  amountInWords,
  GST_STATES,
  gstinChecksumValid,
  type OrderInvoice,
  type TaxInvoiceData,
} from '@repo/contracts';
import { TaxInvoiceDocument } from '@repo/invoice-view';
import { useId, useMemo, useState } from 'react';

/**
 * Free GST invoice generator (`/tools/gst-invoice-generator`). Runs in the browser and renders the
 * same A4 tax invoice Make E Shop stores issue; "Print / Save as PDF" prints only the invoice.
 */

const RATES = [0, 0.25, 3, 5, 18, 40];

interface Item {
  id: number;
  description: string;
  hsn: string;
  quantity: string;
  price: string;
  rate: string;
}

const inputClass =
  'h-10 w-full rounded-lg border border-mk-line bg-mk-surface px-3 text-sm text-mk-fg placeholder:text-mk-dim focus:border-mk-accent focus:outline-none focus:ring-2 focus:ring-mk-accent/30';

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  className = '',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string | null;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-mk-fg">
        {label}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} mt-1.5 ${error ? 'border-red-500' : ''}`}
      />
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-mk-dim">{hint}</p>
      ) : null}
    </div>
  );
}

/** Rupees typed by a person ("1,299.50") to paise; NaN when not a number. */
const paise = (s: string) => {
  const n = Number(s.replace(/[,₹\s]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
};

const STATES = [...GST_STATES].sort((a, b) => a.name.localeCompare(b.name));
const stateByCode = (code: string) => GST_STATES.find((s) => s.code === code) ?? null;

const todayIso = () => new Date().toISOString().slice(0, 10);

function financialYear(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  const y = d.getFullYear();
  const start = d.getMonth() >= 3 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export function GstInvoiceGenerator() {
  const [seller, setSeller] = useState({
    name: '',
    gstin: '',
    address: '',
    email: '',
  });
  const [buyer, setBuyer] = useState({ name: '', address: '', gstin: '', phone: '' });
  const [supplyState, setSupplyState] = useState('');
  const [number, setNumber] = useState('INV/2026-27/001');
  const [date, setDate] = useState(todayIso);
  const [inclusive, setInclusive] = useState(false);
  const [payment, setPayment] = useState('UPI');
  const [paid, setPaid] = useState(true);
  const [items, setItems] = useState<Item[]>([
    { id: 1, description: 'Cotton kurta', hsn: '6204', quantity: '2', price: '899', rate: '5' },
  ]);

  const gstin = seller.gstin.trim().toUpperCase();
  const gstinError =
    gstin && !(gstin.length === 15 && gstinChecksumValid(gstin))
      ? 'This GSTIN does not look right: check all 15 characters.'
      : null;
  const sellerState = gstin.length >= 2 ? stateByCode(gstin.slice(0, 2)) : null;
  const buyerGstin = buyer.gstin.trim().toUpperCase();
  const buyerGstinError =
    buyerGstin && !(buyerGstin.length === 15 && gstinChecksumValid(buyerGstin))
      ? 'This GSTIN does not look right.'
      : null;
  // A registered buyer's state is their GSTIN's; otherwise the chosen delivery state.
  const placeCode =
    supplyState ||
    (buyerGstin.length >= 2 ? buyerGstin.slice(0, 2) : '') ||
    sellerState?.code ||
    '';
  const place = stateByCode(placeCode);

  const invoice: OrderInvoice = useMemo(() => {
    const intra = !!sellerState && !!place && sellerState.code === place.code;
    const lines = items
      .map((it) => {
        const quantity = Math.max(0, Math.floor(Number(it.quantity) || 0));
        const price = paise(it.price);
        const rate = Number(it.rate) || 0;
        const rateBps = Math.round(rate * 100);
        const gross = Number.isFinite(price) ? price * quantity : 0;
        const taxableValue = inclusive ? Math.round((gross * 100) / (100 + rate)) : gross;
        const tax = inclusive ? gross - taxableValue : Math.round((taxableValue * rate) / 100);
        const cgst = intra ? Math.floor(tax / 2) : 0;
        return {
          description: it.description.trim() || 'Item',
          sku: null,
          hsCode: it.hsn.trim() || null,
          quantity,
          unitPrice: quantity ? Math.round(taxableValue / quantity) : 0,
          discount: 0,
          taxableValue,
          rateBps,
          cgst,
          sgst: intra ? tax - cgst : 0,
          igst: intra ? 0 : tax,
          total: taxableValue + tax,
        };
      })
      .filter((l) => l.quantity > 0);
    const summaryMap = new Map<string, TaxInvoiceData['summary'][number]>();
    for (const l of lines) {
      const key = `${l.hsCode ?? ''}|${l.rateBps}`;
      const row = summaryMap.get(key) ?? {
        hsCode: l.hsCode,
        rateBps: l.rateBps,
        taxableValue: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
      };
      row.taxableValue += l.taxableValue;
      row.cgst += l.cgst;
      row.sgst += l.sgst;
      row.igst += l.igst;
      summaryMap.set(key, row);
    }
    const sum = (k: 'taxableValue' | 'cgst' | 'sgst' | 'igst') =>
      lines.reduce((a, l) => a + l[k], 0);
    const total = sum('taxableValue') + sum('cgst') + sum('sgst') + sum('igst');
    const issuedAt = new Date(`${date || todayIso()}T00:00:00`).toISOString();
    return {
      id: '00000000-0000-0000-0000-000000000000',
      number: number.trim() || 'INV-001',
      financialYear: financialYear(date || todayIso()),
      issuedAt,
      creditNotes: [],
      data: {
        seller: {
          storeName: seller.name.trim() || 'Your business name',
          legalName: seller.name.trim() || 'Your business name',
          gstin: gstin || '[GSTIN]',
          address: seller.address.trim() || '[Business address]',
          stateCode: sellerState?.code ?? '--',
          stateName: sellerState?.name ?? '[state from GSTIN]',
          email: seller.email.trim() || '[email]',
        },
        buyer: {
          name: buyer.name.trim() || 'Customer name',
          email: '',
          phone: buyer.phone.trim() || null,
          address: buyer.address
            .split(/\n|,\s*/)
            .map((s) => s.trim())
            .filter(Boolean),
          gstin: buyerGstin || null,
          legalName: null,
        },
        placeOfSupply: { code: place?.code ?? null, name: place?.name ?? '[choose state]' },
        supplyType: intra ? 'intra' : 'inter',
        orderNumber: 0,
        orderDate: issuedAt,
        currency: 'INR',
        lines,
        shipping: null,
        summary: [...summaryMap.values()],
        taxableTotal: sum('taxableValue'),
        cgstTotal: sum('cgst'),
        sgstTotal: sum('sgst'),
        igstTotal: sum('igst'),
        total,
        giftCardAmount: 0,
        amountInWords: amountInWords(total, 'INR'),
        paymentMethod: payment.trim() || 'UPI',
        paid,
      },
    };
  }, [
    seller,
    gstin,
    sellerState,
    buyer,
    buyerGstin,
    place,
    number,
    date,
    inclusive,
    payment,
    paid,
    items,
  ]);

  const setItem = (id: number, patch: Partial<Item>) =>
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const addItem = () =>
    setItems((list) => [
      ...list,
      {
        id: Math.max(0, ...list.map((i) => i.id)) + 1,
        description: '',
        hsn: '',
        quantity: '1',
        price: '',
        rate: '18',
      },
    ]);

  return (
    <div className="space-y-8">
      <style>{`@media print {
  body * { visibility: hidden; }
  #gst-invoice, #gst-invoice * { visibility: visible; }
  #gst-invoice { position: absolute; inset: 0 auto auto 0; width: 100%; padding: 0; border: 0; box-shadow: none; }
}`}</style>
      <div className="grid gap-8 lg:grid-cols-2">
        <fieldset className="grid content-start gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-base font-semibold text-mk-fg">Your business</legend>
          <Field
            label="Legal or trade name"
            value={seller.name}
            onChange={(v) => setSeller({ ...seller, name: v })}
            placeholder="Asha Handlooms"
          />
          <Field
            label="GSTIN"
            value={seller.gstin}
            onChange={(v) => setSeller({ ...seller, gstin: v })}
            placeholder="08ABCDE1234F1Z5"
            error={gstinError}
            hint={
              sellerState
                ? `State: ${sellerState.name}`
                : 'Your state is read from the first two digits.'
            }
          />
          <Field
            label="Address"
            value={seller.address}
            onChange={(v) => setSeller({ ...seller, address: v })}
            placeholder="Shop 4, MG Road, Jaipur 302001"
            className="sm:col-span-2"
          />
          <Field
            label="Email"
            value={seller.email}
            onChange={(v) => setSeller({ ...seller, email: v })}
            placeholder="accounts@ashahandlooms.in"
          />
          <Field
            label="Invoice number"
            value={number}
            onChange={setNumber}
            hint="Unique and in sequence, at most 16 characters."
            error={
              number.trim().length > 16 ? 'GST invoice numbers can be at most 16 characters.' : null
            }
          />
          <div>
            <label className="block text-sm font-medium text-mk-fg" htmlFor="inv-date">
              Invoice date
            </label>
            <input
              id="inv-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputClass} mt-1.5`}
            />
          </div>
        </fieldset>
        <fieldset className="grid content-start gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-base font-semibold text-mk-fg">Customer</legend>
          <Field
            label="Name"
            value={buyer.name}
            onChange={(v) => setBuyer({ ...buyer, name: v })}
            placeholder="Ravi Kumar"
          />
          <Field
            label="Phone (optional)"
            value={buyer.phone}
            onChange={(v) => setBuyer({ ...buyer, phone: v })}
            placeholder="+91 98xxxxxx21"
          />
          <Field
            label="Address"
            value={buyer.address}
            onChange={(v) => setBuyer({ ...buyer, address: v })}
            placeholder="12 Park Street, Kolkata 700016"
            className="sm:col-span-2"
          />
          <Field
            label="Customer GSTIN (B2B, optional)"
            value={buyer.gstin}
            onChange={(v) => setBuyer({ ...buyer, gstin: v })}
            placeholder="Leave blank for consumers"
            error={buyerGstinError}
          />
          <div>
            <label className="block text-sm font-medium text-mk-fg" htmlFor="inv-pos">
              Place of supply
            </label>
            <select
              id="inv-pos"
              value={supplyState}
              onChange={(e) => setSupplyState(e.target.value)}
              className={`${inputClass} mt-1.5`}
            >
              <option value="">
                {place ? `${place.name} (auto)` : 'Choose the delivery state'}
              </option>
              {STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-mk-dim">
              {sellerState && place
                ? sellerState.code === place.code
                  ? 'Same state: CGST + SGST'
                  : 'Different state: IGST'
                : 'Where the goods are delivered.'}
            </p>
          </div>
        </fieldset>
      </div>

      <fieldset>
        <legend className="mb-3 text-base font-semibold text-mk-fg">Items</legend>
        <div className="space-y-3">
          {items.map((it, i) => (
            <div
              key={it.id}
              className="grid grid-cols-2 gap-3 rounded-xl bg-mk-subtle p-3 ring-1 ring-mk-line sm:grid-cols-[2fr_1fr_0.7fr_1fr_0.8fr_auto] sm:items-end"
            >
              <Field
                label={`Item ${i + 1}`}
                value={it.description}
                onChange={(v) => setItem(it.id, { description: v })}
                placeholder="Product or service"
                className="col-span-2 sm:col-span-1"
              />
              <Field
                label="HSN/SAC"
                value={it.hsn}
                onChange={(v) => setItem(it.id, { hsn: v })}
                placeholder="6204"
              />
              <Field
                label="Qty"
                value={it.quantity}
                onChange={(v) => setItem(it.id, { quantity: v })}
              />
              <Field
                label={inclusive ? 'Price incl. GST (₹)' : 'Price excl. GST (₹)'}
                value={it.price}
                onChange={(v) => setItem(it.id, { price: v })}
                placeholder="0"
              />
              <div>
                <label className="block text-sm font-medium text-mk-fg" htmlFor={`rate-${it.id}`}>
                  GST
                </label>
                <select
                  id={`rate-${it.id}`}
                  value={it.rate}
                  onChange={(e) => setItem(it.id, { rate: e.target.value })}
                  className={`${inputClass} mt-1.5`}
                >
                  {RATES.map((r) => (
                    <option key={r} value={String(r)}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setItems((list) => list.filter((x) => x.id !== it.id))}
                disabled={items.length === 1}
                aria-label={`Remove item ${i + 1}`}
                className="h-10 rounded-lg px-3 text-sm text-mk-muted ring-1 ring-mk-line hover:text-mk-fg disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={addItem}
            className="h-10 rounded-lg px-4 text-sm font-semibold text-mk-fg ring-1 ring-mk-line hover:bg-mk-surface-2"
          >
            + Add item
          </button>
          <label className="inline-flex items-center gap-2 text-sm text-mk-fg">
            <input
              type="checkbox"
              checked={inclusive}
              onChange={(e) => setInclusive(e.target.checked)}
            />
            Prices include GST
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-mk-fg">
            Payment
            <input
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              className={`${inputClass} w-36`}
              aria-label="Payment method"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-mk-fg">
            <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />
            Paid
          </label>
        </div>
      </fieldset>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-mk-fg">Preview</h2>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-10 rounded-lg bg-mk-action px-4 text-sm font-semibold text-mk-on-action hover:bg-mk-action-hover"
          >
            Print / Save as PDF
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl ring-1 ring-mk-line">
          <div id="gst-invoice" className="min-w-[44rem] bg-white p-6 sm:p-8">
            <TaxInvoiceDocument invoice={invoice} embedded />
          </div>
        </div>
        <p className="mt-2 text-xs text-mk-dim">
          Check rates and HSN codes with your accountant. Nothing you type leaves your browser.
        </p>
      </div>
    </div>
  );
}
