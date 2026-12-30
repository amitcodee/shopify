'use client';

import {
  WHATSAPP_MESSAGE_LABELS,
  type WhatsappMessageKind,
  type WhatsappOrderInfo,
} from '@repo/contracts';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { buttonClass, Card } from '@/components/ui';
import { sendOrderWhatsappAction } from '../../settings/whatsapp/actions';

const STATUS_TEXT = { PENDING: 'Sending…', SENT: 'Sent', FAILED: 'Not sent' } as const;

/** Send an order update on WhatsApp by hand, and see what already went out. */
export function WhatsappCard({
  storeId,
  orderId,
  info,
  canSend,
}: {
  storeId: string;
  orderId: string;
  info: WhatsappOrderInfo;
  canSend: boolean;
}) {
  const [kind, setKind] = useState<WhatsappMessageKind | ''>(info.kinds.at(-1) ?? '');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function send() {
    if (!kind) return;
    setError(null);
    setDone(false);
    startTransition(async () => {
      const result = await sendOrderWhatsappAction(storeId, orderId, kind);
      if (result.ok) setDone(true);
      else setError(result.error);
    });
  }

  return (
    <Card title="WhatsApp">
      {!info.ready ? (
        <p className="text-sm text-slate-600">
          Send order updates from your own WhatsApp number.{' '}
          <Link
            href={`/s/${storeId}/settings/whatsapp`}
            className="font-medium text-indigo-600 hover:underline"
          >
            Connect WhatsApp
          </Link>
        </p>
      ) : !info.recipient ? (
        <p className="text-sm text-slate-600">
          This order has no mobile number that WhatsApp can reach.
        </p>
      ) : info.kinds.length === 0 ? (
        <p className="text-sm text-slate-600">There is nothing to send for this order yet.</p>
      ) : canSend ? (
        <div className="space-y-3">
          <label className="block text-sm text-slate-800">
            Message to +{info.recipient}
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as WhatsappMessageKind)}
              className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              {info.kinds.map((k) => (
                <option key={k} value={k}>
                  {WHATSAPP_MESSAGE_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={pending || !kind}
            onClick={send}
          >
            {pending ? 'Sending…' : 'Send on WhatsApp'}
          </button>
          <p aria-live="polite" className="text-xs text-slate-500">
            {done ? 'Queued. It goes out in a few seconds; the timeline shows the result.' : ''}
          </p>
          {error ? (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
      {info.messages.length > 0 ? (
        <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
          {info.messages.slice(0, 6).map((m) => (
            <li key={m.id} className="flex justify-between gap-3">
              <span>{WHATSAPP_MESSAGE_LABELS[m.kind as WhatsappMessageKind] ?? m.kind}</span>
              <span className={m.status === 'FAILED' ? 'text-red-600' : ''} title={m.error ?? ''}>
                {STATUS_TEXT[m.status]}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
