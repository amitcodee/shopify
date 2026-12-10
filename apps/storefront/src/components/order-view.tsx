import { formatMoney, indianStateName, type PublicOrder } from '@repo/contracts';
import { LineThumb } from '@/components/line-thumb';

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });

function statusLabel(order: PublicOrder): string {
  if (order.status === 'CANCELLED') return 'Cancelled';
  if (order.financialStatus === 'REFUNDED') return 'Refunded';
  if (order.status === 'PENDING_PAYMENT') {
    return order.cashOnDelivery ? 'Waiting for your confirmation' : 'Awaiting payment';
  }
  const latest = order.fulfillments.at(-1);
  if (latest?.deliveryStatus === 'RETURNED') return 'Returned to the store';
  if (latest?.deliveryStatus === 'DELIVERED') return 'Delivered';
  if (latest?.deliveryStatus === 'OUT_FOR_DELIVERY') {
    return order.cashOnDelivery && order.financialStatus === 'PENDING'
      ? 'Out for delivery — keep the cash ready'
      : 'Out for delivery';
  }
  if (order.cashOnDelivery && order.financialStatus === 'PENDING') {
    return order.fulfillmentStatus === 'FULFILLED'
      ? 'Shipped — pay in cash on delivery'
      : 'Confirmed — pay in cash on delivery';
  }
  return order.fulfillmentStatus === 'FULFILLED' ? 'Shipped' : 'Confirmed — preparing your order';
}

const dateTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});

type Step = { label: string; at?: string | null; done: boolean };

/** Placed → Confirmed → Shipped → Out for delivery → Delivered, as far as the order has got. */
function trackingSteps(order: PublicOrder): Step[] {
  const latest = order.fulfillments.at(-1);
  const stage = latest?.deliveryStatus;
  const confirmed = order.status !== 'PENDING_PAYMENT';
  const shipped = order.fulfillmentStatus === 'FULFILLED' || Boolean(latest);
  const out = stage === 'OUT_FOR_DELIVERY' || stage === 'DELIVERED';
  return [
    { label: 'Order placed', at: order.createdAt, done: true },
    { label: 'Confirmed', done: confirmed },
    { label: 'Shipped', at: latest?.createdAt, done: shipped },
    { label: 'Out for delivery', done: out },
    { label: 'Delivered', at: latest?.deliveredAt, done: stage === 'DELIVERED' },
  ];
}

function Timeline({ order }: { order: PublicOrder }) {
  const steps = trackingSteps(order);
  const current = steps.findLastIndex((s) => s.done);
  return (
    <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Order progress">
      {steps.map((s, i) => (
        <li
          key={s.label}
          className="relative text-center"
          aria-current={i === current ? 'step' : undefined}
        >
          {i > 0 ? (
            <span
              aria-hidden="true"
              className={`absolute top-[0.6rem] right-1/2 h-0.5 w-full ${s.done ? 'bg-[var(--store-brand,#18181b)]' : 'bg-zinc-200'}`}
            />
          ) : null}
          <span
            aria-hidden="true"
            className={`relative mx-auto grid size-5 place-items-center rounded-full border-2 ${
              s.done
                ? 'border-[var(--store-brand,#18181b)] bg-[var(--store-brand,#18181b)] text-white'
                : 'border-zinc-300 bg-white'
            }`}
          >
            {s.done ? (
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                className="size-3"
              >
                <path d="m3.5 8.5 3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : null}
          </span>
          <span
            className={`mt-2 block text-[11px] leading-tight sm:text-xs ${s.done ? 'font-medium text-zinc-900' : 'text-zinc-400'}`}
          >
            {s.label}
            <span className="sr-only">{s.done ? ' (done)' : ' (not yet)'}</span>
          </span>
          {s.done && s.at ? (
            <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">
              {dateTime.format(new Date(s.at))}
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export function OrderView({
  order,
  actions,
}: {
  order: PublicOrder;
  /** Shopper actions shown under the status (cancel, invoice). */
  actions?: React.ReactNode;
}) {
  const ended =
    order.status === 'CANCELLED' || order.fulfillments.at(-1)?.deliveryStatus === 'RETURNED';
  const money = (n: number) => formatMoney(n, order.currency);
  const a = order.shippingAddress;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-14">
      <div className="space-y-8">
        <section
          aria-labelledby="status-heading"
          className="flex gap-4 rounded-xl border border-zinc-200 p-6 sm:p-7"
        >
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-700"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M21 8 12 3 3 8m18 0v8l-9 5m9-13-9 5m0 8-9-5V8m9 13v-8M3 8l9 5" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 id="status-heading" className="eyebrow text-zinc-500">
              Status
            </h2>
            <p className="mt-1.5 text-xl font-semibold">{statusLabel(order)}</p>
            {order.status === 'CANCELLED' && order.cancelledAt ? (
              <p className="mt-1 text-sm text-zinc-500">
                Cancelled on {dateTime.format(new Date(order.cancelledAt))}
              </p>
            ) : null}
            {order.fulfillments.map((f) => (
              <p key={f.createdAt} className="mt-3 text-sm text-zinc-700">
                Shipped {f.trackingCompany ? `with ${f.trackingCompany}` : ''}
                {f.trackingNumber ? ` · tracking ${f.trackingNumber}` : ''}
                {f.trackingUrl ? (
                  <>
                    {' · '}
                    <a
                      href={f.trackingUrl}
                      className="underline"
                      rel="noreferrer noopener"
                      target="_blank"
                    >
                      Track package
                    </a>
                  </>
                ) : null}
              </p>
            ))}
          </div>
        </section>
        {!ended && order.status !== 'PENDING_PAYMENT' ? (
          <section
            aria-label="Tracking"
            className="-mt-4 rounded-xl border border-zinc-200 px-3 py-5 sm:px-6"
          >
            <Timeline order={order} />
          </section>
        ) : null}
        {actions ? <div className="-mt-2 flex flex-wrap items-center gap-3">{actions}</div> : null}
        <section aria-labelledby="ship-heading" className="border-t border-zinc-200 pt-8">
          <h2 id="ship-heading" className="eyebrow mb-3 text-zinc-500">
            Shipping to
          </h2>
          <address className="leading-relaxed not-italic text-zinc-800">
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
            {a.region ? `, ${a.country === 'IN' ? indianStateName(a.region) : a.region}` : ''}{' '}
            {a.postalCode}
            <br />
            {countryName.of(a.country) ?? a.country}
          </address>
          {order.shippingMethod ? (
            <p className="mt-2 text-sm text-zinc-500">{order.shippingMethod}</p>
          ) : null}
        </section>
      </div>
      <aside aria-labelledby="items-heading" className="panel h-fit p-6 sm:p-7">
        <h2 id="items-heading" className="text-lg font-semibold">
          Items
        </h2>
        <ul className="mt-5 space-y-4 text-sm">
          {order.lines.map((l, i) => (
            <li key={i} className="flex items-center gap-3.5">
              <LineThumb src={l.imageUrl} quantity={l.quantity} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-zinc-900">{l.title}</span>
                {l.variantTitle !== 'Default' ? (
                  <span className="block text-zinc-500">{l.variantTitle}</span>
                ) : null}
                <span className="block text-zinc-500">Qty {l.quantity}</span>
                {l.properties?.length ? (
                  <span className="block text-zinc-500">
                    {l.properties.map((p) => `${p.label}: ${p.value}`).join(' · ')}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 tabular-nums">{money(l.total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t border-zinc-200 pt-5 text-sm tabular-nums">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{money(order.subtotal)}</dd>
          </div>
          {order.discountTotal > 0 ? (
            <div className="flex justify-between">
              <dt>Discount</dt>
              <dd>−{money(order.discountTotal)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{money(order.shippingTotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{order.taxesIncluded ? 'Tax (included)' : 'Tax'}</dt>
            <dd>{money(order.taxTotal)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-lg font-semibold">
            <dt>Total</dt>
            <dd>{money(order.total)}</dd>
          </div>
          {order.giftCardAmount > 0 ? (
            <div className="flex justify-between">
              <dt>Paid with gift card</dt>
              <dd>−{money(order.giftCardAmount)}</dd>
            </div>
          ) : null}
        </dl>
      </aside>
    </div>
  );
}
