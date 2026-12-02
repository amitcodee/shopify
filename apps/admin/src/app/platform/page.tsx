import { formatMoney, type PlatformOverview } from '@repo/contracts';
import Link from 'next/link';
import { DashPanel, KpiCard, TrendPill } from '@/components/dash';
import { Icon, type IconName } from '@/components/icons';
import { Badge, formatDateTime, linkClass, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { CountBars } from './count-bars';
import { moneyList, statusLabel, statusTone } from './parts';

/** Change between two periods as a fraction; null when there is nothing to compare against. */
function change(now: number, before: number): number | null {
  if (before === 0) return now === 0 ? 0 : null;
  return (now - before) / before;
}

function inr(list: { currency: string; amount: number }[]): number {
  return list.find((m) => m.currency === 'INR')?.amount ?? 0;
}

function Trend({ now, before }: { now: number; before: number }) {
  const value = change(now, before);
  return (
    <span className="flex items-center gap-2">
      {value === null ? <span className="text-slate-400">new</span> : <TrendPill value={value} />}
      <span>vs previous 30 days</span>
    </span>
  );
}

const FUNNEL: {
  key: keyof PlatformOverview['funnel'];
  label: string;
  billing: string;
  color: string;
}[] = [
  { key: 'trialing', label: 'On trial', billing: 'trialing', color: 'bg-sky-500' },
  { key: 'paying', label: 'Paying', billing: 'paying', color: 'bg-emerald-500' },
  { key: 'comped', label: 'Free (assigned)', billing: 'comped', color: 'bg-indigo-400' },
  { key: 'pastDue', label: 'Past due', billing: 'past_due', color: 'bg-amber-500' },
  { key: 'expired', label: 'Expired', billing: 'expired', color: 'bg-red-500' },
  { key: 'cancelled', label: 'Cancelled', billing: 'cancelled', color: 'bg-slate-400' },
];

export default async function PlatformOverviewPage() {
  const o = await api<PlatformOverview>('/platform/overview');
  const funnelTotal = Math.max(
    1,
    FUNNEL.reduce((sum, f) => sum + o.funnel[f.key], 0),
  );
  const converted = o.funnel.paying + o.funnel.pastDue;
  const decided = converted + o.funnel.expired + o.funnel.cancelled;

  const attention: {
    count: number;
    label: string;
    href: string;
    icon: IconName;
    critical?: boolean;
  }[] = [
    {
      count: o.attention.billingLocked,
      label: 'stores paused for an unpaid plan',
      href: '/platform/stores?billing=locked',
      icon: 'alert',
      critical: true,
    },
    {
      count: o.attention.pastDue,
      label: 'subscriptions past due',
      href: '/platform/stores?billing=past_due',
      icon: 'card',
      critical: true,
    },
    {
      count: o.attention.trialsEndingSoon,
      label: 'trials ending in the next 7 days',
      href: '/platform/stores?billing=trial_ending',
      icon: 'clock',
    },
    {
      count: o.attention.suspended,
      label: 'stores suspended',
      href: '/platform/stores?status=SUSPENDED',
      icon: 'warning',
    },
    {
      count: o.attention.stuckRefunds,
      label: 'refunds pending for over an hour',
      href: '/platform/system',
      icon: 'undo',
      critical: true,
    },
    {
      count: o.attention.failedEmails,
      label: 'emails and background tasks failed',
      href: '/platform/system',
      icon: 'inbox',
      critical: true,
    },
    {
      count: o.attention.failedWebhooks,
      label: 'merchant webhooks failed',
      href: '/platform/system',
      icon: 'link',
    },
    {
      count: o.attention.lockedUsers,
      label: 'accounts locked after failed sign-ins',
      href: '/platform/users',
      icon: 'customers',
    },
  ];
  const open = attention.filter((a) => a.count > 0);

  return (
    <>
      <PageHeader
        title="Platform overview"
        description="Growth, revenue and anything that needs you today. Money totals leave out sandbox (test) payments."
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          icon="chart"
          label="MRR"
          value={formatMoney(o.mrr, o.mrrCurrency)}
          footer={`${o.funnel.paying + o.funnel.pastDue} paying stores`}
          href="/platform/stores?billing=paying"
        />
        <KpiCard
          icon="card"
          label="Platform revenue · 30d"
          value={moneyList(o.platformRevenue30d)}
          footer={<Trend now={inr(o.platformRevenue30d)} before={inr(o.platformRevenuePrev30d)} />}
          href="/platform/payments"
        />
        <KpiCard
          icon="onlineStore"
          label="New stores · 30d"
          value={o.newStores30d}
          footer={<Trend now={o.newStores30d} before={o.newStoresPrev30d} />}
          href="/platform/stores"
        />
        <KpiCard
          icon="orders"
          label="Merchant sales · 30d"
          value={moneyList(o.liveGmv30d)}
          footer={<Trend now={inr(o.liveGmv30d)} before={inr(o.liveGmvPrev30d)} />}
          href="/platform/payments?kind=sales"
        />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <DashPanel
          icon="alert"
          title="Needs attention"
          className="xl:col-span-1"
          href="/platform/system"
          hrefLabel="Open system health"
        >
          {open.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Icon name="checkCircle" className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-slate-900">All clear</p>
              <p className="text-xs text-slate-500">Nothing needs you right now.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {open.map((a) => (
                <li key={a.label}>
                  <Link
                    href={a.href}
                    className="flex items-center gap-3 rounded-md px-1 py-2.5 text-sm hover:bg-slate-50"
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${a.critical ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}
                    >
                      <Icon name={a.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 text-slate-700">
                      <span className="font-semibold text-slate-900 tabular-nums">{a.count}</span>{' '}
                      {a.label}
                    </span>
                    <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashPanel>

        <DashPanel
          icon="onlineStore"
          title="New stores per day"
          className="xl:col-span-2"
          href="/platform/stores"
          hrefLabel="Open stores"
        >
          <CountBars current={o.signups.current} previous={o.signups.previous} label="new stores" />
        </DashPanel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <DashPanel icon="layers" title="Stores by billing state">
          <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
            {FUNNEL.map((f) =>
              o.funnel[f.key] > 0 ? (
                <span
                  key={f.key}
                  className={f.color}
                  style={{ width: `${(o.funnel[f.key] / funnelTotal) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <ul className="space-y-1">
            {FUNNEL.map((f) => (
              <li key={f.key}>
                <Link
                  href={`/platform/stores?billing=${f.billing}`}
                  className="flex items-center gap-2.5 rounded-md px-1 py-1.5 text-sm hover:bg-slate-50"
                >
                  <span className={`h-2 w-2 rounded-full ${f.color}`} />
                  <span className="flex-1 text-slate-700">{f.label}</span>
                  <span className="font-medium text-slate-900 tabular-nums">{o.funnel[f.key]}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {decided === 0
              ? 'No trial has ended yet, so there is no conversion rate.'
              : `Trial to paid: ${Math.round((converted / decided) * 100)}% of ${decided} stores whose trial ended.`}
          </p>
        </DashPanel>

        <DashPanel
          icon="clock"
          title="Latest stores"
          className="xl:col-span-2"
          href="/platform/stores"
          hrefLabel="Open all stores"
        >
          {o.recentStores.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No stores yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {o.recentStores.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                  <div className="min-w-0 flex-1">
                    <Link href={`/platform/stores/${s.id}`} className={linkClass}>
                      {s.name}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      {s.subdomain} · {s.ownerEmail}
                    </p>
                  </div>
                  <span className="text-sm text-slate-600">{s.plan}</span>
                  <Badge tone={statusTone(s.subscriptionStatus)}>
                    {statusLabel(s.subscriptionStatus)}
                  </Badge>
                  <span className="w-36 text-right text-xs text-slate-500">
                    {formatDateTime(s.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DashPanel>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon="customers"
          label="Merchants / users"
          value={`${o.merchants} / ${o.users}`}
          href="/platform/users"
        />
        <KpiCard
          icon="onlineStore"
          label="Stores"
          value={o.stores.total}
          footer={`${o.stores.active} active · ${o.stores.suspended} suspended`}
        />
        <KpiCard
          icon="orders"
          label="Paid orders · 30d"
          value={o.paidOrders30d}
          footer="Includes test orders"
        />
        <KpiCard
          icon="globe"
          label="Platform fees · 30d"
          value={moneyList(o.fees30d)}
          footer={`${o.storesAcceptingPayments} stores on platform payouts`}
        />
      </div>
    </>
  );
}
