'use client';

import type { DeliveryCheck } from '@repo/contracts';
import { useEffect, useState, useTransition } from 'react';
import { checkPincodeAction } from '@/app/(store)/products/[handle]/delivery-actions';

const STORAGE_KEY = 'delivery-pincode';

const dayFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});

function inDays(days: number): string {
  return dayFormat.format(new Date(Date.now() + days * 86_400_000));
}

/** "Check delivery": PIN code in, delivery + cash on delivery + estimate out. */
export function PincodeCheck() {
  const [pin, setPin] = useState('');
  const [result, setResult] = useState<DeliveryCheck | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function check(value: string) {
    startTransition(async () => {
      setPin(value);
      const answer = await checkPincodeAction(value);
      setResult(answer.result ?? null);
      setError(answer.error ?? null);
      if (answer.result) localStorage.setItem(STORAGE_KEY, answer.result.pincode);
    });
  }

  // Remember the shopper's PIN between products.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && /^\d{6}$/.test(saved)) check(saved);
  }, []);

  return (
    <div className="mt-6 rounded-[var(--field-radius,0.5rem)] border border-zinc-200 p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(pin);
        }}
        className="flex flex-wrap items-end gap-2"
      >
        <label htmlFor="delivery-pin" className="w-full text-sm font-medium text-zinc-900">
          Check delivery
        </label>
        <input
          id="delivery-pin"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={7}
          placeholder="Enter PIN code"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/[^\d ]/g, ''))}
          className="field min-w-0 flex-1"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-[var(--field-height,2.75rem)] rounded-[var(--btn-radius,0.5rem)] border border-zinc-900 px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-900 hover:text-white disabled:opacity-60"
        >
          {pending ? 'Checking…' : 'Check'}
        </button>
      </form>
      <div aria-live="polite" className="text-sm">
        {error ? <p className="mt-2 text-red-700">{error}</p> : null}
        {result ? (
          result.delivers ? (
            <ul className="mt-3 space-y-1.5 text-zinc-700">
              <li className="flex items-start gap-2">
                <Tick ok />
                <span>
                  {result.estimate ? (
                    <>
                      Delivery by{' '}
                      <span className="font-medium text-zinc-900">
                        {result.estimate.minDays === result.estimate.maxDays
                          ? inDays(result.estimate.maxDays)
                          : `${inDays(result.estimate.minDays)} – ${inDays(result.estimate.maxDays)}`}
                      </span>
                    </>
                  ) : (
                    'Delivers to'
                  )}{' '}
                  {result.estimate ? 'to ' : ''}
                  {result.pincode}
                  {result.state ? `, ${result.state}` : ''}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Tick ok={result.cashOnDelivery} />
                {result.cashOnDelivery
                  ? 'Cash on delivery available'
                  : 'Cash on delivery not available — pay online'}
              </li>
            </ul>
          ) : (
            <p className="mt-3 flex items-start gap-2 text-zinc-700">
              <Tick ok={false} />
              Sorry, we don&apos;t deliver to {result.pincode} yet.
            </p>
          )
        ) : null}
      </div>
    </div>
  );
}

function Tick({ ok }: { ok: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`mt-0.5 size-4 shrink-0 ${ok ? 'text-emerald-600' : 'text-zinc-400'}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      {ok ? (
        <path d="m4.5 10.5 3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="m5.5 5.5 9 9m0-9-9 9" strokeLinecap="round" />
      )}
    </svg>
  );
}
