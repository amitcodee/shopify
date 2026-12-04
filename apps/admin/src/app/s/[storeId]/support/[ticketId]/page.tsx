import type { SupportTicket } from '@repo/contracts';
import {
  categoryLabel,
  SupportThread,
  TicketPriorityBadge,
  TicketStatusBadge,
} from '@/components/support';
import { buttonClass, Card, formatDateTime, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { resolveTicketAction } from '../actions';
import { ReplyForm } from './reply-form';

export default async function TicketPage({
  params,
}: {
  params: Promise<{ storeId: string; ticketId: string }>;
}) {
  const { storeId, ticketId } = await params;
  const t = await api<SupportTicket>(`/admin/stores/${storeId}/support/tickets/${ticketId}`);
  const base = `/s/${storeId}/support`;
  const open = t.status === 'OPEN' || t.status === 'PENDING';
  return (
    <>
      <PageHeader
        title={`#${t.number} · ${t.subject}`}
        back={{ href: base, label: 'Help & support' }}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <TicketStatusBadge status={t.status} />
            <TicketPriorityBadge priority={t.priority} />
            <span className="text-sm text-slate-500">
              {categoryLabel(t.category)} · opened {formatDateTime(t.createdAt)}
            </span>
          </span>
        }
        actions={
          open ? (
            <form action={resolveTicketAction.bind(null, storeId, t.id)}>
              <button type="submit" className={buttonClass('secondary')}>
                Mark as resolved
              </button>
            </form>
          ) : null
        }
      />
      <div className="max-w-3xl space-y-6">
        <SupportThread
          messages={t.messages}
          attachmentHref={(id) => `${base}/${t.id}/attachments/${id}`}
        />
        {t.status === 'CLOSED' ? (
          <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            This ticket is closed. Open a new ticket if you still need help.
          </p>
        ) : (
          <Card title={t.status === 'RESOLVED' ? 'Reopen with a reply' : 'Reply'}>
            <ReplyForm storeId={storeId} ticketId={t.id} />
          </Card>
        )}
      </div>
    </>
  );
}
