import { MarkSeen } from '@/components/notifications-bell';
import type { SupportStaff, SupportTicketPage } from '@repo/contracts';
import Link from 'next/link';
import {
  categoryLabel,
  PRIORITY_OPTIONS,
  TicketPriorityBadge,
  TicketStatusBadge,
} from '@/components/support';
import {
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  Table,
  Td,
  ViewTabs,
} from '@/components/ui';
import { api } from '@/lib/api';
import { FilterBar, FilterSelect, queryOf, SearchBox, storeOptions } from '../commerce-parts';

const VIEWS = [
  { key: 'OPEN', label: 'Needs reply' },
  { key: 'PENDING', label: 'Waiting on merchant' },
  { key: 'RESOLVED', label: 'Resolved' },
  { key: 'CLOSED', label: 'Closed' },
  { key: 'all', label: 'All' },
] as const;

export default async function PlatformSupportPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    assignee?: string;
    priority?: string;
    storeId?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const { status = 'OPEN', assignee, priority, storeId, q, page } = await searchParams;
  const current = VIEWS.find((v) => v.key === status) ?? VIEWS[0];
  const filters = { assignee, priority, storeId, q };
  const [tickets, staff, stores] = await Promise.all([
    api<SupportTicketPage>('/platform/support/tickets', {
      query: {
        ...filters,
        status: current.key === 'all' ? undefined : current.key,
        page: Number(page) || 1,
      },
    }),
    api<SupportStaff>('/platform/support/staff'),
    storeOptions(storeId),
  ]);
  const hrefWith = (extra: Record<string, string | undefined>) =>
    `/platform/support${queryOf({ status: current.key, ...filters, ...extra })}`;
  const count: Record<(typeof VIEWS)[number]['key'], number> = {
    ...tickets.counts,
    all: Object.values(tickets.counts).reduce((a, b) => a + b, 0),
  };

  return (
    <>
      <MarkSeen scope={'platform'} list="tickets" />
      <PageHeader
        title="Support tickets"
        description="Questions from merchants. Highest priority first, then the longest waiting."
      />
      <div className="mb-4">
        <ViewTabs
          label="Ticket status"
          items={VIEWS.map((v) => ({
            label: v.label,
            href: hrefWith({ status: v.key, page: undefined }),
            active: v.key === current.key,
            count: count[v.key],
          }))}
        />
      </div>
      <FilterBar action="/platform/support" active={Object.values(filters).some(Boolean)}>
        <input type="hidden" name="status" value={current.key} />
        <SearchBox defaultValue={q} placeholder="Ticket number or subject" label="Search tickets" />
        <FilterSelect
          name="assignee"
          label="Anyone"
          defaultValue={assignee}
          options={[
            { value: 'me', label: 'Assigned to me' },
            { value: 'unassigned', label: 'Unassigned' },
            ...staff.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <FilterSelect
          name="priority"
          label="Any priority"
          defaultValue={priority}
          options={PRIORITY_OPTIONS}
        />
        <FilterSelect
          name="storeId"
          label="All stores"
          defaultValue={storeId}
          options={stores.map((s) => ({ value: s.id, label: s.name }))}
        />
      </FilterBar>
      {tickets.items.length ? (
        <>
          <Table head={['Ticket', 'Store', 'Status', 'Assignee', 'Last message']}>
            {tickets.items.map((t) => (
              <tr key={t.id}>
                <Td>
                  <Link
                    href={`/platform/support/${t.id}`}
                    className="font-medium text-slate-900 hover:underline"
                  >
                    #{t.number} · {t.subject}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {categoryLabel(t.category)} · {t.messageCount}{' '}
                    {t.messageCount === 1 ? 'message' : 'messages'}
                  </p>
                </Td>
                <Td>
                  <Link
                    href={`/platform/stores/${t.store.id}`}
                    className="text-slate-700 hover:underline"
                  >
                    {t.store.name}
                  </Link>
                  <p className="text-xs text-slate-500">{t.openedBy?.email}</p>
                </Td>
                <Td>
                  <span className="flex flex-wrap gap-1.5">
                    <TicketStatusBadge status={t.status} staff />
                    <TicketPriorityBadge priority={t.priority} />
                  </span>
                </Td>
                <Td>{t.assignedTo?.name ?? <span className="text-slate-400">Unassigned</span>}</Td>
                <Td>
                  {formatDateTime(t.lastMessageAt)}
                  <p className="text-xs text-slate-500">
                    {t.lastFromStaff ? 'Support' : 'Merchant'}
                  </p>
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={tickets.page}
            pageSize={tickets.pageSize}
            total={tickets.total}
            hrefFor={(p) => hrefWith({ page: String(p) })}
          />
        </>
      ) : (
        <EmptyState
          icon="help"
          title={current.key === 'OPEN' ? 'Nothing waiting for a reply' : 'No tickets here'}
          description="Tickets merchants open from their store admin appear here."
        />
      )}
    </>
  );
}
