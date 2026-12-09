import { MarkSeen } from '@/components/notifications-bell';
import { formatMoney, type PlatformOrderPage } from '@repo/contracts';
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
  FINANCIAL_OPTIONS,
  FilterBar,
  FilterSelect,
  FinancialBadge,
  FulfillmentBadge,
  queryOf,
  SearchBox,
  StoreCell,
  storeOptions,
} from '../commerce-parts';

export default async function PlatformOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    storeId?: string;
    status?: string;
    financialStatus?: string;
    fulfillmentStatus?: string;
    customerId?: string;
    page?: string;
  }>;
}) {
  const { q, storeId, status, financialStatus, fulfillmentStatus, customerId, page } =
    await searchParams;
  const filters = { q, storeId, status, financialStatus, fulfillmentStatus, customerId };
  const [orders, stores] = await Promise.all([
    api<PlatformOrderPage>('/platform/orders', {
      query: { ...filters, page: Number(page) || 1 },
    }),
    storeOptions(storeId),
  ]);
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      <MarkSeen scope="platform" list="orders" />
      <PageHeader
        title="Orders"
        description="Orders across every store, read-only. Checkouts still waiting for payment are hidden unless you pick that status."
      />
      <FilterBar action="/platform/orders" active={filtered}>
        {customerId ? <input type="hidden" name="customerId" value={customerId} /> : null}
        <SearchBox defaultValue={q} placeholder="Order number or email" label="Search orders" />
        <FilterSelect
          name="storeId"
          label="All stores"
          defaultValue={storeId}
          options={stores.map((s) => ({ value: s.id, label: s.name }))}
        />
        <FilterSelect
          name="financialStatus"
          label="Any payment status"
          defaultValue={financialStatus}
          options={FINANCIAL_OPTIONS}
        />
        <FilterSelect
          name="fulfillmentStatus"
          label="Any fulfillment"
          defaultValue={fulfillmentStatus}
          options={[
            { value: 'UNFULFILLED', label: 'Unfulfilled' },
            { value: 'FULFILLED', label: 'Fulfilled' },
          ]}
        />
        <FilterSelect
          name="status"
          label="Placed orders"
          defaultValue={status}
          options={[
            { value: 'OPEN', label: 'Open' },
            { value: 'CANCELLED', label: 'Cancelled' },
            { value: 'PENDING_PAYMENT', label: 'Unpaid checkouts' },
          ]}
        />
      </FilterBar>
      <p className="mb-3 text-sm text-slate-500">
        {orders.total.toLocaleString('en-IN')} {orders.total === 1 ? 'order' : 'orders'}
        {customerId ? ' for this customer' : ''}
      </p>
      {orders.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'No orders match these filters' : 'No orders yet'}
          description={
            filtered
              ? 'Try a different search or clear the filters.'
              : 'Orders appear here as shoppers buy from any store.'
          }
        />
      ) : (
        <>
          <Table
            head={[
              'Order',
              'Store',
              'Customer',
              'Date',
              'Payment',
              'Fulfillment',
              'Items',
              'Total',
            ]}
            numeric={[6, 7]}
          >
            {orders.items.map((o) => (
              <tr key={o.id}>
                <Td>
                  <Link
                    href={`/platform/orders/${o.id}`}
                    className="font-medium whitespace-nowrap text-slate-900 hover:underline"
                  >
                    #{o.number}
                  </Link>
                  {o.status === 'CANCELLED' ? (
                    <span className="ml-2">
                      <Badge tone="red">Cancelled</Badge>
                    </span>
                  ) : o.status === 'PENDING_PAYMENT' ? (
                    <span className="ml-2">
                      <Badge>Unpaid checkout</Badge>
                    </span>
                  ) : null}
                </Td>
                <Td>
                  <StoreCell store={o.store} />
                </Td>
                <Td>
                  <span className="block max-w-56 truncate text-slate-900">
                    {o.customerName ?? o.email}
                  </span>
                  {o.customerName ? (
                    <span className="block max-w-56 truncate text-xs text-slate-500">
                      {o.email}
                    </span>
                  ) : null}
                </Td>
                <Td className="text-xs whitespace-nowrap text-slate-500">
                  {formatDateTime(o.createdAt)}
                </Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1">
                    <FinancialBadge status={o.financialStatus} />
                    {o.test ? <Badge tone="blue">Test</Badge> : null}
                  </div>
                </Td>
                <Td>
                  <FulfillmentBadge status={o.fulfillmentStatus} />
                </Td>
                <Td numeric>{o.itemCount}</Td>
                <Td numeric>{formatMoney(o.total, o.currency)}</Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={orders.page}
            pageSize={orders.pageSize}
            total={orders.total}
            hrefFor={(n) => `/platform/orders${queryOf({ ...filters, page: String(n) })}`}
          />
        </>
      )}
    </>
  );
}
