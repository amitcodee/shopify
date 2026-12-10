import type { CustomerAddress } from '@repo/contracts';
import { MAX_CUSTOMER_ADDRESSES } from '@repo/contracts';
import Link from 'next/link';
import { sf } from '@/lib/api';
import { requireAccount } from '@/lib/account';
import { deleteAddressAction, setDefaultAddressAction } from '../actions';
import { PageHeading } from '../order-list';
import { AddressText } from './address-card';
import { AddressForm } from './address-form';

export const metadata = { title: 'Addresses', robots: { index: false, follow: false } };

export default async function AddressesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; new?: string; saved?: string }>;
}) {
  const { account, customerToken } = await requireAccount();
  const params = await searchParams;
  const addresses = await sf<CustomerAddress[]>('/customers/me/addresses', { customerToken });
  const editing = params.edit ? addresses.find((a) => a.id === params.edit) : undefined;
  const adding = (params.new !== undefined || addresses.length === 0) && !editing;
  const defaults = { name: account.name ?? '', phone: account.phone ?? '' };

  return (
    <>
      <PageHeading
        title="Addresses"
        intro="Save home, office and family addresses. Your default one is used first at checkout."
      />
      {params.saved && !editing && !adding ? (
        <p
          role="status"
          className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Address saved.
        </p>
      ) : null}

      {editing || adding ? (
        <section className="panel mb-8 p-5 sm:p-7" aria-labelledby="form-heading">
          <h2 id="form-heading" className="mb-5 text-lg font-semibold">
            {editing ? 'Edit address' : 'Add a new address'}
          </h2>
          <AddressForm address={editing} defaults={defaults} />
        </section>
      ) : null}

      <ul className="grid gap-4 md:grid-cols-2">
        {addresses.map((a) => (
          <li
            key={a.id}
            className={`flex flex-col rounded-2xl border bg-page p-5 ${
              a.isDefault ? 'border-zinc-900' : 'border-zinc-200'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                {a.label ?? 'Address'}
              </span>
              {a.isDefault ? (
                <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-white">
                  Default
                </span>
              ) : null}
            </div>
            <div className="flex-1 text-sm text-zinc-700">
              <AddressText address={a} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-100 pt-4 text-sm">
              <Link
                href={`/account/addresses?edit=${a.id}`}
                className="font-medium text-zinc-900 underline underline-offset-4"
              >
                Edit
              </Link>
              {a.isDefault ? null : (
                <form action={setDefaultAddressAction.bind(null, a.id)}>
                  <button type="submit" className="font-medium text-zinc-700 hover:text-zinc-900">
                    Set as default
                  </button>
                </form>
              )}
              <form action={deleteAddressAction.bind(null, a.id)} className="ml-auto">
                <button type="submit" className="text-red-700 hover:text-red-900">
                  Delete
                </button>
              </form>
            </div>
          </li>
        ))}
        {!adding && !editing && addresses.length < MAX_CUSTOMER_ADDRESSES ? (
          <li>
            <Link
              href="/account/addresses?new"
              className="flex h-full min-h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-300 p-5 text-sm font-medium text-zinc-700 transition hover:border-zinc-500 hover:text-zinc-900"
            >
              <span aria-hidden="true" className="text-3xl leading-none font-light">
                +
              </span>
              Add a new address
            </Link>
          </li>
        ) : null}
      </ul>
    </>
  );
}
