import type { SupportStaff, SupportTicket } from '@repo/contracts';
import Link from 'next/link';
import {
  categoryLabel,
  SupportThread,
  TicketPriorityBadge,
  TicketStatusBadge,
} from '@/components/support';
import { ButtonLink, Card, DescriptionList, formatDateTime, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { ManageTicketForm, StaffReplyForm } from './ticket-forms';

export default async function PlatformTicketPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  const [t, staff] = await Promise.all([
    api<SupportTicket>(`/platform/support/tickets/${ticketId}`),
    api<SupportStaff>('/platform/support/staff'),
  ]);
  return (
    <>
      <PageHeader
        title={`#${t.number} · ${t.subject}`}
        back={{ href: '/platform/support', label: 'Support tickets' }}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <TicketStatusBadge status={t.status} staff />
            <TicketPriorityBadge priority={t.priority} />
            <span className="text-sm text-slate-500">{categoryLabel(t.category)}</span>
          </span>
        }
        actions={
          <ButtonLink href={`/platform/stores/${t.store.id}`} variant="secondary">
            Store details
          </ButtonLink>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <SupportThread
            staff
            messages={t.messages}
            attachmentHref={(id) => `/platform/support/${t.id}/attachments/${id}`}
          />
          <Card title="Reply">
            <StaffReplyForm ticketId={t.id} />
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Ticket">
            <ManageTicketForm
              ticketId={t.id}
              status={t.status}
              priority={t.priority}
              assignedToId={t.assignedTo?.id ?? null}
              staff={staff}
            />
          </Card>
          <Card title="Merchant">
            <DescriptionList
              items={[
                {
                  term: 'Store',
                  detail: (
                    <Link href={`/platform/stores/${t.store.id}`} className="hover:underline">
                      {t.store.name}
                    </Link>
                  ),
                },
                {
                  term: 'Opened by',
                  detail: t.openedBy ? `${t.openedBy.name} (${t.openedBy.email})` : 'Deleted user',
                },
                { term: 'Opened', detail: formatDateTime(t.createdAt) },
                ...(t.resolvedAt
                  ? [{ term: 'Resolved', detail: formatDateTime(t.resolvedAt) }]
                  : []),
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
