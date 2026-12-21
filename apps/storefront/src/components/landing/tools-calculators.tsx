'use client';

import { type ReactNode, useId, useState } from 'react';
import { GstInvoiceGenerator } from './invoice-generator';
import { ShippingLabelGenerator } from './shipping-label-generator';
import { UpiQrGenerator } from './upi-qr-generator';
import {
  PrivacyPolicyGenerator,
  ReturnPolicyGenerator,
  ShippingPolicyGenerator,
} from './policy-generators';
import type { ToolSlug } from './tools-data';

const inr = (n: number) =>
  Number.isFinite(n)
    ? `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : '—';
const num = (s: string) => {
  const n = Number(s.replace(/[,₹\s]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

const inputClass =
  'h-11 w-full rounded-lg border border-mk-line bg-mk-surface px-3 text-base text-mk-fg placeholder:text-mk-dim focus:border-mk-accent focus:outline-none focus:ring-2 focus:ring-mk-accent/30';

function NumberField({
  label,
  value,
  onChange,
  suffix,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-mk-fg">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} ${suffix ? 'pr-12' : ''}`}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-mk-dim">
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-1 text-xs text-mk-dim">{hint}</p> : null}
    </div>
  );
}

function Toggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-mk-fg">{label}</legend>
      <div className="mt-1.5 inline-flex flex-wrap gap-1 rounded-lg bg-mk-subtle p-1 ring-1 ring-mk-line">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              value === o.value
                ? 'bg-mk-surface text-mk-fg shadow-sm ring-1 ring-mk-line'
                : 'text-mk-muted hover:text-mk-fg'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Results({
  rows,
  note,
}: {
  rows: { label: string; value: ReactNode; strong?: boolean }[];
  note?: ReactNode;
}) {
  return (
    <div className="rounded-xl bg-mk-subtle p-5 ring-1 ring-mk-line" aria-live="polite">
      <dl className="divide-y divide-mk-line">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className={`text-sm ${r.strong ? 'font-semibold text-mk-fg' : 'text-mk-muted'}`}>
              {r.label}
            </dt>
            <dd
              className={`text-right tabular-nums ${
                r.strong ? 'text-xl font-semibold text-mk-fg' : 'text-mk-fg'
              }`}
            >
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-3 text-xs leading-5 text-mk-dim">{note}</p> : null}
    </div>
  );
}

const GST_RATES = ['0', '0.25', '3', '5', '18', '40'];

function GstCalculator() {
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [price, setPrice] = useState('1000');
  const [rate, setRate] = useState('18');
  const [place, setPlace] = useState<'intra' | 'inter'>('intra');
  const p = num(price);
  const r = num(rate);
  const base = mode === 'add' ? p : (p * 100) / (100 + r);
  const gst = mode === 'add' ? (p * r) / 100 : p - base;
  const total = base + gst;
  const valid = p >= 0 && r >= 0 && r <= 100;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <Toggle
          label="Your price is"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'add', label: 'Before GST (add GST)' },
            { value: 'remove', label: 'Including GST (remove GST)' },
          ]}
        />
        <NumberField
          label={mode === 'add' ? 'Price before GST' : 'Price including GST'}
          value={price}
          onChange={setPrice}
          suffix="₹"
        />
        <div>
          <NumberField label="GST rate" value={rate} onChange={setRate} suffix="%" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {GST_RATES.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => setRate(x)}
                aria-pressed={rate === x}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                  rate === x
                    ? 'bg-mk-fg text-mk-bg ring-mk-fg'
                    : 'text-mk-muted ring-mk-line hover:text-mk-fg'
                }`}
              >
                {x}%
              </button>
            ))}
          </div>
        </div>
        <Toggle
          label="Buyer is"
          value={place}
          onChange={setPlace}
          options={[
            { value: 'intra', label: 'In my state' },
            { value: 'inter', label: 'In another state' },
          ]}
        />
      </div>
      <Results
        rows={
          valid
            ? [
                { label: 'Price before GST', value: inr(round2(base)) },
                ...(place === 'intra'
                  ? [
                      { label: `CGST (${r / 2}%)`, value: inr(round2(gst / 2)) },
                      { label: `SGST (${r / 2}%)`, value: inr(round2(gst / 2)) },
                    ]
                  : [{ label: `IGST (${r}%)`, value: inr(round2(gst)) }]),
                { label: 'Total GST', value: inr(round2(gst)) },
                { label: 'Price including GST', value: inr(round2(total)), strong: true },
              ]
            : [{ label: 'Enter a price and a rate between 0 and 100', value: '—' }]
        }
        note="Rates since 22 September 2025 are mostly 5% and 18%, with 40% for a short list of goods. Check the rate for your HSN code."
      />
    </div>
  );
}

function MarginCalculator() {
  const [mode, setMode] = useState<'profit' | 'price'>('profit');
  const [cost, setCost] = useState('400');
  const [shipping, setShipping] = useState('70');
  const [packaging, setPackaging] = useState('20');
  const [fee, setFee] = useState('2');
  const [gstRate, setGstRate] = useState('5');
  const [price, setPrice] = useState('999');
  const [target, setTarget] = useState('40');
  const c = num(cost) + num(shipping) + num(packaging);
  const f = num(fee) / 100;
  const g = num(gstRate);
  const share = 100 / (100 + g);
  let p = num(price);
  let impossible = false;
  if (mode === 'price') {
    const m = num(target) / 100;
    const denominator = (1 - m) * share - 1.18 * f;
    impossible = !(denominator > 0) || m >= 1;
    p = impossible ? NaN : c / denominator;
  }
  const revenue = p * share;
  const gst = p - revenue;
  const gateway = p * f * 1.18;
  const profit = revenue - c - gateway;
  const margin = revenue > 0 ? (profit / revenue) * 100 : NaN;
  const pct = (n: number) => (Number.isFinite(n) ? `${n.toFixed(1)}%` : '—');
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <Toggle
          label="I want to"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'profit', label: 'Find my profit' },
            { value: 'price', label: 'Find my price' },
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField label="Product cost" value={cost} onChange={setCost} suffix="₹" />
          <NumberField
            label="Shipping per order"
            value={shipping}
            onChange={setShipping}
            suffix="₹"
          />
          <NumberField
            label="Packaging per order"
            value={packaging}
            onChange={setPackaging}
            suffix="₹"
          />
          <NumberField
            label="Gateway fee"
            value={fee}
            onChange={setFee}
            suffix="%"
            hint="0 for cash on delivery"
          />
          <NumberField
            label="GST on the product"
            value={gstRate}
            onChange={setGstRate}
            suffix="%"
          />
          {mode === 'profit' ? (
            <NumberField
              label="Selling price (incl. GST)"
              value={price}
              onChange={setPrice}
              suffix="₹"
            />
          ) : (
            <NumberField label="Margin you want" value={target} onChange={setTarget} suffix="%" />
          )}
        </div>
      </div>
      <Results
        rows={
          impossible
            ? [{ label: 'That margin is not reachable with these fees', value: '—' }]
            : [
                ...(mode === 'price'
                  ? [
                      {
                        label: 'Selling price to charge (incl. GST)',
                        value: inr(round2(p)),
                        strong: true,
                      },
                    ]
                  : []),
                { label: 'GST collected (paid to the government)', value: inr(round2(gst)) },
                { label: 'Revenue after GST', value: inr(round2(revenue)) },
                { label: 'Product, shipping and packaging', value: inr(round2(c)) },
                { label: 'Gateway fee + 18% GST', value: inr(round2(gateway)) },
                {
                  label: 'Profit per order',
                  value: inr(round2(profit)),
                  strong: mode === 'profit',
                },
                { label: 'Margin', value: pct(margin), strong: mode === 'profit' },
              ]
        }
        note="Estimates only. If you are GST-registered you may be able to claim the GST on gateway fees as input tax credit."
      />
    </div>
  );
}

const DIVISORS = ['5000', '4000', '6000'];

function VolumetricCalculator() {
  const [l, setL] = useState('30');
  const [w, setW] = useState('25');
  const [h, setH] = useState('10');
  const [actual, setActual] = useState('0.8');
  const [divisor, setDivisor] = useState('5000');
  const volumetric = (num(l) * num(w) * num(h)) / num(divisor);
  const chargeable = Math.max(volumetric, num(actual));
  const slab = Math.ceil(chargeable * 2) / 2;
  const kg = (n: number) => (Number.isFinite(n) ? `${round2(n)} kg` : '—');
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Length" value={l} onChange={setL} suffix="cm" />
          <NumberField label="Width" value={w} onChange={setW} suffix="cm" />
          <NumberField label="Height" value={h} onChange={setH} suffix="cm" />
        </div>
        <NumberField label="Actual weight" value={actual} onChange={setActual} suffix="kg" />
        <div>
          <NumberField
            label="Courier’s divisor"
            value={divisor}
            onChange={setDivisor}
            hint="On your courier’s rate card; 5,000 is common for express and air."
          />
          <div className="mt-2 flex gap-1.5">
            {DIVISORS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDivisor(d)}
                aria-pressed={divisor === d}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                  divisor === d
                    ? 'bg-mk-fg text-mk-bg ring-mk-fg'
                    : 'text-mk-muted ring-mk-line hover:text-mk-fg'
                }`}
              >
                {Number(d).toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Results
        rows={[
          { label: 'Volumetric weight', value: kg(volumetric) },
          { label: 'Actual weight', value: kg(num(actual)) },
          { label: 'Chargeable weight', value: kg(chargeable), strong: true },
          { label: 'Billed at (next 0.5 kg slab)', value: kg(slab) },
        ]}
        note={
          Number.isFinite(volumetric) && volumetric > num(actual)
            ? 'Your parcel is billed by size, not weight: a smaller box would cost less.'
            : 'Your parcel is billed by its actual weight.'
        }
      />
    </div>
  );
}

function RtoCalculator() {
  const [parcels, setParcels] = useState('200');
  const [rate, setRate] = useState('20');
  const [orderValue, setOrderValue] = useState('999');
  const [forward, setForward] = useState('70');
  const [back, setBack] = useState('70');
  const [packaging, setPackaging] = useState('20');
  const [productCost, setProductCost] = useState('400');
  const [unsellable, setUnsellable] = useState('10');
  const [codFee, setCodFee] = useState('40');
  const [gatewayFee, setGatewayFee] = useState('2');
  const n = num(parcels);
  const r = num(rate) / 100;
  const rtoParcels = n * r;
  const delivered = n - rtoParcels;
  const perRto =
    num(forward) + num(back) + num(packaging) + (num(productCost) * num(unsellable)) / 100;
  const monthly = rtoParcels * perRto;
  const perDelivered = delivered > 0 ? monthly / delivered : NaN;
  const codExtra = r * perRto + (1 - r) * num(codFee);
  const prepaidCost = (num(orderValue) * num(gatewayFee) * 1.18) / 100;
  const breakEven = codExtra - prepaidCost;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label="COD parcels dispatched a month" value={parcels} onChange={setParcels} />
        <NumberField
          label="RTO rate"
          value={rate}
          onChange={setRate}
          suffix="%"
          hint="Returned undelivered ÷ dispatched"
        />
        <NumberField
          label="Average order value"
          value={orderValue}
          onChange={setOrderValue}
          suffix="₹"
        />
        <NumberField
          label="Packaging per parcel"
          value={packaging}
          onChange={setPackaging}
          suffix="₹"
        />
        <NumberField label="Forward shipping" value={forward} onChange={setForward} suffix="₹" />
        <NumberField
          label="Return (RTO) shipping"
          value={back}
          onChange={setBack}
          suffix="₹"
          hint="From your courier’s rate card"
        />
        <NumberField
          label="Product cost"
          value={productCost}
          onChange={setProductCost}
          suffix="₹"
        />
        <NumberField
          label="Returns you cannot resell"
          value={unsellable}
          onChange={setUnsellable}
          suffix="%"
          hint="Damaged, opened or expired"
        />
        <NumberField
          label="Courier COD fee per delivered parcel"
          value={codFee}
          onChange={setCodFee}
          suffix="₹"
        />
        <NumberField
          label="Gateway fee on prepaid orders"
          value={gatewayFee}
          onChange={setGatewayFee}
          suffix="%"
        />
      </div>
      <Results
        rows={[
          {
            label: 'Parcels returned to origin',
            value: Number.isFinite(rtoParcels) ? round2(rtoParcels).toLocaleString('en-IN') : '—',
          },
          { label: 'Cost of one RTO parcel', value: inr(round2(perRto)) },
          { label: 'Monthly RTO loss', value: inr(round2(monthly)), strong: true },
          { label: 'RTO cost per delivered COD order', value: inr(round2(perDelivered)) },
          { label: 'Extra cost of a COD order (RTO + COD fee)', value: inr(round2(codExtra)) },
          { label: 'Gateway cost of a prepaid order', value: inr(round2(prepaidCost)) },
          {
            label: 'Break-even prepaid discount',
            value: breakEven > 0 ? inr(round2(breakEven)) : 'None: COD costs less here',
            strong: true,
          },
        ]}
        note="Estimates only, from the numbers you enter. Prepaid orders can still be returned after delivery, so keep any prepaid discount below the break-even."
      />
    </div>
  );
}

function DiscountCalculator() {
  const [mode, setMode] = useState<'price' | 'percent'>('price');
  const [original, setOriginal] = useState('2499');
  const [discount, setDiscount] = useState('30');
  const [extra, setExtra] = useState('0');
  const [sale, setSale] = useState('1749');
  const o = num(original);
  const finalPrice = o * (1 - num(discount) / 100) * (1 - num(extra) / 100);
  const off = mode === 'price' ? (1 - finalPrice / o) * 100 : ((o - num(sale)) / o) * 100;
  const salePrice = mode === 'price' ? finalPrice : num(sale);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5">
        <Toggle
          label="I know the"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'price', label: 'Discount % (find the price)' },
            { value: 'percent', label: 'Sale price (find % off)' },
          ]}
        />
        <NumberField
          label="Original price (MRP)"
          value={original}
          onChange={setOriginal}
          suffix="₹"
        />
        {mode === 'price' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField label="Discount" value={discount} onChange={setDiscount} suffix="%" />
            <NumberField
              label="Extra discount"
              value={extra}
              onChange={setExtra}
              suffix="%"
              hint="Applied after the first"
            />
          </div>
        ) : (
          <NumberField label="Sale price" value={sale} onChange={setSale} suffix="₹" />
        )}
      </div>
      <Results
        rows={[
          { label: 'Sale price', value: inr(round2(salePrice)), strong: mode === 'price' },
          { label: 'You save', value: inr(round2(o - salePrice)) },
          {
            label: 'Total discount',
            value: Number.isFinite(off) ? `${round2(off)}%` : '—',
            strong: mode === 'percent',
          },
        ]}
      />
    </div>
  );
}

function MarketplaceCalculator() {
  const [price, setPrice] = useState('999');
  const [gst, setGst] = useState('5');
  const [cost, setCost] = useState('400');
  const [packaging, setPackaging] = useState('20');
  const [commission, setCommission] = useState('15');
  const [fixedFee, setFixedFee] = useState('20');
  const [mpShipping, setMpShipping] = useState('70');
  const [gateway, setGateway] = useState('2');
  const [shipping, setShipping] = useState('70');
  const [ads, setAds] = useState('100');
  const [plan, setPlan] = useState('999');
  const [platformFee, setPlatformFee] = useState('0');
  const [orders, setOrders] = useState('100');
  const p = num(price);
  const revenue = (p * 100) / (100 + num(gst));
  const base = num(cost) + num(packaging);
  // Marketplace and gateway fees carry 18% GST.
  const mpFees = ((p * num(commission)) / 100 + num(fixedFee) + num(mpShipping)) * 1.18;
  const mpProfit = revenue - base - mpFees;
  const n = num(orders);
  const planPerOrder = n > 0 ? num(plan) / n : NaN;
  const siteFees = ((p * (num(gateway) + num(platformFee))) / 100) * 1.18;
  const siteCosts = siteFees + num(shipping) + num(ads) + planPerOrder;
  const siteProfit = revenue - base - siteCosts;
  const diff = siteProfit - mpProfit;
  const pct = (profit: number) =>
    Number.isFinite(profit / revenue) && revenue > 0
      ? ` (${round2((profit / revenue) * 100)}%)`
      : '';
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Selling price (incl. GST)"
            value={price}
            onChange={setPrice}
            suffix="₹"
          />
          <NumberField label="GST rate" value={gst} onChange={setGst} suffix="%" />
          <NumberField label="Product cost" value={cost} onChange={setCost} suffix="₹" />
          <NumberField
            label="Packaging per order"
            value={packaging}
            onChange={setPackaging}
            suffix="₹"
          />
        </div>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-semibold text-mk-fg">On the marketplace</legend>
          <NumberField
            label="Commission"
            value={commission}
            onChange={setCommission}
            suffix="%"
            hint="From your category's rate card"
          />
          <NumberField
            label="Fixed / closing fee"
            value={fixedFee}
            onChange={setFixedFee}
            suffix="₹"
          />
          <NumberField
            label="Shipping fee they charge you"
            value={mpShipping}
            onChange={setMpShipping}
            suffix="₹"
          />
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-semibold text-mk-fg">On your own website</legend>
          <NumberField
            label="Payment gateway fee"
            value={gateway}
            onChange={setGateway}
            suffix="%"
          />
          <NumberField
            label="Your shipping cost"
            value={shipping}
            onChange={setShipping}
            suffix="₹"
          />
          <NumberField
            label="Ad spend per order"
            value={ads}
            onChange={setAds}
            suffix="₹"
            hint="Your website brings no shoppers by itself"
          />
          <NumberField
            label="Store plan per month"
            value={plan}
            onChange={setPlan}
            suffix="₹"
            hint="What you pay, including GST"
          />
          <NumberField
            label="Store fee on each sale"
            value={platformFee}
            onChange={setPlatformFee}
            suffix="%"
            hint="If your plan takes a share of sales"
          />
          <NumberField label="Orders a month" value={orders} onChange={setOrders} />
        </fieldset>
      </div>
      <Results
        rows={[
          { label: 'Revenue after GST', value: inr(round2(revenue)) },
          { label: 'Marketplace fees (with 18% GST)', value: inr(round2(mpFees)) },
          {
            label: 'Profit per order on the marketplace',
            value: `${inr(round2(mpProfit))}${pct(mpProfit)}`,
            strong: true,
          },
          { label: 'Website costs (fees, shipping, ads, plan)', value: inr(round2(siteCosts)) },
          {
            label: 'Profit per order on your website',
            value: `${inr(round2(siteProfit))}${pct(siteProfit)}`,
            strong: true,
          },
          {
            label:
              diff >= 0
                ? 'Your website earns more per order'
                : 'The marketplace earns more per order',
            value: inr(round2(Math.abs(diff))),
          },
          {
            label: 'Difference over a month',
            value: Number.isFinite(diff * n) ? inr(round2(Math.abs(diff * n))) : '—',
            strong: true,
          },
        ]}
        note="Estimates from the numbers you enter; the defaults are examples, not any marketplace's actual rates. Marketplaces also deduct TCS and TDS, which you can usually claim back, so they are not counted as costs here."
      />
    </div>
  );
}

const CALCULATORS: Record<ToolSlug, () => ReactNode> = {
  'gst-calculator': GstCalculator,
  'profit-margin-calculator': MarginCalculator,
  'volumetric-weight-calculator': VolumetricCalculator,
  'discount-calculator': DiscountCalculator,
  'rto-cost-calculator': RtoCalculator,
  'return-policy-generator': ReturnPolicyGenerator,
  'shipping-policy-generator': ShippingPolicyGenerator,
  'privacy-policy-generator': PrivacyPolicyGenerator,
  'gst-invoice-generator': GstInvoiceGenerator,
  'upi-qr-code-generator': UpiQrGenerator,
  'marketplace-fee-calculator': MarketplaceCalculator,
  'shipping-label-generator': ShippingLabelGenerator,
};

/** The interactive calculator for a tool page. */
export function ToolCalculator({ slug }: { slug: ToolSlug }) {
  const Calculator = CALCULATORS[slug];
  return <Calculator />;
}
