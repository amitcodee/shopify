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
  const orders = (
    await Promise.all(
      orderIds.map((id) =>
        api<OrderDetail>(`/admin/stores/${storeId}/orders/${id}`).catch((error: unknown) => {
          if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
            return null;
          }
          throw error;
        }),
      ),
    )
  )
    .filter((o): o is OrderDetail => o !== null)
    .sort((a, b) => a.number - b.number);
  if (orders.length === 0) notFound();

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
          <PrintButton />
        </div>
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
