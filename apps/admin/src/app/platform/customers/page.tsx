import { MarkSeen } from '@/components/notifications-bell';
import { formatMoney, type PlatformCustomerPage } from '@repo/contracts';
import Link from 'next/link';
import {
  Badge,
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import {
  FilterBar,
  FilterSelect,
  queryOf,
  SearchBox,
  StoreCell,
  storeOptions,
} from '../commerce-parts';
import { PeopleTabs } from '../people-tabs';

const STATE = {
  account: { label: 'Has account', tone: 'green' },
  guest: { label: 'Guest', tone: 'gray' },
  disabled: { label: 'Disabled', tone: 'red' },
} as const;

export default async function PlatformCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; storeId?: string; state?: string; page?: string }>;
}) {
  const { q, storeId, state, page } = await searchParams;
  const filters = { q, storeId, state };
  const [customers, stores] = await Promise.all([
    api<PlatformCustomerPage>('/platform/customers', {
      query: { ...filters, page: Number(page) || 1 },
    }),
    storeOptions(storeId),
  ]);
  const filtered = Boolean(q || storeId || state);

  return (
    <>
      <MarkSeen scope="platform" list="customers" />
      <PageHeader
        title="Customers"
        description="Shoppers of every store, read-only. Each store's customers are separate: the same email in two stores is two customers."
      />
      <PeopleTabs active="customers" />
      <FilterBar action="/platform/customers" active={filtered}>
        <SearchBox defaultValue={q} placeholder="Email or name" label="Search customers" />
        <FilterSelect
          name="storeId"
          label="All stores"
          defaultValue={storeId}
          options={stores.map((s) => ({ value: s.id, label: s.name }))}
        />
        <FilterSelect
          name="state"
          label="Any account state"
          defaultValue={state}
          options={Object.entries(STATE).map(([value, s]) => ({ value, label: s.label }))}
        />
      </FilterBar>
      <p className="mb-3 text-sm text-slate-500">
        {customers.total.toLocaleString('en-IN')} {customers.total === 1 ? 'customer' : 'customers'}
      </p>
      {customers.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'No customers match these filters' : 'No customers yet'}
          description={
            filtered
              ? 'Try a different search or clear the filters.'
              : 'Customers appear here when shoppers sign up or check out.'
          }
        />
      ) : (
        <>
          <Table
            head={['Customer', 'Store', 'Account', 'Orders', 'Spent', 'Last order', 'Since']}
            numeric={[3, 4]}
          >
            {customers.items.map((c) => {
              const s = STATE[c.state];
              return (
                <tr key={c.id}>
                  <Td>
                    <span className="block max-w-64 truncate font-medium text-slate-900">
                      {c.name ?? c.email}
                    </span>
                    {c.name ? (
                      <span className="block max-w-64 truncate text-xs text-slate-500">
                        {c.email}
                      </span>
                    ) : null}
                    {c.phone ? (
                      <span className="block text-xs whitespace-nowrap text-slate-500">
                        {c.phone}
                      </span>
                    ) : null}
                  </Td>
                  <Td>
                    <StoreCell store={c.store} />
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      {c.acceptsMarketing ? <Badge tone="blue">Subscribed</Badge> : null}
                    </div>
                  </Td>
                  <Td numeric>
                    {c.orders ? (
                      <Link
                        href={`/platform/orders${queryOf({ customerId: c.id })}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {c.orders}
                      </Link>
                    ) : (
                      0
                    )}
                  </Td>
                  <Td numeric>{formatMoney(c.totalSpent, c.currency)}</Td>
                  <Td className="text-xs whitespace-nowrap text-slate-500">
                    {c.lastOrderAt ? formatDateTime(c.lastOrderAt) : '—'}
                  </Td>
                  <Td className="text-xs whitespace-nowrap text-slate-500">
                    {formatDateTime(c.createdAt)}
                  </Td>
                </tr>
              );
            })}
          </Table>
          <Pagination
            page={customers.page}
            pageSize={customers.pageSize}
            total={customers.total}
            hrefFor={(n) => `/platform/customers${queryOf({ ...filters, page: String(n) })}`}
          />
        </>
      )}
    </>
  );
}
