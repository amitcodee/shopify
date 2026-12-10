import type { ReactNode } from 'react';
import { requireAccount } from '@/lib/account';
import { AccountNav } from './account-nav';

/** Signed-in account pages: a sidebar (greeting + sections) beside the page. */
export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const { account } = await requireAccount();
  const name = account.name?.trim() || account.email;
  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-10">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-page">
          <div className="flex items-center gap-3 border-b border-zinc-200 bg-surface px-5 py-5">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-lg font-semibold text-brand-contrast"
            >
              {name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-zinc-500">Hello,</p>
              <p className="truncate font-semibold text-zinc-900">{name}</p>
            </div>
          </div>
          <AccountNav counts={{ orders: account.orders.length, wishlist: account.wishlistCount }} />
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
