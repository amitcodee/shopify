import type { OrderInvoice, PublicOrder } from '@repo/contracts';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CancelOrder } from '@/components/cancel-order';
import { OrderView } from '@/components/order-view';
import { sf, StorefrontApiError } from '@/lib/api';
import { getCustomerToken } from '@/lib/shop';
import { cancelOrderAction } from './actions';
import { Returns } from './returns';

export const metadata = { title: 'Order details', robots: { index: false, follow: false } };

export default async function AccountOrderPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const customerToken = await getCustomerToken();
  if (!customerToken) redirect('/account/login');
  if (!/^\d{1,9}$/.test(number)) notFound();
  let order: PublicOrder;
  try {
    order = await sf<PublicOrder>(`/customers/me/orders/${number}`, { customerToken });
  } catch (error) {
    if (error instanceof StorefrontApiError && error.status === 401) redirect('/account/login');
    if (error instanceof StorefrontApiError && error.status === 404) notFound();
    throw error;
  }
  // The GST invoice lives behind the order's status link.
  const invoice = order.statusPath
    ? await sf<OrderInvoice>(`${order.statusPath}/invoice`).catch(() => null)
    : null;
  const actions =
    order.canCancel || invoice ? (
      <>
        {invoice && order.statusPath ? (
          <Link
            href={`${order.statusPath}/invoice`}
            className="inline-flex items-center gap-2 rounded-[var(--btn-radius,0.5rem)] border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:border-zinc-900"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              className="size-4"
              aria-hidden="true"
            >
              <path
                d="M10 3v10m0 0-4-4m4 4 4-4M4 15v2h12v-2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Download invoice
          </Link>
        ) : null}
        {order.canCancel ? (
          <CancelOrder action={cancelOrderAction.bind(null, order.number)} />
        ) : null}
      </>
    ) : null;
  return (
    <>
      <Link href="/account/orders" className="text-sm text-zinc-500 hover:underline">
        ← My orders
      </Link>
      <h1 className="page-title t-title mt-2 mb-8">Order #{order.number}</h1>
      <OrderView order={order} actions={actions} />
      <Returns order={order} />
    </>
  );
}
