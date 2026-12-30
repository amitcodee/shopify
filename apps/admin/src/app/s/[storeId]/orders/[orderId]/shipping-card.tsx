'use client';

import type { ShippingOrderInfo } from '@repo/contracts';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { buttonClass, Card } from '@/components/ui';
import { sendOrderToShippingAction } from '../../settings/courier-updates/shipping-actions';

/** Whether this order is in the store's Shiprocket panel, and a button to send it there. */
export function ShippingCard({
  storeId,
  orderId,
  info,
  canSend,
}: {
  storeId: string;
  orderId: string;
  info: ShippingOrderInfo;
  canSend: boolean;
}) {
  const [current, setCurrent] = useState(info);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const push = current.push;

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await sendOrderToShippingAction(storeId, orderId);
      if (result.ok) setCurrent(result.data);
      else setError(result.error);
    });
  }

  return (
    <Card title="Shiprocket">
      <div className="space-y-3 text-sm text-slate-700">
        {push?.status === 'SENT' ? (
          <p>
            In your Shiprocket panel
            {push.externalOrderId ? ` (Shiprocket order ${push.externalOrderId})` : ''}. Choose the
            courier and print the label there.
          </p>
        ) : push?.status === 'PENDING' ? (
          <p>Being sent to Shiprocket. Refresh in a moment; the timeline shows the result.</p>
        ) : push?.status === 'FAILED' ? (
          <p role="alert" className="text-red-700">
            Not sent: {push.error ?? 'Shiprocket refused the order.'}
          </p>
        ) : (
          <p>Not in Shiprocket yet.</p>
        )}
        {current.canSend && canSend ? (
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={pending}
            onClick={send}
          >
            {pending ? 'Sending…' : push ? 'Send again' : 'Send to Shiprocket'}
          </button>
        ) : null}
        {!current.ready ? (
          <p>
            <Link
              href={`/s/${storeId}/settings/courier-updates`}
              className="font-medium text-indigo-600 hover:underline"
            >
              Finish the Shiprocket setup
            </Link>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
