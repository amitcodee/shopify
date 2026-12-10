import { type AdminCustomerDetail, formatMoney, indianStateName } from '@repo/contracts';
import { SheetButton } from '@/components/sheet';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Badge,
  Card,
  DescriptionList,
  formatDateTime,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { getStore } from '@/lib/session';
import { ConfirmButton } from '../../confirm-button';
import { FinancialBadge, FulfillmentBadge } from '../../orders/badges';
import { redactCustomerAction } from '../actions';
import { CustomerForm } from '../customer-form';

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ storeId: string; customerId: string }>;
}) {
  const { storeId, customerId } = await params;
  const store = await getStore(storeId);
  let customer: AdminCustomerDetail;
  try {
    customer = await api<AdminCustomerDetail>(`/admin/stores/${storeId}/customers/${customerId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const canSeeOrders = store.permissions.includes('orders:read');
  const canManage = store.permissions.includes('customers:write');

  return (
    <>
      <PageHeader
        title={customer.name ?? customer.email}
        back={{ href: `/s/${storeId}/customers`, label: 'Customers' }}
        actions={
          canManage ? (
            <SheetButton
              label="Edit"
              icon="pencil"
              variant="secondary"
              size="sm"
              title="Edit customer"
            >
              <CustomerForm storeId={storeId} customer={customer} />
            </SheetButton>
          ) : null
        }
      />
      {customer.tags.length > 0 ? (
        <div className="-mt-3 mb-5 flex flex-wrap gap-1.5">
          {customer.tags.map((t) => (
            <Link key={t} href={`/s/${storeId}/customers?tag=${encodeURIComponent(t)}`}>
              <Badge tone="indigo">{t}</Badge>
            </Link>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card title="Orders">
            {customer.orders.length === 0 ? (
              <p className="text-sm text-slate-500">No orders.</p>
            ) : (
              <Table head={['Order', 'Date', 'Payment', 'Fulfillment', 'Total']}>
                {customer.orders.map((o) => (
                  <tr key={o.id}>
                    <Td>
                      {canSeeOrders ? (
                        <Link
                          href={`/s/${storeId}/orders/${o.id}`}
                          className="font-medium hover:underline"
                        >
                          #{o.number}
                        </Link>
                      ) : (
                        `#${o.number}`
                      )}
                    </Td>
                    <Td>{formatDateTime(o.createdAt)}</Td>
                    <Td>
                      <FinancialBadge status={o.financialStatus} />
                    </Td>
                    <Td>
                      <FulfillmentBadge status={o.fulfillmentStatus} />
                    </Td>
                    <Td>{formatMoney(o.total, o.currency)}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
          <Card
            title="Addresses"
            description={
              customer.addresses.length > 0 ? 'Saved by the customer in their account.' : undefined
            }
          >
            {customer.addresses.length === 0 ? (
              <p className="text-sm text-slate-500">No saved addresses.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {customer.addresses.map((a) => (
                  <li key={a.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                      {a.name}
                      {a.label ? <Badge>{a.label}</Badge> : null}
                      {a.isDefault ? <Badge tone="green">Default</Badge> : null}
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-600">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ''}
                      <br />
                      {a.city}
                      {a.region
                        ? `, ${a.country === 'IN' ? indianStateName(a.region) : a.region}`
                        : ''}{' '}
                      {a.postalCode}
                      <br />
                      {countryName.of(a.country) ?? a.country} · {a.phone}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Wishlist">
            {customer.wishlist.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing saved.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {customer.wishlist.map((w) => (
                  <li key={w.id}>
                    <Link href={`/s/${storeId}/products/${w.id}`} className="group block">
                      <span className="block aspect-square overflow-hidden rounded-lg bg-slate-100">
                        {w.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={w.imageUrl}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : null}
                      </span>
                      <span className="mt-1.5 line-clamp-2 text-xs font-medium text-slate-700 group-hover:text-indigo-600">
                        {w.title}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          {customer.note ? (
            <Card title="Note">
              <p className="text-sm whitespace-pre-line text-slate-700">{customer.note}</p>
            </Card>
          ) : null}
          <Card title="Details">
            <DescriptionList
              items={[
                { term: 'Email', detail: customer.email },
                { term: 'Mobile', detail: customer.phone ?? '—' },
                {
                  term: 'Account',
                  detail: customer.hasAccount ? (
                    <Badge tone="green">Registered</Badge>
                  ) : (
                    <Badge>Guest</Badge>
                  ),
                },
                {
                  term: 'Marketing',
                  detail: customer.acceptsMarketing ? 'Subscribed' : 'Not subscribed',
                },
                {
                  term: 'Review requests',
                  detail: customer.reviewEmailsOptOutAt ? (
                    <span title="Only the customer can turn these back on, from their account page.">
                      Turned off by the customer {formatDateTime(customer.reviewEmailsOptOutAt)}
                    </span>
                  ) : (
                    'Sent after delivery'
                  ),
                },
                { term: 'Orders', detail: customer.ordersCount },
                { term: 'Total spent', detail: formatMoney(customer.totalSpent, store.currency) },
                { term: 'Since', detail: formatDateTime(customer.createdAt) },
              ]}
            />
          </Card>
          {canManage ? (
            <Card title="Privacy" description="Data-subject requests (access / erasure).">
              <div className="space-y-3">
                <a
                  href={`/s/${storeId}/customers/${customerId}/export`}
                  className="block text-sm font-medium text-indigo-600 hover:underline"
                >
                  Download customer data (JSON)
                </a>
                <ConfirmButton
                  action={redactCustomerAction.bind(null, storeId, customerId)}
                  label="Redact personal data"
                  confirmLabel="Yes, redact permanently"
                />
                <p className="text-xs text-slate-500">
                  Removes name, email, password and addresses. Orders are kept (anonymised) for
                  accounting.
                </p>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
