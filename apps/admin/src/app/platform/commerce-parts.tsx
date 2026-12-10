import type { Paginated, PlatformStore, PlatformStoreRef } from '@repo/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Badge, buttonClass, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { storefrontUrlFor } from '@/lib/storefront';

/** Stores for the "Store" filter: the 100 newest (a link from a store page preselects any). */
export async function storeOptions(selected?: string): Promise<{ id: string; name: string }[]> {
  const page = await api<Paginated<PlatformStore>>('/platform/stores', {
    query: { page: 1, pageSize: 100 },
  });
  const options = page.items.map((s) => ({ id: s.id, name: s.name }));
  if (selected && !options.some((o) => o.id === selected)) {
    options.unshift({ id: selected, name: 'Selected store' });
  }
  return options;
}

/** Query string of the non-empty values, for links that keep the current filters. */
export function queryOf(values: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** A GET form of filters with Filter / Clear buttons. */
export function FilterBar({
  action,
  active,
  children,
}: {
  action: string;
  /** Whether any filter is set (shows Clear). */
  active: boolean;
  children: ReactNode;
}) {
  return (
    <form action={action} className="mb-4 flex flex-wrap items-center gap-2">
      {children}
      <button type="submit" className={buttonClass('secondary')}>
        Filter
      </button>
      {active ? (
        <Link href={action} className={buttonClass('ghost')}>
          Clear
        </Link>
      ) : null}
    </form>
  );
}

export function SearchBox({
  name = 'q',
  defaultValue,
  placeholder,
  label,
}: {
  name?: string;
  defaultValue?: string;
  placeholder: string;
  label: string;
}) {
  return (
    <>
      <label htmlFor={`filter-${name}`} className="sr-only">
        {label}
      </label>
      <input
        id={`filter-${name}`}
        name={name}
        data-page-search
        defaultValue={defaultValue}
        placeholder={placeholder}
        className={`${inputClass} w-full sm:w-64`}
      />
    </>
  );
}

export function FilterSelect({
  name,
  label,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <>
      <label htmlFor={`filter-${name}`} className="sr-only">
        {label}
      </label>
      <select
        id={`filter-${name}`}
        name={name}
        defaultValue={defaultValue ?? ''}
        className={`${inputClass} w-auto max-w-56`}
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </>
  );
}

/** The store a row belongs to: initial, name (to the store page) and its shop address. */
export function StoreCell({ store }: { store: PlatformStoreRef }) {
  const url = store.subdomain ? storefrontUrlFor(store.subdomain) : null;
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100"
      >
        {store.name.trim().charAt(0).toUpperCase() || '?'}
      </span>
      <div className="min-w-0">
        <Link
          href={`/platform/stores/${store.id}`}
          className="block max-w-44 truncate font-medium text-slate-900 hover:underline"
        >
          {store.name}
        </Link>
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="block max-w-44 truncate text-xs text-slate-500 hover:text-slate-700 hover:underline"
          >
            {new URL(url).host}
          </a>
        ) : null}
      </div>
    </div>
  );
}

const FINANCIAL: Record<string, { label: string; tone: 'green' | 'yellow' | 'gray' | 'red' }> = {
  PAID: { label: 'Paid', tone: 'green' },
  PENDING: { label: 'Payment pending', tone: 'yellow' },
  PARTIALLY_REFUNDED: { label: 'Partially refunded', tone: 'gray' },
  REFUNDED: { label: 'Refunded', tone: 'gray' },
  VOIDED: { label: 'Voided', tone: 'red' },
};

export function FinancialBadge({ status }: { status: string }) {
  const s = FINANCIAL[status] ?? { label: status.toLowerCase(), tone: 'gray' as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function FulfillmentBadge({ status }: { status: string }) {
  return status === 'FULFILLED' ? (
    <Badge tone="green">Fulfilled</Badge>
  ) : (
    <Badge tone="yellow">Unfulfilled</Badge>
  );
}

export const FINANCIAL_OPTIONS = Object.entries(FINANCIAL).map(([value, s]) => ({
  value,
  label: s.label,
}));
