import type { SupportTicketPage } from '@repo/contracts';
import Link from 'next/link';
import { categoryLabel, TicketPriorityBadge, TicketStatusBadge } from '@/components/support';
import {
  ButtonLink,
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  Table,
  Td,
  ViewTabs,
} from '@/components/ui';
import { api } from '@/lib/api';

const VIEWS = [
  { key: 'active', label: 'Open' },
  { key: 'RESOLVED', label: 'Resolved' },
  { key: 'CLOSED', label: 'Closed' },
  { key: 'all', label: 'All' },
] as const;

export default async function SupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ view?: string; page?: string }>;
}) {
  const { storeId } = await params;
  const { view = 'active', page } = await searchParams;
  const current = VIEWS.find((v) => v.key === view) ?? VIEWS[0];
  const tickets = await api<SupportTicketPage>(`/admin/stores/${storeId}/support/tickets`, {
    query: { status: current.key === 'all' ? undefined : current.key, page: Number(page) || 1 },
  });
  const base = `/s/${storeId}/support`;
  const count = {
    active: tickets.counts.OPEN + tickets.counts.PENDING,
    RESOLVED: tickets.counts.RESOLVED,
    CLOSED: tickets.counts.CLOSED,
    all: Object.values(tickets.counts).reduce((a, b) => a + b, 0),
  };
  return (
    <>
      <PageHeader
        title="Help & support"
        description="Ask the platform team for help with this store. We reply here and by email."
        actions={<ButtonLink href={`${base}/new`}>New ticket</ButtonLink>}
      />
      <div className="mb-4">
        <ViewTabs
          label="Ticket views"
          items={VIEWS.map((v) => ({
            label: v.label,
            href: `${base}?view=${v.key}`,
            active: v.key === current.key,
            count: count[v.key],
          }))}
        />
      </div>
      {tickets.items.length ? (
        <>
          <Table head={['Ticket', 'Topic', 'Status', 'Last update']}>
            {tickets.items.map((t) => (
              <tr key={t.id}>
                <Td>
                  <Link
                    href={`${base}/${t.id}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    #{t.number} · {t.subject}
                  </Link>
                  <p className="text-xs text-slate-500">
                    Opened by {t.openedBy?.name ?? 'a former staff member'}
                  </p>
                </Td>
                <Td>{categoryLabel(t.category)}</Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    <TicketStatusBadge status={t.status} />
                    <TicketPriorityBadge priority={t.priority} />
                  </span>
                </Td>
                <Td>
                  {formatDateTime(t.lastMessageAt)}
                  {t.lastFromStaff && t.status === 'PENDING' ? (
                    <p className="text-xs font-medium text-indigo-700">Support replied</p>
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={tickets.page}
            pageSize={tickets.pageSize}
            total={tickets.total}
            hrefFor={(p) => `${base}?view=${current.key}&page=${p}`}
          />
        </>
      ) : (
        <EmptyState
          icon="help"
          title={current.key === 'active' ? 'No open tickets' : 'No tickets here'}
          description="Stuck on payments, a domain, an order or anything else? Open a ticket and the platform team will get back to you."
          action={<ButtonLink href={`${base}/new`}>New ticket</ButtonLink>}
        />
      )}
    </>
  );
}
