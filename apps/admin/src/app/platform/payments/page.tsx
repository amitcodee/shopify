import { formatMoney, type PlatformPaymentKind, type PlatformPaymentPage } from '@repo/contracts';
import Link from 'next/link';
import {
  Badge,
  buttonClass,
  EmptyState,
  formatDateTime,
  inputClass,
  linkClass,
  PageHeader,
  Pagination,
  Table,
  Td,
  ViewTabs,
} from '@/components/ui';
import { api } from '@/lib/api';
import { moneyList, Stat, statusLabel, statusTone } from '../parts';

const KINDS: { kind: PlatformPaymentKind; label: string; statuses: string[] }[] = [
  { kind: 'subscriptions', label: 'Subscriptions', statuses: ['PAID', 'OPEN', 'VOID'] },
  { kind: 'templates', label: 'Template purchases', statuses: ['PAID', 'PENDING', 'FAILED'] },
  {
    kind: 'sales',
    label: 'Store sales',
    statuses: ['SUCCEEDED', 'PENDING', 'FAILED', 'CANCELLED'],
  },
];

export default async function PlatformPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; q?: string; status?: string; page?: string }>;
}) {
  const params = await searchParams;
  const current = KINDS.find((k) => k.kind === params.kind) ?? KINDS[0]!;
  const { q, status } = params;
  const data = await api<PlatformPaymentPage>('/platform/payments', {
    query: { kind: current.kind, q, status, page: Number(params.page) || 1 },
  });
  const sum = data.summary;
  const href = (extra: Record<string, string | undefined>) =>
    `/platform/payments?${new URLSearchParams(
      Object.entries({ kind: current.kind, q, status, ...extra }).filter(
        (e): e is [string, string] => Boolean(e[1]),
      ),
    )}`;

  return (
    <>
      <PageHeader
        title="Payments"
        description="Every money movement on the platform: plan subscriptions and premium templates (your revenue), and sales merchants take through their own gateways."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Platform revenue (all time)"
          value={moneyList(sum.platformRevenueAllTime)}
          hint="Paid subscriptions + templates · test payments not counted"
        />
        <Stat label="Platform revenue (30 days)" value={moneyList(sum.platformRevenue30d)} />
        <Stat
          label="Merchant sales (all time)"
          value={moneyList(sum.salesAllTime)}
          hint={`Refunded ${moneyList(sum.refundsAllTime)} · test payments not counted`}
        />
        <Stat
          label="Merchant sales (30 days)"
          value={moneyList(sum.sales30d)}
          hint="Live payments only"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ViewTabs
          label="Payment type"
          items={KINDS.map((k) => ({
            label: k.label,
            href: `/platform/payments?kind=${k.kind}`,
            active: k.kind === current.kind,
            count: sum.counts[k.kind],
          }))}
        />
        <form action="/platform/payments" className="flex flex-wrap gap-2">
          <input type="hidden" name="kind" value={current.kind} />
          <label htmlFor="payment-search" className="sr-only">
            Search by store
          </label>
          <input
            id="payment-search"
            name="q"
            defaultValue={q}
            placeholder="Store name or address"
            className={`${inputClass} w-full sm:w-56`}
          />
          <label htmlFor="payment-status" className="sr-only">
            Status
          </label>
          <select
            id="payment-status"
            name="status"
            defaultValue={status ?? ''}
            className={`${inputClass} w-auto`}
          >
            <option value="">All statuses</option>
            {current.statuses.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          <button type="submit" className={buttonClass('secondary', 'sm')}>
            Filter
          </button>
        </form>
      </div>

      {data.items.length === 0 ? (
        <EmptyState title="No payments found" />
      ) : (
        <>
          <Table
            head={[
              'Store',
              'Details',
              'Amount',
              ...(current.kind === 'sales' ? ['Platform fee', 'Refunded'] : []),
              'Status',
              'Provider',
              'Date',
            ]}
          >
            {data.items.map((p) => (
              <tr key={p.id}>
                <Td>
                  {p.store ? (
                    <>
                      <Link href={`/platform/stores/${p.store.id}`} className={linkClass}>
                        {p.store.name}
                      </Link>
                      <p className="text-xs text-slate-500">{p.store.subdomain}</p>
                    </>
                  ) : (
                    <span className="text-slate-500">Erased store</span>
                  )}
                </Td>
                <Td>{p.description}</Td>
                <Td className="font-medium tabular-nums">{formatMoney(p.amount, p.currency)}</Td>
                {current.kind === 'sales' ? (
                  <>
                    <Td className="tabular-nums">{formatMoney(p.fee, p.currency)}</Td>
                    <Td className="tabular-nums">
                      {p.refunded ? formatMoney(p.refunded, p.currency) : '—'}
                    </Td>
                  </>
                ) : null}
                <Td>
                  <Badge tone={statusTone(p.status)}>{statusLabel(p.status)}</Badge>
                </Td>
                <Td>
                  <p>{p.provider ?? '—'}</p>
                  {p.providerRef ? (
                    <p
                      className="max-w-40 truncate font-mono text-xs text-slate-500"
                      title={p.providerRef}
                    >
                      {p.providerRef}
                    </p>
                  ) : null}
                </Td>
                <Td>{formatDateTime(p.createdAt)}</Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            hrefFor={(n) => href({ page: String(n) })}
          />
        </>
      )}
    </>
  );
}
