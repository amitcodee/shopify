'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Shown while an online payment has not been reported yet. The gateway can take a minute to tell
 * us, so the page reloads its data on its own instead of leaving the shopper on "Awaiting payment".
 */
export function PaymentWatch() {
  const router = useRouter();
  useEffect(() => {
    let runs = 0;
    const timer = setInterval(() => {
      runs += 1;
      if (runs > 60) clearInterval(timer);
      else if (!document.hidden) router.refresh();
    }, 5000);
    return () => clearInterval(timer);
  }, [router]);
  return (
    <div
      role="status"
      className="-mt-2 mb-8 rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-zinc-800"
    >
      <p className="font-semibold">Checking your payment…</p>
      <p className="mt-1 text-sm">
        If you have just paid, this page updates by itself within a minute or two. You do not need
        to pay again.
      </p>
    </div>
  );
}
