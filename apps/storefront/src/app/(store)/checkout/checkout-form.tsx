'use client';

import {
  type CheckoutPreview,
  type CustomerAddress,
  formatMoney,
  INDIAN_STATE_OPTIONS,
  indianStateName,
  indianStateValue,
  stateForPincode,
} from '@repo/contracts';
import { useActionState, useEffect, useRef, useState, useTransition } from 'react';
import { FollowRedirect } from '@/components/follow-redirect';
import { Notice, Submit, TextField } from '@/components/form';
import { srcSetFor } from '@/lib/images';
import { placeOrderAction, previewAction } from './actions';

/** Indian states and union territories, stored by their short code (MH, KA, DL…). */
const INDIAN_STATES = INDIAN_STATE_OPTIONS;

/** A saved address's state as the checkout field holds it (Indian states by short code). */
function savedRegion(a: CustomerAddress): string {
  return a.country === 'IN' ? indianStateValue(a.region) : (a.region ?? '');
}

/** Common destinations, offered when the store ships everywhere. */
const COMMON_COUNTRIES = [
  'IN',
  'US',
  'GB',
  'AE',
  'CA',
  'AU',
  'SG',
  'DE',
  'FR',
  'JP',
  'NP',
  'BD',
  'LK',
];

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
function countryName(code: string): string {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/** The countries to offer: where the store ships, with the default one first. */
function countryOptions(shipsTo: string[] | null, first: string): [string, string][] {
  const codes = shipsTo && shipsTo.length > 0 ? shipsTo : COMMON_COUNTRIES;
  const list = [...new Set([first, ...codes])].filter((c) => /^[A-Z]{2}$/.test(c));
  const [head, ...rest] = list.map((c): [string, string] => [c, countryName(c)]);
  rest.sort((a, b) => a[1].localeCompare(b[1]));
  return head ? [head, ...rest] : rest;
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 ${
        strong ? 'pt-1 text-lg font-semibold text-zinc-900' : 'text-sm text-zinc-600'
      }`}
    >
      <dt>{label}</dt>
      <dd className={`tabular-nums ${strong ? '' : 'text-zinc-900'}`}>{value}</dd>
    </div>
  );
}

/** Step number before each checkout heading. */
function Step({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-900 text-xs font-semibold text-white tabular-nums"
    >
      {n}
    </span>
  );
}

function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4 shrink-0"
    >
      <path d="M6 11h12v10H6zM8 11V7a4 4 0 1 1 8 0v4" />
    </svg>
  );
}

export function CheckoutForm({
  initial,
  initialCountry,
  idempotencyKey,
  email,
  contact = null,
  savedAddresses = [],
}: {
  initial: CheckoutPreview;
  initialCountry: string;
  idempotencyKey: string;
  email: string | null;
  /** The signed-in shopper's name and mobile, to start a new address with. */
  contact?: { name: string; phone: string } | null;
  savedAddresses?: CustomerAddress[];
}) {
  const [state, formAction] = useActionState(placeOrderAction, undefined);
  const [preview, setPreview] = useState(initial);
  const firstSaved = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;
  const [country, setCountry] = useState(firstSaved?.country ?? initialCountry);
  const countries = countryOptions(initial.shipsTo, initialCountry);
  const [wantsCod, setWantsCod] = useState(false);
  /** The saved address in use, or null for a new one typed in. */
  const [picked, setPicked] = useState<CustomerAddress | null>(firstSaved);
  const [region, setRegion] = useState(firstSaved ? savedRegion(firstSaved) : '');
  const [postalCode, setPostalCode] = useState(firstSaved?.postalCode ?? '');
  const [shippingRateId, setShippingRateId] = useState(initial.selectedShippingRateId ?? '');
  const [discountCode, setDiscountCode] = useState('');
  const [giftCardCode, setGiftCardCode] = useState('');
  /** The gift card code the current totals were computed with (sent with the order). */
  const [appliedGiftCard, setAppliedGiftCard] = useState('');
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const money = (n: number) => formatMoney(n, preview.currency);
  // Cash when the shopper picks it, or when it is the only way this store can take the order.
  const cod = preview.cashOnDelivery && (wantsCod || !preview.acceptingPayments);
  const err = state?.fieldErrors ?? {};

  function refresh(next: {
    country?: string;
    region?: string;
    postalCode?: string;
    shippingRateId?: string;
    discountCode?: string;
    giftCardCode?: string;
  }) {
    const input = {
      country,
      region,
      postalCode,
      shippingRateId,
      discountCode,
      giftCardCode: appliedGiftCard,
      ...next,
    };
    startTransition(async () => {
      const result = await previewAction(input);
      if (result.preview) {
        setPreview(result.preview);
        setAppliedGiftCard(result.preview.giftCard ? input.giftCardCode : '');
        setShippingRateId(result.preview.selectedShippingRateId ?? '');
        setPreviewError(null);
      } else {
        setPreviewError(result.error ?? 'Could not update totals.');
      }
    });
  }

  /** Fills the address fields from a saved address (or clears them for a new one). */
  function pick(address: CustomerAddress | null) {
    setPicked(address);
    if (!address) {
      // A new address starts empty: its state and PIN come from what the shopper types.
      setRegion('');
      setPostalCode('');
      refresh({ region: '', postalCode: '' });
      return;
    }
    const nextRegion = savedRegion(address);
    setCountry(address.country);
    setRegion(nextRegion);
    setPostalCode(address.postalCode);
    refresh({ country: address.country, region: nextRegion, postalCode: address.postalCode });
  }

  // Totals for the preselected saved address (its country and state set shipping and tax).
  const pickedFirst = useRef(false);
  useEffect(() => {
    if (pickedFirst.current || !firstSaved) return;
    pickedFirst.current = true;
    refresh({
      country: firstSaved.country,
      region: savedRegion(firstSaved),
      postalCode: firstSaved.postalCode,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fill = picked ?? (contact ? { name: contact.name, phone: contact.phone } : null);

  return (
    <form
      action={formAction}
      className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-14 xl:gap-20"
    >
      <FollowRedirect to={state?.redirectTo} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="shippingRateId" value={shippingRateId} />
      <input
        type="hidden"
        name="discountCode"
        value={preview.discount?.applied ? preview.discount.code : ''}
      />
      <input type="hidden" name="giftCardCode" value={appliedGiftCard} />

      <div className="space-y-10">
        <Notice result={state} />
        <section className="space-y-5" aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="flex items-center gap-3 text-lg font-semibold">
            <Step n={1} />
            Contact
          </h2>
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={email ?? ''}
            readOnly={Boolean(email)}
            error={err.email}
          />
        </section>

        <section
          className="space-y-5 border-t border-zinc-200 pt-10"
          aria-labelledby="shipping-heading"
        >
          <h2 id="shipping-heading" className="flex items-center gap-3 text-lg font-semibold">
            <Step n={2} />
            Shipping address
          </h2>
          {savedAddresses.length > 0 ? (
            <fieldset className="space-y-2.5">
              <legend className="field-label">Deliver to</legend>
              {savedAddresses.map((a) => (
                <label
                  key={a.id}
                  className="flex cursor-pointer gap-3 rounded-[var(--field-radius)] border border-zinc-200 p-4 text-sm has-[:checked]:border-zinc-900 has-[:checked]:ring-1 has-[:checked]:ring-zinc-900"
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    value={a.id}
                    checked={picked?.id === a.id}
                    onChange={() => pick(a)}
                    className="mt-0.5 size-4 accent-[var(--store-brand)]"
                  />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 font-medium text-zinc-900">
                      {a.name}
                      {a.label ? (
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-normal text-zinc-600">
                          {a.label}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-zinc-600">
                      {[a.line1, a.line2, a.city].filter(Boolean).join(', ')}
                      {a.region
                        ? `, ${a.country === 'IN' ? indianStateName(a.region) : a.region}`
                        : ''}{' '}
                      {a.postalCode} · {a.phone}
                    </span>
                  </span>
                </label>
              ))}
              <label className="flex cursor-pointer items-center gap-3 rounded-[var(--field-radius)] border border-zinc-200 p-4 text-sm font-medium has-[:checked]:border-zinc-900 has-[:checked]:ring-1 has-[:checked]:ring-zinc-900">
                <input
                  type="radio"
                  name="savedAddress"
                  value=""
                  checked={picked === null}
                  onChange={() => pick(null)}
                  className="size-4 accent-[var(--store-brand)]"
                />
                Use a new address
              </label>
            </fieldset>
          ) : null}
          <div key={picked?.id ?? 'new'} className={picked ? 'hidden' : 'space-y-5'}>
            {countries.length === 1 ? (
              // One destination: no choice to make, just say where it ships.
              <p className="text-sm text-zinc-600">
                <input type="hidden" name="country" value={country} />
                Shipping to <span className="font-medium text-zinc-900">{countries[0]![1]}</span>
              </p>
            ) : (
              <div>
                <label htmlFor="country" className="field-label">
                  Country
                </label>
                <select
                  id="country"
                  name="country"
                  autoComplete="country"
                  value={country}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCountry(next);
                    // A typed region rarely matches the state list (and vice versa): start over.
                    if ((next === 'IN') !== (country === 'IN')) {
                      setRegion('');
                      refresh({ country: next, region: '' });
                    } else {
                      refresh({ country: next });
                    }
                  }}
                  className="field"
                >
                  {countries.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <TextField
              label="Full name"
              name="name"
              autoComplete="name"
              required
              defaultValue={fill?.name}
              error={err.name}
            />
            <TextField
              label="Address"
              name="line1"
              autoComplete="address-line1"
              required
              defaultValue={picked?.line1}
              error={err.line1}
            />
            <TextField
              label="Apartment, suite, etc. (optional)"
              name="line2"
              autoComplete="address-line2"
              defaultValue={picked?.line2 ?? undefined}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="City"
                name="city"
                autoComplete="address-level2"
                required
                defaultValue={picked?.city}
                error={err.city}
              />
              {country === 'IN' ? (
                // Indian states by code: tax rates and GST invoices need the exact state.
                <div>
                  <label htmlFor="region" className="field-label">
                    State
                  </label>
                  <select
                    id="region"
                    name="region"
                    autoComplete="address-level1"
                    required
                    value={region}
                    onChange={(e) => {
                      setRegion(e.target.value);
                      refresh({ region: e.target.value });
                    }}
                    className="field"
                  >
                    <option value="" disabled>
                      Select a state
                    </option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <TextField
                  label="State / region"
                  name="region"
                  autoComplete="address-level1"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  onBlur={() => refresh({ region })}
                />
              )}
              <TextField
                label={country === 'IN' ? 'PIN code' : 'Postal code'}
                inputMode={country === 'IN' ? 'numeric' : undefined}
                maxLength={country === 'IN' ? 6 : undefined}
                name="postalCode"
                autoComplete="postal-code"
                required
                defaultValue={picked?.postalCode}
                error={err.postalCode}
                onBlur={(e) => {
                  const typed = e.target.value.trim();
                  if (typed === postalCode) return;
                  setPostalCode(typed);
                  // An Indian PIN code tells us the state: fill it in if the shopper has not.
                  const guess =
                    country === 'IN' && !region ? indianStateValue(stateForPincode(typed)) : '';
                  if (guess) setRegion(guess);
                  refresh({ postalCode: typed, ...(guess ? { region: guess } : {}) });
                }}
              />
            </div>
            <TextField
              label={preview.phoneRequired || cod ? 'Phone' : 'Phone (optional)'}
              name="phone"
              type="tel"
              autoComplete="tel"
              required={preview.phoneRequired || cod}
              defaultValue={fill?.phone}
            />
            {contact && !picked ? (
              <label className="flex items-center gap-2.5 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  name="saveAddress"
                  defaultChecked
                  className="size-4 accent-[var(--store-brand)]"
                />
                Save this address to my account
              </label>
            ) : null}
          </div>
          {country === 'IN' ? (
            <details
              className="rounded-[var(--field-radius)] border border-zinc-200 px-4 py-3 text-sm open:pb-4"
              open={Boolean(err.buyerGstin || err.buyerLegalName)}
            >
              <summary className="cursor-pointer font-medium">
                Buying for a business? Add your GSTIN
              </summary>
              <p className="mt-2 text-xs leading-5 text-zinc-500">
                Your GSTIN and registered name go on the tax invoice so you can claim input tax
                credit.
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <TextField
                  label="GSTIN"
                  name="buyerGstin"
                  maxLength={15}
                  autoCapitalize="characters"
                  placeholder="29ABCDE1234F1Z5"
                  error={err.buyerGstin}
                />
                <TextField
                  label="Registered business name"
                  name="buyerLegalName"
                  autoComplete="organization"
                  maxLength={200}
                  error={err.buyerLegalName}
                />
              </div>
            </details>
          ) : null}
        </section>

        {preview.requiresShipping ? (
          <div className="border-t border-zinc-200 pt-10">
            <fieldset className="space-y-2.5">
              <legend className="mb-5 flex items-center gap-3 text-lg font-semibold">
                <Step n={3} />
                Shipping method
              </legend>
              {preview.shippingOptions.length === 0 ? (
                <p className="text-sm text-red-700">
                  No delivery option is available for this address yet.
                </p>
              ) : (
                preview.shippingOptions.map((option) => (
                  <label
                    key={option.id}
                    className="flex cursor-pointer items-center justify-between gap-4 rounded-[var(--field-radius)] border border-zinc-300 px-4 py-4 text-sm transition hover:border-zinc-500 has-[:checked]:border-zinc-900 has-[:checked]:bg-zinc-50 has-[:checked]:ring-1 has-[:checked]:ring-zinc-900"
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        className="size-4 accent-[var(--store-text)]"
                        name="shippingOption"
                        value={option.id}
                        checked={shippingRateId === option.id}
                        onChange={() => {
                          setShippingRateId(option.id);
                          refresh({ shippingRateId: option.id });
                        }}
                      />
                      {option.name}
                    </span>
                    <span className="font-medium tabular-nums">
                      {option.price === 0 ? 'Free' : money(option.price)}
                    </span>
                  </label>
                ))
              )}
            </fieldset>
          </div>
        ) : null}

        <div>
          <label htmlFor="note" className="field-label">
            Order note (optional)
          </label>
          <textarea id="note" name="note" rows={2} maxLength={500} className="field" />
        </div>
      </div>

      <aside
        aria-labelledby="summary-heading"
        className="panel h-fit space-y-6 p-5 sm:p-7 lg:sticky lg:top-28"
      >
        <h2 id="summary-heading" className="text-lg font-semibold">
          Order summary
        </h2>
        <ul className="space-y-4 text-sm">
          {preview.lines.map((line) => (
            <li key={line.id} className="flex items-center gap-4">
              <span className="relative size-16 shrink-0 rounded-[var(--radius-md)] border border-zinc-200 bg-zinc-100">
                {line.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={line.imageUrl}
                    srcSet={srcSetFor(line.imageUrl, line.imageRenditions)}
                    sizes="64px"
                    alt=""
                    className="h-full w-full rounded-[var(--radius-md)] object-cover"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-zinc-700 px-1 text-[0.6875rem] font-semibold text-white tabular-nums"
                >
                  {line.quantity}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words text-zinc-900">
                  {line.productTitle}
                </span>
                <span className="block text-xs text-zinc-500">
                  {line.variantTitle !== 'Default' ? `${line.variantTitle} · ` : ''}Qty{' '}
                  {line.quantity}
                </span>
                {line.properties?.length ? (
                  <span className="block text-xs text-zinc-500">
                    {line.properties.map((p) => `${p.label}: ${p.value}`).join(' · ')}
                  </span>
                ) : null}
              </span>
              <span className="tabular-nums">{money(line.lineTotal)}</span>
            </li>
          ))}
        </ul>

        <div>
          <label htmlFor="discount" className="field-label">
            Discount code
          </label>
          <div className="flex gap-2">
            <input
              id="discount"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value)}
              className="field min-w-0 flex-1 uppercase"
            />
            <button
              type="button"
              onClick={() => refresh({ discountCode })}
              className="btn btn-ghost px-4 text-sm"
              aria-label="Apply discount code"
            >
              Apply
            </button>
          </div>
          {preview.discount ? (
            <p
              className={`mt-2 text-xs ${preview.discount.applied ? 'text-emerald-700' : 'text-red-700'}`}
              role="status"
            >
              {preview.discount.applied
                ? `Code ${preview.discount.code} applied.`
                : preview.discount.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="gift-card" className="field-label">
            Gift card
          </label>
          <div className="flex gap-2">
            <input
              id="gift-card"
              value={giftCardCode}
              onChange={(e) => setGiftCardCode(e.target.value)}
              autoComplete="off"
              className="field min-w-0 flex-1 uppercase"
            />
            <button
              type="button"
              onClick={() => refresh({ giftCardCode })}
              className="btn btn-ghost px-4 text-sm"
              aria-label="Apply gift card"
            >
              Apply
            </button>
          </div>
          {preview.giftCard ? (
            <p className="mt-2 text-xs text-emerald-700" role="status">
              Gift card •••• {preview.giftCard.lastCharacters} applied
              {preview.giftCard.remaining > 0
                ? ` (${money(preview.giftCard.remaining)} left on the card after this order).`
                : '.'}
            </p>
          ) : preview.giftCardError ? (
            <p className="mt-2 text-xs text-red-700" role="status">
              {preview.giftCardError}
            </p>
          ) : null}
        </div>

        <dl
          className="space-y-2.5 border-t border-zinc-200 pt-5"
          aria-live="polite"
          aria-busy={isPending}
        >
          <Row label="Subtotal" value={money(preview.subtotal)} />
          {preview.discountTotal > 0 ? (
            <Row label="Discount" value={`−${money(preview.discountTotal)}`} />
          ) : null}
          <Row
            label="Shipping"
            value={
              preview.requiresShipping
                ? preview.shippingTotal === 0
                  ? 'Free'
                  : money(preview.shippingTotal)
                : '—'
            }
          />
          <Row
            label={preview.taxesIncluded ? 'Tax (included)' : 'Tax'}
            value={money(preview.taxTotal)}
          />
          <Row label="Total" value={money(preview.total)} strong />
          {preview.giftCard ? (
            <>
              <Row label="Gift card" value={`−${money(preview.giftCard.applied)}`} />
              <Row label="Due now" value={money(preview.amountDue)} strong />
            </>
          ) : null}
        </dl>
        {previewError ? <p className="text-xs text-red-700">{previewError}</p> : null}
        {preview.warnings.length > 0 ? (
          <p className="text-xs text-amber-800">{preview.warnings.join(' ')}</p>
        ) : null}
        {preview.amountDue === 0 ? (
          <Submit pendingLabel="Placing order…">Place order</Submit>
        ) : cod && !preview.acceptingPayments ? (
          <>
            <input type="hidden" name="paymentMethod" value="cod" />
            <Submit pendingLabel="Placing order…">Place order</Submit>
            <p className="text-center text-xs text-zinc-500">
              Pay {money(preview.amountDue)} in cash when your order is delivered.
            </p>
          </>
        ) : cod || (preview.cashOnDelivery && preview.acceptingPayments) ? (
          <>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium text-ink">
                How would you like to pay?
              </legend>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-zinc-200 p-3 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="online"
                  checked={!cod}
                  onChange={() => setWantsCod(false)}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-medium">Pay online</span>
                  <span className="block text-xs text-zinc-500">
                    Card, UPI or wallet on a secure payment page
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-zinc-200 p-3 text-sm">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={cod}
                  onChange={() => setWantsCod(true)}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-medium">Cash on delivery</span>
                  <span className="block text-xs text-zinc-500">
                    Pay {money(preview.amountDue)} when your order arrives
                  </span>
                </span>
              </label>
            </fieldset>
            <Submit pendingLabel="Placing order…">
              {cod ? 'Place order' : 'Continue to payment'}
            </Submit>
          </>
        ) : preview.acceptingPayments ? (
          <>
            <Submit pendingLabel="Placing order…">Continue to payment</Submit>
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-zinc-500">
              <LockIcon />
              You’ll complete payment on a secure payment page.
            </p>
          </>
        ) : (
          <p role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            This store isn’t accepting payments yet. Please check back soon.
          </p>
        )}
      </aside>
    </form>
  );
}
