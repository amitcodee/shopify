import { formatMoney, type PublicOrder } from '@repo/contracts';
import Link from 'next/link';
import { LineThumb } from '@/components/line-thumb';
import { isNotFound, sf } from '@/lib/api';

export const metadata = { title: 'Confirm your order', robots: { index: false } };

interface Preview {
  state: 'pending' | 'confirmed' | 'expired';
  expiresAt: string | null;
  statusPath: string;
  order: PublicOrder;
}

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });

function Icon({ path, tone }: { path: string; tone: string }) {
  return (
    <span
      aria-hidden="true"
      className={`mx-auto grid size-14 place-items-center rounded-full ${tone}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-7"
      >
        <path d={path} />
      </svg>
    </span>
  );
}

function Message({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <div className="panel mx-auto max-w-lg px-6 py-10 text-center sm:px-10">
      {icon}
      <h1 className="page-title t-title mt-5">{title}</h1>
      <div className="mt-4 text-zinc-600">{children}</div>
      <div className="mt-8">{action}</div>
    </div>
  );
}

export default async function ConfirmCashOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ expired?: string; error?: string }>;
}) {
  const token = (await params).token.slice(0, 200);
  const { expired, error } = await searchParams;

  let preview: Preview | null = null;
  try {
    preview = await sf<Preview>(`/orders/confirm/${encodeURIComponent(token)}`);
  } catch (e) {
    if (!isNotFound(e)) throw e;
  }

  if (!preview || expired || preview.state === 'expired') {
    return (
      <Message
        icon={
          <Icon
            path="M12 8v4l2.5 2.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            tone="bg-amber-50 text-amber-700"
          />
        }
        title="This link has expired"
        action={
          <Link href="/" className="btn btn-strong inline-flex min-h-12 px-6 py-3 text-sm">
            Continue shopping
          </Link>
        }
      >
        <p>
          {preview
            ? `Order #${preview.order.number} was not confirmed in time, so it was cancelled.`
            : 'This confirmation link is not valid.'}{' '}
          You can place the order again from the store.
        </p>
      </Message>
    );
  }

  const { order } = preview;
  const money = (n: number) => formatMoney(n, order.currency);
  const due = order.total - order.giftCardAmount;

  if (preview.state === 'confirmed') {
    return (
      <Message
        icon={<Icon path="m5 12.5 4.5 4.5L19 7.5" tone="bg-emerald-50 text-emerald-700" />}
        title="Order confirmed"
        action={
          <Link
            href={preview.statusPath}
            className="btn btn-strong inline-flex min-h-12 px-6 py-3 text-sm"
          >
            Track your order
          </Link>
        }
      >
        <p>
          Order #{order.number} is confirmed and being prepared. You will pay{' '}
          <strong className="text-zinc-900">{money(due)}</strong> in cash when it arrives.
        </p>
      </Message>
    );
  }

  const a = order.shippingAddress;
  const deadline = preview.expiresAt
    ? new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      }).format(new Date(preview.expiresAt))
    : null;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="text-center">
        <p className="eyebrow text-zinc-500">Order #{order.number} · Cash on delivery</p>
        <h1 className="page-title t-title mt-2">Confirm your order</h1>
        <p className="mx-auto mt-3 max-w-xl text-zinc-600">
          One click and {order.storeName} starts packing. Check the details below, then confirm.
        </p>
      </div>

      {error ? (
        <p
          role="alert"
          className="mx-auto mt-6 max-w-xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800"
        >
          We could not confirm the order just now. Please try again in a moment.
        </p>
      ) : null}

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <section className="panel p-6 sm:p-8" aria-labelledby="confirm-heading">
          <h2 id="confirm-heading" className="text-lg font-semibold">
            Pay {money(due)} in cash on delivery
          </h2>
          <ul className="mt-5 space-y-3 text-sm text-zinc-700">
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-0.5 text-emerald-600">
                ✓
              </span>
              Keep the exact amount ready; the courier collects it at your door.
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="mt-0.5 text-emerald-600">
                ✓
              </span>
              We ship only after you confirm, so nobody can place orders in your name.
            </li>
            {deadline ? (
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-0.5 text-amber-600">
                  !
                </span>
                <span>
                  Confirm before <strong className="text-zinc-900">{deadline}</strong>, or the order
                  is cancelled automatically.
                </span>
              </li>
            ) : null}
          </ul>

          <form
            method="post"
            action={`/orders/confirm/${encodeURIComponent(token)}/submit`}
            className="mt-8"
          >
            <button
              type="submit"
              className="btn btn-strong min-h-12 w-full px-6 py-3 text-sm sm:w-auto"
            >
              Yes, confirm my order
            </button>
          </form>

          <div className="mt-8 border-t border-zinc-200 pt-6">
            <h3 className="eyebrow text-zinc-500">Delivering to</h3>
            <address className="mt-2 text-sm leading-relaxed text-zinc-700 not-italic">
              <span className="font-medium text-zinc-900">{a.name}</span>
              <br />
              {a.line1}
              {a.line2 ? `, ${a.line2}` : ''}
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
          </div>

          <p className="mt-8 text-sm text-zinc-500">
            Didn&rsquo;t place this order? Ignore this page; it will be cancelled automatically.
          </p>
        </section>

        <aside className="panel h-fit p-6" aria-labelledby="items-heading">
          <h2 id="items-heading" className="text-lg font-semibold">
            Items
          </h2>
          <ul className="mt-4 divide-y divide-zinc-100 text-sm">
            {order.lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3.5 py-3">
                <LineThumb src={l.imageUrl} quantity={l.quantity} size="size-14" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-zinc-900">{l.title}</span>
                  {l.variantTitle && l.variantTitle !== 'Default' ? (
                    <span className="block text-zinc-500">{l.variantTitle}</span>
                  ) : null}
                  <span className="block text-zinc-500">Qty {l.quantity}</span>
                </span>
                <span className="shrink-0 tabular-nums">{money(l.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-zinc-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-zinc-600">Subtotal</dt>
              <dd className="tabular-nums">{money(order.subtotal)}</dd>
            </div>
            {order.discountTotal > 0 ? (
              <div className="flex justify-between">
                <dt className="text-zinc-600">Discount</dt>
                <dd className="tabular-nums">−{money(order.discountTotal)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-zinc-600">Shipping</dt>
              <dd className="tabular-nums">{money(order.shippingTotal)}</dd>
            </div>
            {order.taxTotal > 0 && !order.taxesIncluded ? (
              <div className="flex justify-between">
                <dt className="text-zinc-600">Tax</dt>
                <dd className="tabular-nums">{money(order.taxTotal)}</dd>
              </div>
            ) : null}
            {order.giftCardAmount > 0 ? (
              <div className="flex justify-between">
                <dt className="text-zinc-600">Gift card</dt>
                <dd className="tabular-nums">−{money(order.giftCardAmount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-zinc-200 pt-3 text-base font-semibold">
              <dt>Pay on delivery</dt>
              <dd className="tabular-nums">{money(due)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
