import { randomUUID } from 'node:crypto';
import {
  formatMoney,
  minorToDecimalString,
  type OrderDetail,
  type OrderInvoiceState,
  type ShippingOrderInfo,
  type WhatsappOrderInfo,
} from '@repo/contracts';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, CheckboxField, Field, SubmitButton, TextAreaField } from '@/components/form';
import { DisputeSummary } from '@/components/disputes';
import { Icon } from '@/components/icons';
import {
  Badge,
  Alert,
  buttonClass,
  Card,
  formatDateTime,
  inputClass,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { getStore } from '@/lib/session';
import { ConfirmButton } from '../../confirm-button';
import { SmallAction } from '../../settings/small-action';
import {
  addOrderCommentAction,
  cancelOrderAction,
  deliveryAction,
  saveOrderTagsAction,
  fulfillAction,
  recordCashAction,
  refundAction,
  sandboxDisputeAction,
} from '../actions';
import { CodBadge, FinancialBadge, OrderStatusBadge, ShippingStageBadge } from '../badges';
import { ReturnsCard } from '../returns-card';
import { OrderProgress, type ProgressAction, type ProgressStep } from './order-progress';
import { ShippingCard } from './shipping-card';
import { WhatsappCard } from './whatsapp-card';

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });

export default async function OrderPage({
  params,
}: {
  params: Promise<{ storeId: string; orderId: string }>;
}) {
  const { storeId, orderId } = await params;
  const store = await getStore(storeId);
  let order: OrderDetail;
  try {
    order = await api<OrderDetail>(`/admin/stores/${storeId}/orders/${orderId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const invoice = await api<OrderInvoiceState>(
    `/admin/stores/${storeId}/orders/${orderId}/invoice`,
  ).catch(() => null);
  // Shown only where the platform runs a WhatsApp gateway; never breaks the order page.
  const whatsapp = await api<WhatsappOrderInfo>(
    `/admin/stores/${storeId}/whatsapp/orders/${orderId}`,
  ).catch(() => null);
  const shipping = await api<ShippingOrderInfo>(
    `/admin/stores/${storeId}/shipping-account/orders/${orderId}`,
  ).catch(() => null);
  const money = (n: number) => formatMoney(n, order.currency);
  const canWrite = store.permissions.includes('orders:write');
  const sandboxPaid = order.payments.some((p) => p.provider === 'mock' && p.status === 'SUCCEEDED');
  const a = order.shippingAddress;
  // A shipment the courier brought back can be cancelled and restocked.
  const returnedToOrigin =
    order.fulfillments.length > 0 &&
    order.fulfillments.every((f) => f.deliveryStatus === 'RETURNED');

  // The latest shipment tells where the order is.
  const shipment = order.fulfillments.at(-1) ?? null;
  const stage = shipment?.deliveryStatus ?? null;
  const confirmed = order.status !== 'PENDING_PAYMENT';
  const eventAt = (...types: string[]) => {
    const event = order.events.findLast((e) => types.includes(e.type));
    return event ? formatDateTime(event.createdAt) : null;
  };
  const progress: ProgressStep[] = [
    { label: 'Order placed', when: formatDateTime(order.createdAt), done: true },
    {
      label: order.cashOnDelivery ? 'Confirmed' : 'Paid',
      when: confirmed ? eventAt('cod_confirmed', 'paid') : null,
      done: confirmed,
    },
    {
      label: 'Shipped',
      when: shipment ? formatDateTime(shipment.createdAt) : null,
      done: Boolean(shipment),
    },
    {
      label: 'Out for delivery',
      when:
        stage === 'OUT_FOR_DELIVERY' || stage === 'DELIVERED'
          ? eventAt('delivery_out_for_delivery')
          : null,
      done: stage === 'OUT_FOR_DELIVERY' || stage === 'DELIVERED',
    },
    {
      label: 'Delivered',
      when: shipment?.deliveredAt ? formatDateTime(shipment.deliveredAt) : null,
      done: stage === 'DELIVERED',
    },
  ];
  const step = (label: string, to: 'OUT_FOR_DELIVERY' | 'DELIVERED', primary: boolean) =>
    shipment
      ? [{ label, primary, action: deliveryAction.bind(null, storeId, orderId, shipment.id, to) }]
      : [];
  const progressActions: ProgressAction[] =
    !canWrite || order.status !== 'OPEN'
      ? []
      : stage === 'IN_TRANSIT'
        ? [
            ...step('Mark out for delivery', 'OUT_FOR_DELIVERY', true),
            ...step('Mark delivered', 'DELIVERED', false),
          ]
        : stage === 'OUT_FOR_DELIVERY'
          ? step('Mark delivered', 'DELIVERED', true)
          : [];
  const progressNote =
    order.status !== 'OPEN'
      ? null
      : !confirmed
        ? 'Waiting for the customer to confirm the order.'
        : !shipment
          ? 'Next: mark the order as shipped below. With courier updates set up, this happens by itself when the courier picks up the parcel.'
          : stage === 'IN_TRANSIT' || stage === 'OUT_FOR_DELIVERY'
            ? 'Your courier updates this by itself when courier updates are set up. The customer is told on each step.'
            : null;

  return (
    <>
      <PageHeader
        title={`Order #${order.number}`}
        description={formatDateTime(order.createdAt)}
        back={{ href: `/s/${storeId}/orders`, label: 'Orders' }}
        meta={
          <>
            <OrderStatusBadge status={order.status} cashOnDelivery={order.cashOnDelivery} />
            <FinancialBadge status={order.financialStatus} />
            {order.cashOnDelivery ? <CodBadge status={order.status} /> : null}
            <ShippingStageBadge
              fulfillmentStatus={order.fulfillmentStatus}
              deliveryStatus={shipment?.deliveryStatus ?? null}
            />
          </>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {invoice?.invoice || invoice?.canIssue ? (
              <Link
                href={`/tax-invoice/${storeId}/${orderId}`}
                className={buttonClass('secondary', 'sm')}
              >
                <Icon name="download" className="-ml-0.5 h-4 w-4 text-slate-500" />
                {invoice.invoice ? `Invoice ${invoice.invoice.number}` : 'Tax invoice'}
              </Link>
            ) : null}
            <Link
              href={`/packing-slip/${storeId}/${orderId}`}
              className={buttonClass('secondary', 'sm')}
            >
              <Icon name="orders" className="-ml-0.5 h-4 w-4 text-slate-500" />
              Print packing slip
            </Link>
          </div>
        }
      />
      {order.disputes.some((d) => d.status === 'NEEDS_RESPONSE') ? (
        <div className="mb-6">
          <Alert tone="error">
            The customer&apos;s bank opened a chargeback on this order. Submit evidence in your
            payment provider&apos;s dashboard before the deadline, or the funds are returned to the
            customer.
          </Alert>
        </div>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {order.status === 'CANCELLED' ? null : (
            <OrderProgress
              steps={progress}
              actions={progressActions}
              note={progressNote}
              problem={
                stage === 'RETURNED'
                  ? 'The courier returned this parcel to you (RTO). Cancel the order below to put the items back in stock.'
                  : null
              }
            />
          )}
          <Card title="Items" flush>
            <Table head={['Product', 'SKU', 'Price', 'Qty', 'Total']} numeric={[2, 3, 4]} bare>
              {order.lines.map((l) => (
                <tr key={l.id}>
                  <Td>
                    {l.productId ? (
                      <Link
                        href={`/s/${storeId}/products/${l.productId}`}
                        className="font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {l.title}
                      </Link>
                    ) : (
                      l.title
                    )}
                    {l.variantTitle !== 'Default' ? (
                      <p className="text-xs text-slate-500">{l.variantTitle}</p>
                    ) : null}
                    {l.properties.length > 0 ? (
                      <dl className="mt-1 space-y-0.5 text-xs text-slate-600">
                        {l.properties.map((p) => (
                          <div key={p.label} className="flex gap-1">
                            <dt className="text-slate-500">{p.label}:</dt>
                            <dd className="font-medium [overflow-wrap:anywhere] whitespace-pre-line text-slate-800">
                              {p.value}
                              {p.price > 0 ? (
                                <span className="font-normal text-slate-500">
                                  {' '}
                                  (+{money(p.price)})
                                </span>
                              ) : null}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {l.components.length > 0 ? (
                      <div className="mt-1 text-xs text-slate-600">
                        <p className="text-slate-500">Bundle contains, per unit:</p>
                        <ul className="list-disc pl-4">
                          {l.components.map((c) => (
                            <li key={`${c.title}-${c.sku}`}>
                              {c.quantity} × {c.title}
                              {c.sku ? <span className="text-slate-400"> · {c.sku}</span> : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {l.restockedQuantity > 0 ? (
                      <p className="text-xs text-slate-500">{l.restockedQuantity} restocked</p>
                    ) : null}
                  </Td>
                  <Td className="text-slate-500">{l.sku ?? '—'}</Td>
                  <Td numeric>{money(l.unitPrice)}</Td>
                  <Td numeric>× {l.quantity}</Td>
                  <Td numeric className="font-medium text-slate-900">
                    {money(l.total)}
                  </Td>
                </tr>
              ))}
            </Table>
            <dl className="space-y-1.5 border-t border-slate-100 bg-slate-50/60 px-5 py-4 text-sm text-slate-600 tabular-nums sm:pl-[45%]">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{money(order.subtotal)}</dd>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex justify-between">
                  <dt>Discount {order.discountCode ? `(${order.discountCode})` : ''}</dt>
                  <dd>−{money(order.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt>Shipping {order.shippingMethod ? `(${order.shippingMethod})` : ''}</dt>
                <dd>{money(order.shippingTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>{order.taxesIncluded ? 'Tax (included in prices)' : 'Tax'}</dt>
                <dd>{money(order.taxTotal)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-2.5 text-[15px] font-semibold text-slate-900">
                <dt>Total</dt>
                <dd>{money(order.total)}</dd>
              </div>
              {order.giftCardAmount > 0 ? (
                <div className="flex justify-between text-slate-500">
                  <dt>Paid with gift card</dt>
                  <dd>{money(order.giftCardAmount)}</dd>
                </div>
              ) : null}
              {order.refunds.length > 0 ? (
                <div className="flex justify-between text-slate-500">
                  <dt>Refunded</dt>
                  <dd>
                    −
                    {money(
                      order.refunds
                        .filter((r) => r.status === 'SUCCEEDED')
                        .reduce((s, r) => s + r.amount, 0),
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>

          {canWrite &&
          order.cashOnDelivery &&
          order.status === 'OPEN' &&
          order.financialStatus === 'PENDING' ? (
            <Card
              title="Cash on delivery"
              description={`Collect ${money(order.total - order.giftCardAmount)} on delivery, then record it here. It counts as a sale from that moment.`}
            >
              <ActionForm action={recordCashAction.bind(null, storeId, orderId)}>
                <SubmitButton>Cash received</SubmitButton>
              </ActionForm>
            </Card>
          ) : null}

          {canWrite && order.status === 'OPEN' && order.fulfillmentStatus === 'UNFULFILLED' ? (
            <Card
              title="Fulfill order"
              description="Mark items as shipped and optionally add tracking."
            >
              <ActionForm
                action={fulfillAction.bind(null, storeId, orderId)}
                className="grid gap-4 sm:grid-cols-3"
              >
                <Field
                  name="trackingCompany"
                  label="Courier"
                  placeholder="Delhivery, Blue Dart, India Post…"
                />
                <Field name="trackingNumber" label="Tracking number" />
                <Field name="trackingUrl" label="Tracking URL" type="url" />
                <div className="sm:col-span-3">
                  <CheckboxField name="notifyCustomer" label="Email the customer" defaultChecked />
                </div>
                <div className="sm:col-span-3">
                  <SubmitButton>Mark as fulfilled</SubmitButton>
                </div>
              </ActionForm>
            </Card>
          ) : null}

          {canWrite && order.refundableAmount > 0 ? (
            <Card
              title="Refund"
              description={`Up to ${money(order.refundableAmount)} can be refunded to the original payment.`}
            >
              <ActionForm
                action={refundAction.bind(null, storeId, orderId, order.currency)}
                className="space-y-4"
              >
                <input type="hidden" name="idempotencyKey" value={randomUUID()} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    name="amount"
                    label={`Amount (${order.currency})`}
                    inputMode="decimal"
                    required
                    defaultValue={minorToDecimalString(order.refundableAmount, order.currency)}
                  />
                  <Field name="reason" label="Reason (optional)" maxLength={200} />
                </div>
                {order.lines.some((l) => l.restockable > 0) ? (
                  <fieldset className="space-y-2">
                    <legend className="mb-1 text-[13px] font-medium text-slate-800">
                      Return items to stock
                    </legend>
                    {order.lines
                      .filter((l) => l.restockable > 0)
                      .map((l) => (
                        <div key={l.id} className="flex items-center gap-3 text-sm">
                          <input
                            type="checkbox"
                            id={`rs-${l.id}`}
                            name="restockLine"
                            value={l.id}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                          <label htmlFor={`rs-${l.id}`} className="flex-1">
                            {l.title} {l.variantTitle !== 'Default' ? `(${l.variantTitle})` : ''}
                          </label>
                          <label htmlFor={`rq-${l.id}`} className="sr-only">
                            Quantity to restock for {l.title}
                          </label>
                          <input
                            id={`rq-${l.id}`}
                            name={`restockQty-${l.id}`}
                            type="number"
                            min={1}
                            max={l.restockable}
                            defaultValue={l.restockable}
                            className={`${inputClass} w-20`}
                          />
                        </div>
                      ))}
                  </fieldset>
                ) : null}
                <SubmitButton variant="danger">Refund</SubmitButton>
              </ActionForm>
            </Card>
          ) : null}

          <ReturnsCard order={order} storeId={storeId} canWrite={canWrite} money={money} />

          <Card title="Timeline">
            <ol className="relative text-sm">
              {order.events.map((e, i) => (
                <li key={e.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < order.events.length - 1 ? (
                    <span
                      aria-hidden
                      className="absolute top-4 bottom-0 left-[5px] w-px bg-slate-200"
                    />
                  ) : null}
                  <span
                    aria-hidden
                    className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-white ${
                      i === order.events.length - 1 ? 'bg-indigo-500' : 'bg-slate-300'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    {e.type === 'comment' ? (
                      <p className="rounded-lg bg-amber-50 px-3 py-2 whitespace-pre-line text-slate-800 ring-1 ring-amber-200 [overflow-wrap:anywhere]">
                        <span className="mb-0.5 block text-xs font-semibold text-amber-800">
                          Staff note
                        </span>
                        {e.message}
                      </p>
                    ) : (
                      <p className="text-slate-800 [overflow-wrap:anywhere]">{e.message}</p>
                    )}
                    <p className="mt-0.5 text-xs text-slate-500">{formatDateTime(e.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
            {canWrite ? (
              <ActionForm
                action={addOrderCommentAction.bind(null, storeId, orderId)}
                className="mt-5 space-y-2 border-t border-slate-100 pt-4"
              >
                <TextAreaField
                  name="message"
                  label="Add a note"
                  rows={2}
                  maxLength={2000}
                  hint="Only your staff see notes."
                />
                <SubmitButton size="sm">Add note</SubmitButton>
              </ActionForm>
            ) : null}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Tags">
            {canWrite ? (
              <ActionForm
                action={saveOrderTagsAction.bind(null, storeId, orderId)}
                className="space-y-2"
              >
                <Field
                  name="tags"
                  label="Order tags"
                  defaultValue={order.tags.join(', ')}
                  placeholder="priority, gift"
                  hint="Separate with commas. Filter the order list by tag."
                />
                <SubmitButton size="sm" variant="secondary">
                  Save tags
                </SubmitButton>
              </ActionForm>
            ) : order.tags.length > 0 ? (
              <p className="flex flex-wrap gap-1">
                {order.tags.map((t) => (
                  <Badge key={t} tone="indigo">
                    {t}
                  </Badge>
                ))}
              </p>
            ) : (
              <p className="text-sm text-slate-500">No tags.</p>
            )}
          </Card>
          <Card title="Customer">
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600"
              >
                {(order.customer?.name ?? order.email).trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                {order.customer ? (
                  <Link
                    href={`/s/${storeId}/customers/${order.customer.id}`}
                    className="block truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {order.customer.name ?? order.customer.email}
                  </Link>
                ) : null}
                <p className="truncate text-sm text-slate-500">{order.email}</p>
              </div>
            </div>
            {order.buyerGstin ? (
              <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <p className="text-xs font-medium text-slate-500">Business buyer (GST)</p>
                <p className="mt-0.5 text-slate-900">{order.buyerLegalName}</p>
                <p className="font-mono text-xs text-slate-700">{order.buyerGstin}</p>
              </div>
            ) : null}
            <h3 className="mt-5 text-xs font-medium text-slate-500">Shipping address</h3>
            <address className="mt-1 text-sm leading-6 text-slate-700 not-italic">
              {a.name}
              <br />
              {a.line1}
              {a.line2 ? (
                <>
                  <br />
                  {a.line2}
                </>
              ) : null}
              <br />
              {a.city}
              {a.region ? `, ${a.region}` : ''} {a.postalCode}
              <br />
              {countryName.of(a.country) ?? a.country}
              {a.phone ? (
                <>
                  <br />
                  {a.phone}
                </>
              ) : null}
            </address>
            {order.note ? (
              <>
                <h3 className="mt-5 text-xs font-medium text-slate-500">Note</h3>
                <p className="mt-1 text-sm text-slate-700">{order.note}</p>
              </>
            ) : null}
          </Card>
          {shipping?.provider ? (
            <ShippingCard
              storeId={storeId}
              orderId={orderId}
              info={shipping}
              canSend={store.permissions.includes('orders:write')}
            />
          ) : null}
          {whatsapp?.available ? (
            <WhatsappCard
              storeId={storeId}
              orderId={orderId}
              info={whatsapp}
              canSend={store.permissions.includes('orders:write')}
            />
          ) : null}
          {order.fulfillments.length > 0 ? (
            <Card title="Shipments">
              <ul className="divide-y divide-slate-100">
                {order.fulfillments.map((f) => {
                  const d = DELIVERY[f.deliveryStatus];
                  return (
                    <li key={f.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={d.tone}>{d.label}</Badge>
                        <span className="text-xs text-slate-500">
                          {f.deliveredAt
                            ? `Delivered ${formatDateTime(f.deliveredAt)}`
                            : `Shipped ${formatDateTime(f.createdAt)}`}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">
                        {f.trackingCompany ?? 'Shipped'} {f.trackingNumber ?? ''}
                        {f.trackingUrl ? (
                          <>
                            {' '}
                            ·{' '}
                            <a
                              href={f.trackingUrl}
                              className="text-indigo-600 underline"
                              target="_blank"
                              rel="noreferrer noopener"
                            >
                              track
                            </a>
                          </>
                        ) : null}
                      </p>
                      {canWrite && order.status !== 'CANCELLED' ? (
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {d.next.map((n) => (
                            <SmallAction
                              key={n}
                              label={DELIVERY[n].action}
                              danger={n === 'RETURNED'}
                              action={deliveryAction.bind(null, storeId, orderId, f.id, n)}
                            />
                          ))}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {canWrite &&
              order.fulfillments.some((f) => f.deliveryStatus === 'RETURNED') &&
              order.status !== 'CANCELLED' ? (
                <p className="mt-3 rounded-md bg-amber-50 p-2.5 text-xs text-amber-900">
                  Returned to origin: cancel the order below to put the items back in stock.
                </p>
              ) : null}
            </Card>
          ) : null}
          <Card title="Payments">
            {order.payments.length === 0 ? (
              <p className="text-sm text-slate-500">No payment yet.</p>
            ) : null}
            {order.payments.map((p) => (
              <p key={p.id} className="text-sm text-slate-700">
                {money(p.amount)} via {p.provider} · {p.status.toLowerCase()}
              </p>
            ))}
            {order.refunds.map((r) => (
              <p key={r.id} className="text-sm text-slate-500">
                Refund {money(r.amount)} · {r.status.toLowerCase()}{' '}
                {r.reason ? `· ${r.reason}` : ''}
              </p>
            ))}
            {order.disputes.map((d) => (
              <p key={d.id} className="text-sm text-slate-700">
                Chargeback <DisputeSummary dispute={d} />
              </p>
            ))}
            {canWrite && sandboxPaid ? (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-dashed border-slate-300 px-3 py-2.5">
                <span className="text-xs font-medium text-slate-500">Sandbox:</span>
                {(['NEEDS_RESPONSE', 'WON', 'LOST'] as const).map((status) => (
                  <SmallAction
                    key={status}
                    action={sandboxDisputeAction.bind(null, storeId, orderId, status)}
                    label={
                      status === 'NEEDS_RESPONSE'
                        ? 'Simulate chargeback'
                        : status === 'WON'
                          ? 'Win chargeback'
                          : 'Lose chargeback'
                    }
                  />
                ))}
              </div>
            ) : null}
          </Card>
          {canWrite &&
          order.status !== 'CANCELLED' &&
          (order.fulfillmentStatus !== 'FULFILLED' || returnedToOrigin) ? (
            <Card title="Cancel order">
              <p className="mb-3 text-sm text-slate-600">
                Refunds any payment and returns items to stock.
              </p>
              <ConfirmButton
                action={cancelOrderAction.bind(null, storeId, orderId)}
                label="Cancel order"
                confirmLabel="Yes, cancel order"
              />
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}

type DeliveryStatus = OrderDetail['fulfillments'][number]['deliveryStatus'];

/** How each delivery stage reads, and where a shipment can go from there. */
const DELIVERY: Record<
  DeliveryStatus,
  {
    label: string;
    action: string;
    tone: 'blue' | 'yellow' | 'green' | 'gray' | 'red';
    next: DeliveryStatus[];
  }
> = {
  IN_TRANSIT: {
    label: 'In transit',
    action: 'Back to in transit',
    tone: 'blue',
    next: ['OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED'],
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for delivery',
    action: 'Out for delivery',
    tone: 'yellow',
    next: ['DELIVERED', 'RETURNED'],
  },
  DELIVERED: {
    label: 'Delivered',
    action: 'Mark delivered',
    tone: 'green',
    next: ['IN_TRANSIT'],
  },
  RETURNED: {
    label: 'Returned to origin (RTO)',
    action: 'Returned to origin',
    tone: 'red',
    next: ['IN_TRANSIT'],
  },
};
