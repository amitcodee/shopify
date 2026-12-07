import type { AuditLogEntry, Paginated } from '@repo/contracts';
import type { ReactNode } from 'react';
import { SheetButton } from '@/components/sheet';
import {
  Badge,
  type BadgeTone,
  DescriptionList,
  EmptyState,
  formatDateTime,
  Pagination,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';

/** "product.variant_image_set" -> "Product variant image set". */
function actionLabel(action: string): string {
  const text = action.replaceAll('.', ' ').replaceAll('_', ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Colour by what happened: removals red, additions green, money blue, the rest grey. */
function actionTone(action: string): BadgeTone {
  const verb = action.split('.').pop() ?? action;
  if (/(deleted|removed|revoked|cancelled|closed|disconnected|redacted|ended)$/.test(verb)) {
    return 'red';
  }
  if (/(created|added|joined|invited|issued|started|activated|verified|reopened)$/.test(verb)) {
    return 'green';
  }
  if (/^(order|payments|billing|gift_card|template)\b/.test(action)) return 'blue';
  return 'gray';
}

/** "shippingAddress" / "max_amount" -> "Shipping address" / "Max amount". */
function fieldLabel(key: string): string {
  const text = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function relativeTime(value: string): string {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')
  ).toUpperCase();
}

function DetailValue({ value }: { value: unknown }): ReactNode {
  if (value === null || value === undefined || value === '') {
    return <span className="text-slate-400">—</span>;
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value) && value.every((v) => typeof v !== 'object' || v === null)) {
    return value.length ? (
      value.map(String).join(', ')
    ) : (
      <span className="text-slate-400">None</span>
    );
  }
  return (
    <pre className="overflow-x-auto rounded-md bg-slate-50 p-2 text-xs leading-5 text-slate-700">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function EntryDetails({ entry }: { entry: AuditLogEntry }) {
  const data = entry.data;
  const fields =
    data && typeof data === 'object' && !Array.isArray(data)
      ? Object.entries(data as Record<string, unknown>)
      : null;
  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">Event</h3>
        <DescriptionList
          items={[
            {
              term: 'Action',
              detail: <Badge tone={actionTone(entry.action)}>{actionLabel(entry.action)}</Badge>,
            },
            { term: 'When', detail: formatDateTime(entry.createdAt) },
            {
              term: 'Who',
              detail: entry.actor ? (
                <>
                  {entry.actor.name}
                  <span className="block text-xs text-slate-500">{entry.actor.email}</span>
                </>
              ) : (
                'System'
              ),
            },
            { term: 'Record', detail: fieldLabel(entry.entityType) },
            ...(entry.entityId
              ? [{ term: 'Record ID', detail: <code className="text-xs">{entry.entityId}</code> }]
              : []),
            ...(entry.ipAddress
              ? [{ term: 'IP address', detail: <code className="text-xs">{entry.ipAddress}</code> }]
              : []),
            { term: 'Event code', detail: <code className="text-xs">{entry.action}</code> },
          ]}
        />
      </section>
      <section>
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Details
        </h3>
        {fields && fields.length > 0 ? (
          <DescriptionList
            items={fields.map(([key, value]) => ({
              term: fieldLabel(key),
              detail: <DetailValue value={value} />,
            }))}
          />
        ) : data !== null && data !== undefined && !fields ? (
          <DetailValue value={data} />
        ) : (
          <p className="text-sm text-slate-500">No extra details were recorded for this event.</p>
        )}
      </section>
    </div>
  );
}

export default async function AuditLogPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { storeId } = await params;
  const page = Number((await searchParams).page ?? '1') || 1;
  const log = await api<Paginated<AuditLogEntry>>(`/admin/stores/${storeId}/audit-logs`, {
    query: { page, pageSize: 50 },
  });

  if (log.items.length === 0) {
    return (
      <EmptyState
        icon="activity"
        title="No activity yet"
        description="Changes you and your staff make to the store will be listed here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        {log.total.toLocaleString('en-IN')} {log.total === 1 ? 'event' : 'events'}, newest first.
      </p>
      <Table
        head={[
          'When',
          'Who',
          'Action',
          <span key="view" className="sr-only">
            Details
          </span>,
        ]}
      >
        {log.items.map((entry) => (
          <tr key={entry.id} className="hover:bg-slate-50">
            <Td className="whitespace-nowrap">
              <span className="block font-medium text-slate-900">
                {relativeTime(entry.createdAt)}
              </span>
              <span className="block text-xs text-slate-500">
                {formatDateTime(entry.createdAt)}
              </span>
            </Td>
            <Td>
              {entry.actor ? (
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white"
                  >
                    {initials(entry.actor.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">
                      {entry.actor.name}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {entry.actor.email}
                    </span>
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-500"
                  >
                    SYS
                  </span>
                  <span className="text-slate-500">System</span>
                </div>
              )}
            </Td>
            <Td>
              <Badge tone={actionTone(entry.action)}>{actionLabel(entry.action)}</Badge>
            </Td>
            <Td className="text-right whitespace-nowrap">
              <SheetButton
                label="View"
                icon="eye"
                variant="secondary"
                size="sm"
                title={actionLabel(entry.action)}
                description={`${entry.actor ? entry.actor.name : 'System'} · ${formatDateTime(entry.createdAt)}`}
              >
                <EntryDetails entry={entry} />
              </SheetButton>
            </Td>
          </tr>
        ))}
      </Table>
      <Pagination
        page={log.page}
        pageSize={log.pageSize}
        total={log.total}
        hrefFor={(p) => `/s/${storeId}/settings/audit-log?page=${p}`}
      />
    </div>
  );
}
