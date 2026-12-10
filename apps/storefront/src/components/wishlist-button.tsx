'use client';

import { HeartIcon, useWishlist } from './wishlist-context';

/** Heart toggle on the product page; signed-out shoppers are sent to sign in first. */
export function WishlistButton({ productId }: { productId: string }) {
  const wishlist = useWishlist();
  const saved = wishlist.has(productId);
  return (
    <button
      type="button"
      onClick={() => wishlist.toggle(productId)}
      aria-pressed={saved}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-800 transition hover:border-zinc-900"
    >
      <HeartIcon filled={saved} />
      {saved ? 'Saved' : 'Save'}
      <span className="sr-only"> to wishlist</span>
    </button>
  );
}
