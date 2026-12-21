'use client';

import { useId, useState } from 'react';

/**
 * Free shipping label and packing slip maker (`/tools/shipping-label-generator`). Runs in the
 * browser; "Print" prints only the label and slip (a 4 × 6 inch label and a slip below it).
 * It has no courier barcode: couriers that need one give their own label with the AWB.
 */

interface Line {
  id: number;
  name: string;
  quantity: string;
}

const inputClass =
  'h-10 w-full rounded-lg border border-mk-line bg-mk-surface px-3 text-sm text-mk-fg placeholder:text-mk-dim focus:border-mk-accent focus:outline-none focus:ring-2 focus:ring-mk-accent/30';

function Field({
  label,
  value,
  onChange,
  placeholder,
  error,
  className = '',
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string | null;
  className?: string;
  multiline?: boolean;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium text-mk-fg">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          rows={2}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} mt-1.5 h-auto py-2`}
        />
      ) : (
        <input
          id={id}
          value={value}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} mt-1.5 ${error ? 'border-red-500' : ''}`}
        />
      )}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

interface Party {
  name: string;
  address: string;
  city: string;
  state: string;
  pin: string;
  phone: string;
}

const blank: Party = { name: '', address: '', city: '', state: '', pin: '', phone: '' };
const pinError = (pin: string) =>
  pin.trim() && !/^[1-9]\d{5}$/.test(pin.trim()) ? 'A PIN code is 6 digits.' : null;
const phoneError = (phone: string) =>
  phone.trim() && !/^(\+91[\s-]?)?[6-9]\d{4}\s?\d{5}$/.test(phone.trim())
    ? 'Enter a 10-digit Indian mobile number.'
    : null;

function PartyFields({
  legend,
  value,
  onChange,
  sample,
}: {
  legend: string;
  value: Party;
  onChange: (v: Party) => void;
  sample: Party;
}) {
  const set = (key: keyof Party) => (v: string) => onChange({ ...value, [key]: v });
  return (
    <fieldset className="grid content-start gap-4 sm:grid-cols-2">
      <legend className="mb-2 text-base font-semibold text-mk-fg">{legend}</legend>
      <Field label="Name" value={value.name} onChange={set('name')} placeholder={sample.name} />
      <Field
        label="Mobile"
        value={value.phone}
        onChange={set('phone')}
        placeholder={sample.phone}
        error={phoneError(value.phone)}
      />
      <Field
        label="Address"
        value={value.address}
        onChange={set('address')}
        placeholder={sample.address}
        className="sm:col-span-2"
        multiline
      />
      <Field label="City" value={value.city} onChange={set('city')} placeholder={sample.city} />
      <Field label="State" value={value.state} onChange={set('state')} placeholder={sample.state} />
      <Field
        label="PIN code"
        value={value.pin}
        onChange={set('pin')}
        placeholder={sample.pin}
        error={pinError(value.pin)}
      />
    </fieldset>
  );
}

const SENDER: Party = {
  name: 'Asha Handlooms',
  address: 'Shop 4, MG Road',
  city: 'Jaipur',
  state: 'Rajasthan',
  pin: '302001',
  phone: '98290 12345',
};
const RECEIVER: Party = {
  name: 'Priya Sharma',
  address: 'Flat 12B, Lake View Apartments, Andheri East',
  city: 'Mumbai',
  state: 'Maharashtra',
  pin: '400069',
  phone: '98200 54321',
};

/** Typed value, or the sample in grey so the preview never looks empty. */
function Shown({ value, sample }: { value: string; sample: string }) {
  return value.trim() ? <>{value}</> : <span className="text-zinc-400">{sample}</span>;
}

function Address({ party, sample }: { party: Party; sample: Party }) {
  const pick = (key: keyof Party) => party[key].trim() || '';
  const typed = (Object.keys(blank) as (keyof Party)[]).some((k) => pick(k));
  const p = typed ? party : sample;
  const cls = typed ? '' : 'text-zinc-400';
  return (
    <div className={cls}>
      <p className="font-bold">{p.name}</p>
      <p className="whitespace-pre-line">{p.address}</p>
      <p>
        {[p.city, p.state].filter(Boolean).join(', ')}
        {p.pin ? ` – ${p.pin}` : ''}
      </p>
      {p.phone ? <p>Mobile: {p.phone}</p> : null}
    </div>
  );
}

export function ShippingLabelGenerator() {
  const [from, setFrom] = useState<Party>(blank);
  const [to, setTo] = useState<Party>(blank);
  const [order, setOrder] = useState('');
  const [courier, setCourier] = useState('');
  const [awb, setAwb] = useState('');
  const [weight, setWeight] = useState('');
  const [payment, setPayment] = useState<'prepaid' | 'cod'>('prepaid');
  const [codAmount, setCodAmount] = useState('');
  const [slip, setSlip] = useState(true);
  const [lines, setLines] = useState<Line[]>([{ id: 1, name: '', quantity: '1' }]);
  const nextId = Math.max(0, ...lines.map((l) => l.id)) + 1;
  const items = lines.filter((l) => l.name.trim());
  const totalQty = items.reduce((n, l) => n + (Number(l.quantity) || 0), 0);

  return (
    <div className="space-y-8">
      <style>{`@media print {
  @page { margin: 10mm; }
  body * { visibility: hidden; }
  #shipping-label, #shipping-label * { visibility: visible; }
  #shipping-label { position: absolute; inset: 0 auto auto 0; padding: 0; }
}`}</style>
      <div className="grid gap-8 lg:grid-cols-2">
        <PartyFields
          legend="From (your business)"
          value={from}
          onChange={setFrom}
          sample={SENDER}
        />
        <PartyFields legend="Deliver to (customer)" value={to} onChange={setTo} sample={RECEIVER} />
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <legend className="mb-2 text-base font-semibold text-mk-fg">Parcel</legend>
        <Field label="Order number" value={order} onChange={setOrder} placeholder="1042" />
        <Field label="Weight (kg)" value={weight} onChange={setWeight} placeholder="0.5" />
        <Field label="Courier (optional)" value={courier} onChange={setCourier} />
        <Field label="AWB / tracking no. (optional)" value={awb} onChange={setAwb} />
        <div className="sm:col-span-2">
          <span className="block text-sm font-medium text-mk-fg">Payment</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-4">
            {(['prepaid', 'cod'] as const).map((p) => (
              <label key={p} className="inline-flex items-center gap-2 text-sm text-mk-fg">
                <input
                  type="radio"
                  name="label-payment"
                  checked={payment === p}
                  onChange={() => setPayment(p)}
                />
                {p === 'prepaid' ? 'Prepaid' : 'Cash on delivery'}
              </label>
            ))}
          </div>
        </div>
        {payment === 'cod' ? (
          <Field
            label="Amount to collect (₹)"
            value={codAmount}
            onChange={setCodAmount}
            placeholder="999"
          />
        ) : null}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-base font-semibold text-mk-fg">Packing slip</legend>
        <label className="inline-flex items-center gap-2 text-sm text-mk-fg">
          <input type="checkbox" checked={slip} onChange={(e) => setSlip(e.target.checked)} />
          Print a packing slip with the label
        </label>
        {slip ? (
          <div className="space-y-3">
            {lines.map((l, i) => (
              <div key={l.id} className="flex items-end gap-3">
                <Field
                  label={`Item ${i + 1}`}
                  value={l.name}
                  onChange={(v) =>
                    setLines(lines.map((x) => (x.id === l.id ? { ...x, name: v } : x)))
                  }
                  placeholder="Cotton kurti, blue, M"
                  className="flex-1"
                />
                <Field
                  label="Qty"
                  value={l.quantity}
                  onChange={(v) =>
                    setLines(lines.map((x) => (x.id === l.id ? { ...x, quantity: v } : x)))
                  }
                  className="w-20"
                />
                {lines.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => setLines(lines.filter((x) => x.id !== l.id))}
                    className="h-10 rounded-lg px-3 text-sm text-mk-muted ring-1 ring-mk-line hover:text-mk-fg"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setLines([...lines, { id: nextId, name: '', quantity: '1' }])}
              className="h-10 rounded-lg px-4 text-sm font-medium text-mk-fg ring-1 ring-mk-line hover:bg-mk-subtle"
            >
              Add an item
            </button>
          </div>
        ) : null}
      </fieldset>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-mk-fg">Preview</h2>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-10 rounded-lg bg-mk-action px-4 text-sm font-semibold text-mk-on-action hover:bg-mk-action-hover"
          >
            Print label
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl bg-white p-4 ring-1 ring-mk-line sm:p-6">
          <div id="shipping-label" className="space-y-6 font-sans text-[13px] leading-5 text-black">
            <div className="w-[4in] border-2 border-black">
              <div className="flex items-center justify-between border-b-2 border-black px-3 py-2">
                <span className="text-base font-bold">{payment === 'cod' ? 'COD' : 'PREPAID'}</span>
                {payment === 'cod' ? (
                  <span className="text-base font-bold">
                    Collect ₹<Shown value={codAmount} sample="999" />
                  </span>
                ) : (
                  <span className="text-xs">Do not collect cash</span>
                )}
              </div>
              <div className="border-b-2 border-black px-3 py-3">
                <p className="text-[11px] font-semibold tracking-wide uppercase">Deliver to</p>
                <div className="mt-1 text-[15px] leading-6">
                  <Address party={to} sample={RECEIVER} />
                </div>
              </div>
              <div className="grid grid-cols-2 border-b-2 border-black">
                <div className="border-r-2 border-black px-3 py-2">
                  <p className="text-[11px] font-semibold tracking-wide uppercase">Order</p>
                  <p className="text-lg font-bold">
                    #<Shown value={order} sample="1042" />
                  </p>
                </div>
                <div className="px-3 py-2">
                  <p className="text-[11px] font-semibold tracking-wide uppercase">Weight</p>
                  <p className="text-lg font-bold">
                    <Shown value={weight} sample="0.5" /> kg
                  </p>
                </div>
              </div>
              {courier.trim() || awb.trim() ? (
                <div className="border-b-2 border-black px-3 py-2">
                  {courier.trim() ? <p>Courier: {courier}</p> : null}
                  {awb.trim() ? <p className="font-mono font-bold">AWB: {awb}</p> : null}
                </div>
              ) : null}
              <div className="px-3 py-2 text-xs">
                <p className="font-semibold tracking-wide uppercase">From</p>
                <Address party={from} sample={SENDER} />
              </div>
            </div>

            {slip ? (
              <div className="w-[4in] border border-black p-3">
                <div className="flex items-baseline justify-between">
                  <p className="text-base font-bold">Packing slip</p>
                  <p>
                    Order #<Shown value={order} sample="1042" />
                  </p>
                </div>
                <table className="mt-2 w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-black">
                      <th className="py-1 font-semibold">Item</th>
                      <th className="w-12 py-1 text-right font-semibold">Qty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(items.length > 0
                      ? items
                      : [{ id: 0, name: 'Cotton kurti, blue, M', quantity: '1' }]
                    ).map((l) => (
                      <tr
                        key={l.id}
                        className={`border-b border-zinc-300 ${items.length ? '' : 'text-zinc-400'}`}
                      >
                        <td className="py-1">{l.name}</td>
                        <td className="py-1 text-right">{l.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {items.length > 0 ? (
                  <p className="mt-2 text-right font-semibold">Total items: {totalQty}</p>
                ) : null}
                <p className="mt-3 text-xs">
                  Thank you for shopping with <Shown value={from.name} sample={SENDER.name} />!
                </p>
              </div>
            ) : null}
          </div>
        </div>
        <p className="mt-2 text-xs text-mk-dim">
          Prints on A4 or a 4 × 6 inch label printer. If your courier needs its own label with a
          barcode, stick that one on as well. Nothing you type leaves your browser.
        </p>
      </div>
    </div>
  );
}
