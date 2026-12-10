'use client';

import { useActionState, useState } from 'react';
import type { FormResult } from '@/components/form';

/**
 * "Cancel order" with an inline second step (no browser dialog). The action is bound on the
 * server to the order it cancels.
 */
export function CancelOrder({
  action,
}: {
  action: (state: FormResult, formData: FormData) => Promise<FormResult>;
}) {
  const [asking, setAsking] = useState(false);
  const [state, formAction, pending] = useActionState(action, undefined);
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="rounded-[var(--btn-radius,0.5rem)] border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:border-zinc-900"
      >
        Cancel order
      </button>
    );
  }
  return (
    <form
      action={formAction}
      className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm"
    >
      <p className="min-w-0 flex-1 text-red-900">
        Cancel this order? This can&apos;t be undone. You won&apos;t be charged.
      </p>
      <button
        type="submit"
        disabled={pending}
        className="rounded-[var(--btn-radius,0.5rem)] bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800 disabled:opacity-60"
      >
        {pending ? 'Cancelling…' : 'Yes, cancel order'}
      </button>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="px-2 py-2 font-medium text-zinc-700 hover:underline"
      >
        Keep order
      </button>
      {state?.error ? (
        <p role="alert" className="w-full text-red-800">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
