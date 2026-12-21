'use client';

import {
  formatMoney,
  minorToDecimalString,
  parseMoney,
  type Plan,
  PLATFORM_GST_PERCENT,
  platformGst,
} from '@repo/contracts';
import { type SyntheticEvent, useState } from 'react';
import { Field, SelectField } from '@/components/form';

type PriceField = 'price' | 'priceYearly' | 'introPrice';

/** A plan's currency and prices, with the GST checkout adds and the total shown while typing. */
export function PlanPrices({ plan }: { plan: Plan | null }) {
  const saved = (minor: number | null | undefined) =>
    plan && minor != null ? minorToDecimalString(minor, plan.currency) : '';
  const defaults: Record<PriceField | 'currency', string> = {
    currency: plan?.currency ?? 'INR',
    price: plan ? saved(plan.priceMonthly) : '799',
    priceYearly: saved(plan?.priceYearly),
    introPrice: saved(plan?.introPrice),
  };
  const [typed, setTyped] = useState(defaults);

  function track(event: SyntheticEvent) {
    const input = event.target as HTMLInputElement | HTMLSelectElement;
    if (input.name in defaults) setTyped((t) => ({ ...t, [input.name]: input.value }));
  }

  function gstHint(field: PriceField, per: string, empty: string) {
    if (typed[field].trim() === '') return empty;
    if (typed.currency !== 'INR') return 'No GST is added to plans outside INR.';
    const price = parseMoney(typed[field], typed.currency);
    if (price === null) return 'Enter an amount like 99 or 99.50.';
    const gst = platformGst(price, typed.currency);
    return (
      <span aria-live="polite">
        + {formatMoney(gst, typed.currency)} GST ({PLATFORM_GST_PERCENT}%) ={' '}
        <strong className="font-semibold text-slate-900">
          {formatMoney(price + gst, typed.currency)}
        </strong>{' '}
        charged {per}
      </span>
    );
  }

  return (
    <div className="contents" onChange={track}>
      <SelectField
        name="currency"
        label="Currency"
        defaultValue={defaults.currency}
        options={[
          { value: 'INR', label: 'INR (Razorpay billing)' },
          { value: 'USD', label: 'USD' },
        ]}
      />
      <Field
        name="price"
        label="Price / month (before GST)"
        required
        inputMode="decimal"
        defaultValue={defaults.price}
        hint={gstHint('price', 'a month', 'GST is added at checkout.')}
      />
      <Field
        name="priceYearly"
        label="Price / year (before GST)"
        inputMode="decimal"
        defaultValue={defaults.priceYearly}
        hint={gstHint('priceYearly', 'once a year', 'Empty = monthly only')}
      />
      <Field
        name="introPrice"
        label="Intro price / month (before GST)"
        inputMode="decimal"
        defaultValue={defaults.introPrice}
        hint={gstHint('introPrice', 'a month', 'Empty = no intro offer')}
      />
    </div>
  );
}
