import { formatMoney, type PlatformSystem } from '@repo/contracts';
import Link from 'next/link';
import { DashPanel, KpiCard } from '@/components/dash';
import {
  Badge,
  EmptyState,
  formatDateTime,
  linkClass,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';

const ago = (value: string | null) => (value ? formatDateTime(value) : 'Never');

function Health({ ok, warn }: { ok: boolean; warn?: boolean }) {
  return ok ? (
    <Badge tone="green">Healthy</Badge>
  ) : warn ? (
    <Badge tone="yellow">Check</Badge>
  ) : (
    <Badge tone="red">Failing</Badge>
  );
}

export default async function PlatformSystemPage() {
  const s = await api<PlatformSystem>('/platform/system');
  // An email or task waiting more than 15 minutes means the worker is not keeping up.
  const backlog =
    s.outbox.oldestPendingAt !== null &&
    Date.parse(s.generatedAt) - Date.parse(s.outbox.oldestPendingAt) > 15 * 60_000;

  return (
    <>
      <PageHeader
        title="System health"
        description={`Background work, outgoing webhooks and payment-provider events. Checked ${formatDateTime(s.generatedAt)}.`}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          icon="inbox"
          label="Emails & tasks"
          value={<Health ok={s.outbox.failed === 0 && !backlog} warn={s.outbox.failed === 0} />}
          footer={`${s.outbox.sent24h} sent in 24h · ${s.outbox.pending} waiting · ${s.outbox.failed} failed`}
        />
        <KpiCard
          icon="link"
          label="Merchant webhooks"
          value={<Health ok={s.webhooks.failed === 0} warn />}
          footer={`${s.webhooks.delivered24h} delivered in 24h · ${s.webhooks.pending} waiting · ${s.webhooks.failed} failed`}
        />
        <KpiCard
          icon="undo"
          label="Refunds"
          value={<Health ok={s.stuckRefunds.length === 0} warn />}
          footer={`${s.stuckRefunds.length} pending at the provider for over an hour`}
        />
        <KpiCard
          icon="card"
          label="Billing sync"
          value={<Health ok={s.billing.staleSubscriptions === 0} warn />}
          footer={`Last sync ${ago(s.billing.lastSyncedAt)} · ${s.billing.staleSubscriptions} not synced in 24h`}
        />
      </div>

      <div className="space-y-6">
        <DashPanel icon="globe" title="Payment provider events">
          {s.providerEvents.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              No webhook has been received from a provider yet.
            </p>
          ) : (
            <Table head={['Provider', 'Received (24h)', 'Unprocessed after 1h', 'Last received']}>
              {s.providerEvents.map((e) => (
                <tr key={e.provider}>
                  <Td className="capitalize">{e.provider}</Td>
                  <Td numeric>{e.received24h}</Td>
                  <Td numeric>
                    {e.unprocessed > 0 ? <Badge tone="red">{e.unprocessed}</Badge> : '0'}
                  </Td>
                  <Td>{ago(e.lastReceivedAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </DashPanel>

        <DashPanel icon="inbox" title="Failed emails and tasks">
          {s.outbox.recentFailures.length === 0 ? (
            <EmptyState title="Nothing has failed" />
          ) : (
            <Table head={['Type', 'Attempts', 'Last error', 'Created']}>
              {s.outbox.recentFailures.map((f) => (
                <tr key={f.id}>
                  <Td className="font-mono text-xs">{f.type}</Td>
                  <Td numeric>{f.attempts}</Td>
                  <Td className="text-xs text-red-700">
                    <span className="line-clamp-2 max-w-md">{f.lastError ?? '—'}</span>
                  </Td>
                  <Td>{formatDateTime(f.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </DashPanel>

        <DashPanel icon="link" title="Failed merchant webhooks">
          {s.webhooks.recentFailures.length === 0 ? (
            <EmptyState title="Every webhook was delivered" />
          ) : (
            <Table head={['Store', 'Topic', 'Response', 'Attempts', 'Created']}>
              {s.webhooks.recentFailures.map((w) => (
                <tr key={w.id}>
                  <Td>
                    {w.store ? (
                      <Link href={`/platform/stores/${w.store.id}`} className={linkClass}>
                        {w.store.name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </Td>
                  <Td className="font-mono text-xs">{w.topic}</Td>
                  <Td className="text-xs">
                    {w.lastStatusCode ? `HTTP ${w.lastStatusCode}` : null}
                    {w.lastError ? (
                      <span className="line-clamp-2 max-w-sm text-red-700">{w.lastError}</span>
                    ) : null}
                  </Td>
                  <Td numeric>{w.attempts}</Td>
                  <Td>{formatDateTime(w.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </DashPanel>

        <DashPanel icon="undo" title="Refunds waiting on the provider">
          {s.stuckRefunds.length === 0 ? (
            <EmptyState title="No refund is stuck" />
          ) : (
            <Table head={['Store', 'Amount', 'Requested']}>
              {s.stuckRefunds.map((r) => (
                <tr key={r.id}>
                  <Td>
                    {r.store ? (
                      <Link href={`/platform/stores/${r.store.id}`} className={linkClass}>
                        {r.store.name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </Td>
                  <Td numeric>{formatMoney(r.amount, r.currency)}</Td>
                  <Td>{formatDateTime(r.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </DashPanel>
      </div>
    </>
  );
}
