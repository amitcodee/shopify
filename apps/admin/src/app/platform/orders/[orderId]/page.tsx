import { formatMoney, type PlatformOrderDetail } from '@repo/contracts';
import Link from 'next/link';
import {
  Badge,
  Card,
  DescriptionList,
  formatDateTime,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import { FinancialBadge, FulfillmentBadge } from '../../commerce-parts';

const ADDRESS_KEYS = ['name', 'line1', 'line2', 'city', 'region', 'postalCode', 'country', 'phone'];

export default async function PlatformOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const o = await api<PlatformOrderDetail>(`/platform/orders/${orderId}`);
  const money = (amount: number) => formatMoney(amount, o.currency);
  const address = o.shippingAddress
    ? ADDRESS_KEYS.map((k) => o.shippingAddress?.[k]).filter(
        (v): v is string => typeof v === 'string' && v.trim() !== '',
      )
    : [];
  const refunded = o.refunds
    .filter((r) => r.status === 'SUCCEEDED')
    .reduce((n, r) => n + r.amount, 0);

  return (
    <>
      <PageHeader
        title={`Order #${o.number}`}
        back={{ href: '/platform/orders', label: 'Orders' }}
        description={
          <>
            <Link href={`/platform/stores/${o.store.id}`} className="font-medium hover:underline">
              {o.store.name}
            </Link>{' '}
            · placed {formatDateTime(o.createdAt)}
          </>
        }
        meta={
          <>
            <FinancialBadge status={o.financialStatus} />
            <FulfillmentBadge status={o.fulfillmentStatus} />
            {o.status === 'CANCELLED' ? <Badge tone="red">Cancelled</Badge> : null}
            {o.status === 'PENDING_PAYMENT' ? <Badge>Unpaid checkout</Badge> : null}
            {o.test ? <Badge tone="blue">Test payment</Badge> : null}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card title="Items" flush>
            <Table head={['Item', 'SKU', 'Qty', 'Price', 'Total']} numeric={[2, 3, 4]} bare>
              {o.lines.map((l) => (
                <tr key={l.id}>
                  <Td>
                    <span className="font-medium text-slate-900">{l.title}</span>
                    {l.variantTitle && l.variantTitle !== 'Default' ? (
                      <span className="block text-xs text-slate-500">{l.variantTitle}</span>
                    ) : null}
                  </Td>
                  <Td className="font-mono text-xs">{l.sku ?? '—'}</Td>
                  <Td numeric>{l.quantity}</Td>
                  <Td numeric>{money(l.unitPrice)}</Td>
                  <Td numeric>{money(l.unitPrice * l.quantity - l.discountTotal)}</Td>
                </tr>
              ))}
            </Table>
          </Card>

          <Card title="Payment">
            <DescriptionList
              items={[
                { term: 'Subtotal', detail: money(o.subtotal) },
                ...(o.discountTotal
                  ? [
                      {
                        term: `Discount${o.discountCode ? ` (${o.discountCode})` : ''}`,
                        detail: `−${money(o.discountTotal)}`,
                      },
                    ]
                  : []),
                {
                  term: `Shipping${o.shippingMethod ? ` · ${o.shippingMethod}` : ''}`,
                  detail: money(o.shippingTotal),
                },
                {
                  term: o.taxesIncluded ? 'Tax (included)' : 'Tax',
                  detail: money(o.taxTotal),
                },
                { term: 'Total', detail: <strong>{money(o.total)}</strong> },
                ...(refunded ? [{ term: 'Refunded', detail: `−${money(refunded)}` }] : []),
                { term: 'Paid', detail: o.paidAt ? formatDateTime(o.paidAt) : 'Not paid' },
              ]}
            />
            {o.payments.length ? (
              <div className="mt-4">
                <Table head={['Provider', 'Reference', 'Status', 'Amount', 'Date']} numeric={[3]}>
                  {o.payments.map((p) => (
                    <tr key={p.id}>
                      <Td>{p.provider}</Td>
                      <Td className="font-mono text-xs break-all">{p.providerRef ?? '—'}</Td>
                      <Td>
                        <Badge
                          tone={
                            p.status === 'SUCCEEDED'
                              ? 'green'
                              : p.status === 'PENDING'
                                ? 'yellow'
                                : 'red'
                          }
                        >
                          {p.status.toLowerCase()}
                        </Badge>
                      </Td>
                      <Td numeric>{money(p.amount)}</Td>
                      <Td className="text-xs whitespace-nowrap text-slate-500">
                        {formatDateTime(p.createdAt)}
                      </Td>
                    </tr>
                  ))}
                </Table>
              </div>
            ) : null}
          </Card>

          {o.refunds.length ? (
            <Card title="Refunds" flush>
              <Table head={['Amount', 'Status', 'Reason', 'Date']} numeric={[0]} bare>
                {o.refunds.map((r) => (
                  <tr key={r.id}>
                    <Td numeric>{money(r.amount)}</Td>
                    <Td>
                      <Badge
                        tone={
                          r.status === 'SUCCEEDED'
                            ? 'green'
                            : r.status === 'PENDING'
                              ? 'yellow'
                              : 'red'
                        }
                      >
                        {r.status.toLowerCase()}
                      </Badge>
                    </Td>
                    <Td>{r.reason ?? '—'}</Td>
                    <Td className="text-xs whitespace-nowrap text-slate-500">
                      {formatDateTime(r.createdAt)}
                    </Td>
                  </tr>
                ))}
              </Table>
            </Card>
          ) : null}

          <Card title="Timeline">
            {o.events.length === 0 ? (
              <p className="text-sm text-slate-500">No events recorded.</p>
            ) : (
              <ol className="relative space-y-4 border-l border-slate-200 pl-5">
                {o.events.map((e) => (
                  <li key={e.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-300 ring-1 ring-slate-200"
                    />
                    <p className="text-sm text-slate-900">{e.message}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(e.createdAt)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card title="Customer">
            <p className="text-sm font-medium text-slate-900">{o.customerName ?? o.email}</p>
            {o.customerName ? <p className="text-sm text-slate-500">{o.email}</p> : null}
            {o.customerId ? (
              <Link
                href={`/platform/orders?customerId=${o.customerId}`}
                className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:underline"
              >
                All orders from this customer
              </Link>
            ) : (
              <p className="mt-1 text-xs text-slate-500">Checked out without an account.</p>
            )}
          </Card>
          <Card title="Shipping">
            {address.length ? (
              <address className="text-sm leading-6 text-slate-700 not-italic">
                {address.map((line, i) => (
                  <span key={`${i}-${line}`} className="block">
                    {line}
                  </span>
                ))}
              </address>
            ) : (
              <p className="text-sm text-slate-500">No shipping address.</p>
            )}
            {o.fulfillments.length ? (
              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
                {o.fulfillments.map((f) => (
                  <li key={f.id}>
                    <p className="font-medium text-slate-900">
                      Shipped {formatDateTime(f.createdAt)}
                    </p>
                    {f.trackingNumber ? (
                      <p className="text-slate-500">
                        {f.trackingCompany ? `${f.trackingCompany} · ` : ''}
                        {f.trackingUrl ? (
                          <a
                            href={f.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:underline"
                          >
                            {f.trackingNumber}
                          </a>
                        ) : (
                          f.trackingNumber
                        )}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
          {o.cancelledAt ? (
            <Card title="Cancellation">
              <p className="text-sm text-slate-700">
                Cancelled {formatDateTime(o.cancelledAt)}
                {o.cancelReason ? ` · ${o.cancelReason}` : ''}
              </p>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
