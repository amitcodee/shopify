'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, type ReactNode, useContext, useState, useTransition } from 'react';
import { setWishlistAction } from '@/app/(store)/products/[handle]/wishlist-actions';

type Wishlist = {
  /** Null while signed out. */
  ids: ReadonlySet<string> | null;
  has: (productId: string) => boolean;
  toggle: (productId: string) => void;
  pending: boolean;
};

const WishlistContext = createContext<Wishlist | null>(null);

/** One wishlist state for the page: hearts on cards, the product page and the header agree. */
export function WishlistProvider({
  initialIds,
  children,
}: {
  initialIds: string[] | null;
  children: ReactNode;
}) {
  const [ids, setIds] = useState<Set<string> | null>(initialIds ? new Set(initialIds) : null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const path = usePathname();

  function toggle(productId: string) {
    if (!ids) {
      router.push(`/account/login?next=${encodeURIComponent(path)}`);
      return;
    }
    const save = !ids.has(productId);
    const apply = (add: boolean) =>
      setIds((current) => {
        const next = new Set(current ?? []);
        if (add) next.add(productId);
        else next.delete(productId);
        return next;
      });
    apply(save);
    start(async () => {
      try {
        const result = await setWishlistAction(productId, save);
        if ('signIn' in result) {
          apply(!save);
          router.push(`/account/login?next=${encodeURIComponent(path)}`);
        }
      } catch {
        apply(!save);
      }
    });
  }

  return (
    <WishlistContext value={{ ids, has: (id) => ids?.has(id) ?? false, toggle, pending }}>
      {children}
    </WishlistContext>
  );
}

export function useWishlist(): Wishlist {
  const value = useContext(WishlistContext);
  if (!value) {
    // Outside a store page (no provider): nothing saved, hearts send shoppers to sign in.
    return { ids: null, has: () => false, toggle: () => undefined, pending: false };
  }
  return value;
}

export function HeartIcon({
  filled,
  className = 'size-5',
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`${className} transition ${filled ? 'fill-red-600 stroke-red-600' : 'fill-none stroke-current'}`}
      strokeWidth={1.8}
      strokeLinejoin="round"
    >
      <path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8 2.6c0 5.9-8 10.6-8 10.6Z" />
    </svg>
  );
}

/** Small round heart over a product card image. */
export function CardHeart({ productId, title }: { productId: string; title: string }) {
  const wishlist = useWishlist();
  const saved = wishlist.has(productId);
  return (
    <button
      type="button"
      onClick={() => wishlist.toggle(productId)}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
      className="absolute top-2.5 right-2.5 z-10 grid size-9 place-items-center rounded-full bg-white/90 text-zinc-800 shadow-sm backdrop-blur transition hover:scale-105 hover:bg-white"
    >
      <HeartIcon filled={saved} className="size-[1.1rem]" />
    </button>
  );
}

/** Header link to the wishlist with a count badge. */
export function WishlistHeaderLink() {
  const { ids } = useWishlist();
  const count = ids?.size ?? 0;
  return (
    <a
      href="/account/wishlist"
      className="header-icon relative hidden h-10 w-10 items-center justify-center rounded-full text-zinc-800 hover:bg-zinc-100 hover:text-zinc-950 md:inline-flex"
    >
      <HeartIcon filled={false} className="size-[1.3rem]" />
      {count > 0 ? (
        <span className="absolute top-0.5 right-0.5 grid min-w-4 place-items-center rounded-full bg-zinc-900 px-1 text-[10px] leading-4 font-semibold text-white">
          {count}
        </span>
      ) : null}
      <span className="sr-only">Wishlist{count > 0 ? ` (${count})` : ''}</span>
    </a>
  );
}
