'use client';

import type { CustomerAddress } from '@repo/contracts';
import Link from 'next/link';
import { useActionState } from 'react';
import { FollowRedirect } from '@/components/follow-redirect';
import { type FormResult, Notice, TextField } from '@/components/form';
import { saveAddressAction } from '../actions';

const STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const LABELS = ['Home', 'Work', 'Other'];

export function AddressForm({
  address,
  defaults,
}: {
  address?: CustomerAddress;
  /** Name and mobile from the profile, for a new address. */
  defaults: { name: string; phone: string };
}) {
  const [state, action] = useActionState(
    saveAddressAction.bind(null, address?.id ?? null) as (
      s: FormResult,
      f: FormData,
    ) => Promise<FormResult>,
    undefined,
  );
  const err = state?.fieldErrors ?? {};
  const v = (key: keyof CustomerAddress, fallback = '') =>
    state?.values?.[key] ?? (address?.[key] as string | null | undefined) ?? fallback;
  const country = v('country', 'IN');
  const label = v('label', 'Home');

  return (
    <form action={action} className="space-y-5" key={address?.id ?? 'new'}>
      <FollowRedirect to={state?.redirectTo} />
      <Notice result={state} />
      <fieldset>
        <legend className="field-label">Save as</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {LABELS.map((l) => (
            <label
              key={l}
              className="cursor-pointer rounded-full border border-zinc-300 px-4 py-2 text-sm has-[:checked]:border-zinc-900 has-[:checked]:bg-zinc-900 has-[:checked]:text-white"
            >
              <input
                type="radio"
                name="label"
                value={l}
                defaultChecked={label === l || (l === 'Other' && !LABELS.includes(label))}
                className="sr-only"
              />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          required
          defaultValue={v('name', defaults.name)}
          error={err.name}
        />
        <TextField
          label="Mobile number"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          placeholder="98765 43210"
          defaultValue={v('phone', defaults.phone)}
          hint="For delivery updates from the courier."
          error={err.phone}
        />
      </div>
      <TextField
        label="Flat, house no., building, street"
        name="line1"
        autoComplete="address-line1"
        required
        defaultValue={v('line1')}
        error={err.line1}
      />
      <TextField
        label="Area, landmark (optional)"
        name="line2"
        autoComplete="address-line2"
        defaultValue={v('line2')}
        error={err.line2}
      />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField
          label="City"
          name="city"
          autoComplete="address-level2"
          required
          defaultValue={v('city')}
          error={err.city}
        />
        {country === 'IN' ? (
          <div>
            <label htmlFor="addr-region" className="field-label">
              State
            </label>
            <select
              id="addr-region"
              name="region"
              required
              defaultValue={v('region')}
              autoComplete="address-level1"
              className="field"
            >
              <option value="">Choose…</option>
              {STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {err.region ? <p className="mt-1.5 text-xs text-red-700">{err.region}</p> : null}
          </div>
        ) : (
          <TextField
            label="State / region"
            name="region"
            autoComplete="address-level1"
            defaultValue={v('region')}
            error={err.region}
          />
        )}
        <TextField
          label={country === 'IN' ? 'PIN code' : 'Postal code'}
          name="postalCode"
          autoComplete="postal-code"
          inputMode={country === 'IN' ? 'numeric' : undefined}
          pattern={country === 'IN' ? '[0-9]{6}' : undefined}
          title={country === 'IN' ? 'A 6-digit PIN code' : undefined}
          required
          defaultValue={v('postalCode')}
          error={err.postalCode}
        />
      </div>
      <input type="hidden" name="country" value={country} />
      {address?.isDefault ? null : (
        <label className="flex items-center gap-2.5 text-sm text-zinc-700">
          <input type="checkbox" name="isDefault" className="size-4 accent-[var(--store-brand)]" />
          Make this my default address
        </label>
      )}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <SaveButton>{address ? 'Save address' : 'Add address'}</SaveButton>
        <Link href="/account/addresses" className="btn btn-ghost min-h-12 px-5 text-sm">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function SaveButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="submit" className="btn btn-strong min-h-12 px-6 text-sm">
      {children}
    </button>
  );
}
