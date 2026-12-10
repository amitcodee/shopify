import type { OrderDetail } from '@repo/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { getStore } from '@/lib/session';
import { PrintButton } from './print-button';
import { PackingSlip } from '../../slip';

export const metadata: Metadata = { title: 'Packing slip' };

/** A printable packing slip: what to put in the box and where it goes. No prices. */
export default async function PackingSlipPage({
  params,
}: {
  params: Promise<{ storeId: string; orderId: string }>;
}) {
  const { storeId, orderId } = await params;
  const store = await getStore(storeId);
  const order = await api<OrderDetail>(`/admin/stores/${storeId}/orders/${orderId}`).catch(
    (error: unknown) => {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
      throw error;
    },
  );

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-8 py-10">
        <div className="mb-8 flex items-center justify-between print:hidden">
          <Link
            href={`/s/${storeId}/orders/${orderId}`}
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            ← Order #{order.number}
          </Link>
          <PrintButton />
        </div>

        <PackingSlip storeName={store.name} order={order} />
      </div>
    </div>
  );
}
