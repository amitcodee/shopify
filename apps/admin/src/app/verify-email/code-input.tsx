'use client';

import { FieldShell, useField } from '@/components/form';

/** One box for the 6-digit email code: numeric keyboard, and phones can fill it from the email. */
export function CodeInput() {
  const { id, error, value } = useField('code');
  return (
    <FieldShell id={id} label="Confirmation code" error={error}>
      <input
        id={id}
        name="code"
        required
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 \-]{6,9}"
        maxLength={9}
        placeholder="000000"
        defaultValue={value}
        aria-invalid={error ? true : undefined}
        className="h-14 w-full rounded-lg border border-slate-300 bg-white text-center font-mono text-2xl font-semibold tracking-[0.5em] text-slate-900 shadow-xs placeholder:text-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none aria-[invalid=true]:border-red-500"
      />
    </FieldShell>
  );
}
