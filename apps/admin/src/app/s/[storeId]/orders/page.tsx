import { MarkSeen } from '@/components/notifications-bell';
import {
  type DeliveryStatus,
  formatMoney,
  type OrderListItem,
  type Paginated,
} from '@repo/contracts';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import {
  Badge,
  buttonClass,
  ButtonLink,
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  SearchInput,
  Table,
  Td,
  ViewTabs,
} from '@/components/ui';
import { api } from '@/lib/api';
import { CodBadge, FinancialBadge, FulfillmentBadge, OrderStatusBadge } from './badges';
import { ORDER_VIEWS } from './views';
import { guide } from '@/lib/storefront';
import { OrdersNav } from './orders-nav';
import { BulkBar, OrderSelection, RowCheckbox, SelectAll } from './bulk';

const DELIVERY_BADGES: Record<DeliveryStatus, [string, 'blue' | 'yellow' | 'green' | 'red']> = {
  IN_TRANSIT: ['In transit', 'blue'],
  OUT_FOR_DELIVERY: ['Out for delivery', 'yellow'],
  DELIVERED: ['Delivered', 'green'],
  RETURNED: ['RTO', 'red'],
};

const FILTER_KEYS = ['payment', 'delivery', 'tag', 'from', 'to'] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

const VIEWS = ORDER_VIEWS;

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<
    { view?: string; q?: string; page?: string } & Partial<Record<FilterKey, string>>
  >;
}) {
  const { storeId } = await params;
  const sp = await searchParams;
  const { view = 'all', q, page } = sp;
  const filters: Partial<Record<FilterKey, string>> = {};
  for (const key of FILTER_KEYS) if (sp[key]) filters[key] = sp[key];
  const filtering = Object.keys(filters).length > 0;
  const current = VIEWS.find((v) => v.key === view) ?? VIEWS[0];
  const orders = await api<Paginated<OrderListItem>>(`/admin/stores/${storeId}/orders`, {
    query: { ...current.query, ...filters, q, page: Number(page) || 1 },
  });
  const base = `/s/${storeId}/orders`;
  const href = (overrides: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries({ view, q, ...filters, ...overrides }))
      if (v && !(k === 'view' && v === 'all')) sp.set(k, v);
    const qs = sp.toString();
    return qs ? `${base}?${qs}` : base;
  };

  return (
    <>
      <MarkSeen scope={storeId} list="orders" />
      <PageHeader
        title="Orders"
        description="Every order placed in your store. Open one to mark it shipped, refund it or print a packing slip."
        help={guide('fulfil-and-refund', 'How fulfilment and refunds work')}
        actions={
          <>
            {/* A route handler download, not a page: plain <a>, no client-side navigation. */}
            <a
              href={href({ page: undefined }).replace(base, `${base}/export`)}
              className={buttonClass('secondary', 'sm')}
              download
            >
              <Icon name="download" className="-ml-0.5 h-4 w-4" />
              Export
            </a>
            <ButtonLink href={`${base}/drafts/new`} variant="primary" size="sm">
              <Icon name="plus" className="-ml-0.5 h-4 w-4" />
              Create order
            </ButtonLink>
          </>
        }
      />
      <OrdersNav storeId={storeId} active="orders" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ViewTabs
          label="Order views"
          items={VIEWS.map((v) => ({
            label: v.label,
            href: href({ view: v.key, page: undefined }),
            active: current.key === v.key,
          }))}
        />
        <form action={base} className="w-full sm:w-auto">
          {view !== 'all' ? <input type="hidden" name="view" value={view} /> : null}
          <SearchInput
            id="order-search"
            label="Search orders"
            defaultValue={q}
            placeholder="Order #, email, name, mobile or tag"
          />
        </form>
      </div>
      <form
        action={base}
        className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-slate-200/90 bg-white p-3 text-xs shadow-card"
      >
        {view !== 'all' ? <input type="hidden" name="view" value={view} /> : null}
        {q ? <input type="hidden" name="q" value={q} /> : null}
        <label className="grid gap-1 font-medium text-slate-600">
          Payment
          <select name="payment" defaultValue={filters.payment ?? ''} className={FILTER_INPUT}>
            <option value="">Any</option>
            <option value="cod">Cash on delivery</option>
            <option value="prepaid">Prepaid</option>
          </select>
        </label>
        <label className="grid gap-1 font-medium text-slate-600">
          Delivery
          <select name="delivery" defaultValue={filters.delivery ?? ''} className={FILTER_INPUT}>
            <option value="">Any</option>
            <option value="IN_TRANSIT">In transit</option>
            <option value="OUT_FOR_DELIVERY">Out for delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="RETURNED">Returned (RTO)</option>
          </select>
        </label>
        <label className="grid gap-1 font-medium text-slate-600">
          Tag
          <input
            name="tag"
            defaultValue={filters.tag}
            placeholder="e.g. priority"
            className={`${FILTER_INPUT} w-28`}
          />
        </label>
        <label className="grid gap-1 font-medium text-slate-600">
          From
          <input type="date" name="from" defaultValue={filters.from} className={FILTER_INPUT} />
        </label>
        <label className="grid gap-1 font-medium text-slate-600">
          To
          <input type="date" name="to" defaultValue={filters.to} className={FILTER_INPUT} />
        </label>
        <button type="submit" className={buttonClass('secondary', 'sm')}>
          Apply
        </button>
        {filtering ? (
          <Link
            href={href(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))}
            className="px-1 py-2 font-medium text-indigo-600 hover:underline"
          >
            Clear filters
          </Link>
        ) : null}
      </form>
      {orders.items.length === 0 ? (
        <EmptyState
          icon="orders"
          title={q || filtering ? 'No matching orders' : 'No orders yet'}
          description={
            q || filtering
              ? 'Try a different search or clear the filters.'
              : 'When someone buys from your store, the order appears here. You can also create one yourself for a phone or WhatsApp sale.'
          }
          help={
            q || filtering
              ? undefined
              : guide('fulfil-and-refund', 'What to do when an order arrives')
          }
        />
      ) : (
        <>
          {/* Phones: one card per order, nothing to scroll sideways. */}
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-card sm:hidden">
            {orders.items.map((o) => (
              <li key={o.id}>
                <Link
                  href={`${base}/${o.id}`}
                  className="block space-y-1.5 px-4 py-3 active:bg-slate-50"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold text-slate-900">#{o.number}</span>
                    <span className="font-medium text-slate-900 tabular-nums">
                      {formatMoney(o.total, o.currency)}
                    </span>
                  </span>
                  <span className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate text-slate-700">{o.customerName ?? o.email}</span>
                    <span className="shrink-0 text-xs text-slate-500">
                      {formatDateTime(o.createdAt)}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    <OrderStatusBadge status={o.status} cashOnDelivery={o.cashOnDelivery} />
                    <FinancialBadge status={o.financialStatus} />
                    {o.cashOnDelivery ? <CodBadge status={o.status} /> : null}
                    <FulfillmentBadge status={o.fulfillmentStatus} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <OrderSelection>
            <div className="hidden sm:block">
              <Table
                head={[
                  <SelectAll key="all" ids={orders.items.map((o) => o.id)} />,
                  'Order',
                  'Date',
                  'Customer',
                  'Payment',
                  'Fulfillment',
                  'Items',
                  'Total',
                ]}
                numeric={[6, 7]}
              >
                {orders.items.map((o) => (
                  <tr key={o.id}>
                    <Td className="w-8">
                      <RowCheckbox id={o.id} label={`Select order #${o.number}`} />
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Link
                        href={`${base}/${o.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        #{o.number}
                      </Link>{' '}
                      <OrderStatusBadge status={o.status} cashOnDelivery={o.cashOnDelivery} />
                    </Td>
                    <Td className="whitespace-nowrap text-slate-500">
                      {formatDateTime(o.createdAt)}
                    </Td>
                    <Td className="max-w-[220px]">
                      <span className="block truncate">{o.customerName ?? o.email}</span>
                      {o.tags.length > 0 ? (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {o.tags.slice(0, 3).map((t) => (
                            <Link key={t} href={href({ tag: t, page: undefined })}>
                              <Badge tone="indigo">{t}</Badge>
                            </Link>
                          ))}
                        </span>
                      ) : null}
                    </Td>
                    <Td>
                      <span className="flex flex-wrap gap-1">
                        <FinancialBadge status={o.financialStatus} />
                        {o.cashOnDelivery ? <CodBadge status={o.status} /> : null}
                      </span>
                    </Td>
                    <Td>
                      {o.deliveryStatus && o.deliveryStatus !== 'IN_TRANSIT' ? (
                        <Badge tone={DELIVERY_BADGES[o.deliveryStatus][1]}>
                          {DELIVERY_BADGES[o.deliveryStatus][0]}
                        </Badge>
                      ) : (
                        <FulfillmentBadge status={o.fulfillmentStatus} />
                      )}
                    </Td>
                    <Td numeric>{o.itemCount}</Td>
                    <Td numeric className="font-medium text-slate-900">
                      {formatMoney(o.total, o.currency)}
                    </Td>
                  </tr>
                ))}
              </Table>
            </div>
            <BulkBar storeId={storeId} />
          </OrderSelection>
          <Pagination
            page={orders.page}
            pageSize={orders.pageSize}
            total={orders.total}
            hrefFor={(n) => href({ page: String(n) })}
          />
        </>
      )}
    </>
  );
}

const FILTER_INPUT =
  'rounded-md border-0 bg-white px-2 py-1.5 text-xs font-normal text-slate-900 ring-1 ring-slate-300 ring-inset focus:ring-2 focus:ring-indigo-600';
