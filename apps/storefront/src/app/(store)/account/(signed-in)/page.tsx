import type { CustomerAddress } from '@repo/contracts';
import Link from 'next/link';
import { sf } from '@/lib/api';
import { formatDate, requireAccount } from '@/lib/account';
import { AddressText } from './addresses/address-card';
import { EmptyCard, OrderList, PageHeading } from './order-list';

export const metadata = { title: 'Your account', robots: { index: false, follow: false } };

export default async function AccountOverviewPage() {
  const { account, customerToken } = await requireAccount(true);
  const addresses = await sf<CustomerAddress[]>('/customers/me/addresses', { customerToken });
  const primary = addresses.find((a) => a.isDefault) ?? addresses[0];
  const first = account.name?.trim().split(/\s+/)[0];
  const open = account.orders.filter(
    (o) => o.status !== 'CANCELLED' && o.fulfillmentStatus !== 'FULFILLED',
  ).length;

  const stats = [
    { label: 'Orders', value: account.orderCount, href: '/account/orders' },
    { label: 'On the way', value: open, href: '/account/orders' },
    { label: 'Wishlist', value: account.wishlistCount, href: '/account/wishlist' },
    { label: 'Saved addresses', value: account.addressCount, href: '/account/addresses' },
  ];

  return (
    <>
      <PageHeading
        title={first ? `Welcome back, ${first}` : 'Your account'}
        intro={`Member since ${formatDate(account.createdAt)}`}
      />

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className="block rounded-2xl border border-zinc-200 bg-page p-4 transition hover:border-zinc-400 sm:p-5"
            >
              <span className="block text-2xl font-semibold text-zinc-900 tabular-nums sm:text-3xl">
                {s.value}
              </span>
              <span className="mt-1 block text-sm text-zinc-600">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10" aria-labelledby="recent">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="recent" className="text-xl font-semibold">
            Recent orders
          </h2>
          {account.orders.length > 3 ? (
            <Link
              href="/account/orders"
              className="text-sm font-medium underline underline-offset-4"
            >
              See all
            </Link>
          ) : null}
        </div>
        {account.orders.length === 0 ? (
          <EmptyCard
            title="No orders yet"
            text="When you place an order it shows up here, with its status and invoice."
            href="/collections/all"
            cta="Start shopping"
          />
        ) : (
          <OrderList orders={account.orders.slice(0, 3)} />
        )}
      </section>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-zinc-200 bg-page p-5" aria-labelledby="addr">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="addr" className="font-semibold">
              Default address
            </h2>
            <Link
              href="/account/addresses"
              className="text-sm font-medium underline underline-offset-4"
            >
              {primary ? 'Manage' : 'Add one'}
            </Link>
          </div>
          {primary ? (
            <div className="mt-3 text-sm text-zinc-700">
              <AddressText address={primary} />
            </div>
          ) : (
            <p className="mt-3 text-sm text-zinc-600">
              Save where you want things delivered, so checkout is quicker.
            </p>
          )}
        </section>
        <section className="rounded-2xl border border-zinc-200 bg-page p-5" aria-labelledby="me">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="me" className="font-semibold">
              Your details
            </h2>
            <Link
              href="/account/profile"
              className="text-sm font-medium underline underline-offset-4"
            >
              Edit
            </Link>
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-zinc-500">Name</dt>
              <dd className="min-w-0 truncate text-zinc-900">{account.name ?? '—'}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-zinc-500">Email</dt>
              <dd className="min-w-0 truncate text-zinc-900">{account.email}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-16 shrink-0 text-zinc-500">Mobile</dt>
              <dd className="min-w-0 truncate text-zinc-900">
                {account.phone ?? (
                  <Link href="/account/profile" className="underline underline-offset-4">
                    Add your mobile number
                  </Link>
                )}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
