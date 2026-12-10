'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { setWishlistAction } from '@/app/(store)/products/[handle]/wishlist-actions';

/** Heart toggle on the product page; signed-out shoppers are sent to sign in first. */
export function WishlistButton({
  productId,
  handle,
  initialSaved,
}: {
  productId: string;
  handle: string;
  initialSaved: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const router = useRouter();

  function toggle() {
    const next = !saved;
    setSaved(next);
    setError(false);
    start(async () => {
      try {
        const result = await setWishlistAction(productId, next);
        if ('signIn' in result) {
          setSaved(!next);
          router.push(`/account/login?next=${encodeURIComponent(`/products/${handle}`)}`);
        }
      } catch {
        setSaved(!next);
        setError(true);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={saved}
      title={error ? 'Could not update your wishlist. Try again.' : undefined}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-800 transition hover:border-zinc-900 disabled:opacity-70"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className={`size-5 transition ${saved ? 'fill-red-600 stroke-red-600' : 'fill-none stroke-current'}`}
        strokeWidth={1.8}
        strokeLinejoin="round"
      >
        <path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8 2.6c0 5.9-8 10.6-8 10.6Z" />
      </svg>
      {saved ? 'Saved' : 'Save'}
      <span className="sr-only"> to wishlist</span>
    </button>
  );
}
