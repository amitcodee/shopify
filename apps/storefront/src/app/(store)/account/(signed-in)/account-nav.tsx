'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ICONS = {
  overview: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z',
  orders: 'M21 8 12 3 3 8m18 0v8l-9 5m9-13-9 5m0 8-9-5V8m9 13v-8',
  addresses:
    'M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  wishlist: 'M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8 2.6c0 5.9-8 10.6-8 10.6Z',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5a7.5 7.5 0 0 1 15 0',
  logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10',
} as const;

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-[1.15rem] shrink-0"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

const LINKS: {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  count?: 'orders' | 'wishlist';
}[] = [
  { href: '/account', label: 'Overview', icon: 'overview' },
  { href: '/account/orders', label: 'My orders', icon: 'orders', count: 'orders' },
  { href: '/account/addresses', label: 'Addresses', icon: 'addresses' },
  { href: '/account/wishlist', label: 'Wishlist', icon: 'wishlist', count: 'wishlist' },
  { href: '/account/profile', label: 'Profile & security', icon: 'profile' },
];

export function AccountNav({ counts }: { counts: { orders: number; wishlist: number } }) {
  const path = usePathname();
  const active = (href: string) =>
    href === '/account' ? path === href : path === href || path.startsWith(`${href}/`);
  return (
    <nav aria-label="Your account" className="p-2">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col">
        {LINKS.map((l) => {
          const on = active(l.href);
          const count = l.count ? counts[l.count] : 0;
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={on ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition ${
                  on
                    ? 'bg-brand/10 text-zinc-900'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <span className={on ? 'text-brand' : 'text-zinc-400'}>
                  <Icon name={l.icon} />
                </span>
                <span className="whitespace-nowrap">{l.label}</span>
                {count > 0 ? (
                  <span className="ml-auto hidden rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 tabular-nums lg:inline">
                    {count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0 lg:mt-1 lg:border-t lg:border-zinc-200 lg:pt-1">
          <form action="/account/logout" method="post">
            <button
              type="submit"
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <span className="text-zinc-400">
                <Icon name="logout" />
              </span>
              Log out
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
