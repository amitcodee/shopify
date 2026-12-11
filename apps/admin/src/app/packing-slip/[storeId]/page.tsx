import type { OrderDetail } from '@repo/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { getStore } from '@/lib/session';
import { PackingSlip } from '../slip';
import { PrintButton } from './[orderId]/print-button';

export const metadata: Metadata = { title: 'Packing slips' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Packing slips for the orders picked on the order list, one per printed page. */
export default async function PackingSlipsPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ ids?: string }>;
}) {
  const { storeId } = await params;
  const { ids = '' } = await searchParams;
  const orderIds = [...new Set(ids.split(','))].filter((id) => UUID.test(id)).slice(0, 100);
  if (orderIds.length === 0) notFound();
  const store = await getStore(storeId);
  // One call for all of them (not one per order), already in order-number order.
  const found = await api<OrderDetail[]>(
    `/admin/stores/${storeId}/orders/details?ids=${orderIds.join(',')}`,
  ).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 400) return [];
    throw error;
  });
  if (found.length === 0) notFound();
  // A cancelled or still-unpaid order must not be packed: its slip would look like any other.
  const held = found.filter((o) => o.status === 'CANCELLED' || o.status === 'PENDING_PAYMENT');
  const orders = found.filter((o) => !held.includes(o));

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-8 py-10">
        <div className="mb-8 flex items-center justify-between print:hidden">
          <Link
            href={`/s/${storeId}/orders`}
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            ← Orders
          </Link>
          <p className="text-sm text-slate-600">
            {orders.length} packing {orders.length === 1 ? 'slip' : 'slips'}
          </p>
          {orders.length > 0 ? <PrintButton /> : null}
        </div>
        {held.length > 0 ? (
          <p
            role="status"
            className="mb-8 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden"
          >
            Not included, do not ship:{' '}
            {held
              .map((o) => `#${o.number} (${o.status === 'CANCELLED' ? 'cancelled' : 'not paid'})`)
              .join(', ')}
            .
          </p>
        ) : null}
        {orders.map((order, i) => (
          <section
            key={order.id}
            className={
              i < orders.length - 1
                ? 'mb-12 border-b border-dashed border-slate-300 pb-12 print:mb-0 print:border-0 print:pb-0 print:break-after-page'
                : ''
            }
          >
            <PackingSlip storeName={store.name} order={order} />
          </section>
        ))}
      </div>
    </div>
  );
}
