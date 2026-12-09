import { MarkSeen } from '@/components/notifications-bell';
import type {
  CurrentUser,
  Paginated,
  Plan,
  PlatformOverview,
  PlatformStore,
  SubscriptionStatus,
} from '@repo/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ActionForm, Field, SelectField, SubmitButton } from '@/components/form';
import { Icon, type IconName } from '@/components/icons';
import {
  Badge,
  buttonClass,
  EmptyState,
  formatDateTime,
  inputClass,
  PageHeader,
  Pagination,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { SmallAction } from '../../s/[storeId]/settings/small-action';
import { reactivateStoreAction, setStorePlanAction, suspendStoreAction } from '../actions';

const BILLING = [
  { value: 'trialing', label: 'On trial' },
  { value: 'trial_ending', label: 'Trial ends within 7 days' },
  { value: 'paying', label: 'Paying' },
  { value: 'comped', label: 'Free (assigned)' },
  { value: 'past_due', label: 'Past due' },
  { value: 'expired', label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'locked', label: 'Paused (unpaid)' },
];

const SUBSCRIPTION_LABEL: Record<SubscriptionStatus, string> = {
  TRIALING: 'trial',
  ACTIVE: 'active',
  PAST_DUE: 'past due',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
};

function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint: string;
  icon: IconName;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <Icon name={icon} className="h-[18px] w-[18px] text-slate-400" />
      </div>
      <p className="mt-2 text-[28px] leading-9 font-semibold tracking-tight text-slate-900 tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

/** A square icon button; with `panel`, it opens a small popover below it. */
function IconAction({
  icon,
  label,
  href,
  external,
  tone = 'default',
  panel,
}: {
  icon: IconName;
  label: string;
  href?: string;
  external?: boolean;
  tone?: 'default' | 'danger';
  panel?: ReactNode;
}) {
  const cls = `flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
    tone === 'danger'
      ? 'text-slate-500 hover:bg-red-50 hover:text-red-600'
      : 'text-slate-500 hover:bg-slate-900/[0.05] hover:text-slate-900'
  }`;
  const glyph = <Icon name={icon} className="h-[18px] w-[18px]" />;
  if (href) {
    return external ? (
      <a href={href} target="_blank" rel="noreferrer" title={label} className={cls}>
        {glyph}
        <span className="sr-only">{label} (opens in a new tab)</span>
      </a>
    ) : (
      <Link href={href} title={label} className={cls}>
        {glyph}
        <span className="sr-only">{label}</span>
      </Link>
    );
  }
  return (
    <details className="relative">
      <summary
        title={label}
        className={`${cls} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
      >
        {glyph}
        <span className="sr-only">{label}</span>
      </summary>
      <div className="absolute right-0 z-20 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-raised">
        <p className="mb-3 text-sm font-semibold text-slate-900">{label}</p>
        {panel}
      </div>
    </details>
  );
}

function StoreRow({
  store: s,
  plans,
  canAct,
}: {
  store: PlatformStore;
  plans: Plan[];
  canAct: boolean;
}) {
  const url = storefrontUrlFor(s.subdomain);
  return (
    <li className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-white p-4 transition-shadow hover:shadow-card sm:flex-row sm:items-center sm:p-5">
      <span
        aria-hidden
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"
      >
        <Icon name="store" className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/platform/stores/${s.id}`}
            className="truncate text-[15px] font-semibold text-slate-900 hover:underline"
          >
            {s.name}
          </Link>
          {s.status === 'ACTIVE' ? (
            <Badge tone="green">Active</Badge>
          ) : s.status === 'SUSPENDED' ? (
            <Badge tone="red">Suspended</Badge>
          ) : (
            <Badge>Closed</Badge>
          )}
          {s.subscriptionStatus === 'TRIALING' ? <Badge tone="blue">Trial</Badge> : null}
        </div>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-0.5 inline-block max-w-full truncate text-sm text-indigo-600 hover:underline"
        >
          {url.replace(/^https?:\/\//, '')}
        </a>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
          <span>
            Plan: {s.plan} ({SUBSCRIPTION_LABEL[s.subscriptionStatus]})
          </span>
          <span>Owner: {s.ownerEmail}</span>
          <span>Created: {formatDateTime(s.createdAt)}</span>
          <span>
            {s.usage.products} products · {s.usage.ordersThisMonth} orders this month
          </span>
          <span>
            Payments:{' '}
            {s.paymentsStatus === null
              ? 'not set up'
              : s.paymentsStatus.toLowerCase().replace('_', ' ')}
          </span>
        </p>
        {s.suspendedReason ? (
          <p className="mt-1 text-xs text-red-700">Suspended: {s.suspendedReason}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-center">
        <IconAction icon="globe" label="Open storefront" href={url} external />
        <IconAction icon="eye" label="View store" href={`/platform/stores/${s.id}`} />
        {canAct ? (
          <>
            <IconAction
              icon="layers"
              label="Change plan"
              panel={
                <ActionForm action={setStorePlanAction.bind(null, s.id)} className="space-y-3">
                  <SelectField
                    name="planId"
                    label="Plan"
                    defaultValue={plans.find((p) => p.name === s.plan)?.id}
                    options={plans.map((p) => ({
                      value: p.id,
                      label: p.active ? p.name : `${p.name} (hidden)`,
                    }))}
                  />
                  <SubmitButton variant="secondary">Assign plan</SubmitButton>
                </ActionForm>
              }
            />
            {s.status === 'ACTIVE' ? (
              <IconAction
                icon="ban"
                label="Suspend store"
                tone="danger"
                panel={
                  <ActionForm action={suspendStoreAction.bind(null, s.id)} className="space-y-3">
                    <p className="text-xs text-slate-500">
                      The storefront goes offline and the store admin is locked until you reactivate
                      it.
                    </p>
                    <Field name="reason" label="Reason" required minLength={3} />
                    <SubmitButton variant="danger">Suspend store</SubmitButton>
                  </ActionForm>
                }
              />
            ) : s.status === 'SUSPENDED' ? (
              <IconAction
                icon="checkCircle"
                label="Reactivate store"
                panel={
                  <SmallAction action={reactivateStoreAction.bind(null, s.id)} label="Reactivate" />
                }
              />
            ) : null}
          </>
        ) : null}
      </div>
    </li>
  );
}

export default async function PlatformStoresPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    billing?: string;
    planId?: string;
    page?: string;
  }>;
}) {
  const { q, status, billing, planId, page } = await searchParams;
  const [user, stores, plans, overview]: [
    CurrentUser,
    Paginated<PlatformStore>,
    Plan[],
    PlatformOverview,
  ] = await Promise.all([
    getCurrentUser(),
    api<Paginated<PlatformStore>>('/platform/stores', {
      query: { q, status, billing, planId, page: Number(page) || 1 },
    }),
    api<Plan[]>('/platform/plans'),
    api<PlatformOverview>('/platform/overview'),
  ]);
  const canAct = user.platformRole === 'SUPER_ADMIN';
  const filters = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(billing ? { billing } : {}),
    ...(planId ? { planId } : {}),
  });
  const filtered = Boolean(q || status || billing || planId);
  const activeRate = overview.stores.total
    ? Math.round((overview.stores.active / overview.stores.total) * 100)
    : 0;

  return (
    <>
      <MarkSeen scope={'platform'} list="stores" />
      <PageHeader
        title="Store management"
        actions={
          <a
            href={`/platform/stores/export${filters.size ? `?${filters}` : ''}`}
            className={buttonClass('secondary')}
          >
            <Icon name="download" className="-ml-0.5 h-4 w-4" strokeWidth={2} />
            Export
          </a>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total stores"
          value={overview.stores.total.toLocaleString('en-IN')}
          hint="Every store on the platform"
          icon="store"
        />
        <StatCard
          label="Active stores"
          value={overview.stores.active.toLocaleString('en-IN')}
          hint={`${activeRate}% active · ${overview.stores.suspended} suspended`}
          icon="globe"
        />
        <StatCard
          label="On trial"
          value={overview.funnel.trialing.toLocaleString('en-IN')}
          hint={`${overview.funnel.paying} paying · ${overview.funnel.comped} free (assigned)`}
          icon="clock"
        />
        <StatCard
          label="New stores"
          value={overview.newStores30d.toLocaleString('en-IN')}
          hint={`Last 30 days · ${overview.newStoresPrev30d} the 30 before`}
          icon="trendUp"
        />
      </div>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-card sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">Stores</h2>
            <p className="text-sm text-slate-500">
              {stores.total} {stores.total === 1 ? 'store' : 'stores'}
              {filtered ? ' match these filters' : ''}
            </p>
          </div>
          <form action="/platform/stores" className="flex flex-wrap gap-2">
            <label htmlFor="store-search" className="sr-only">
              Search stores
            </label>
            <input
              id="store-search"
              name="q"
              data-page-search
              defaultValue={q}
              placeholder="Name, address or owner email"
              className={`${inputClass} w-full sm:w-64`}
            />
            <label htmlFor="store-status" className="sr-only">
              Status
            </label>
            <select
              id="store-status"
              name="status"
              defaultValue={status ?? ''}
              className={`${inputClass} w-auto`}
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="CLOSED">Closed</option>
            </select>
            <label htmlFor="store-billing" className="sr-only">
              Billing
            </label>
            <select
              id="store-billing"
              name="billing"
              defaultValue={billing ?? ''}
              className={`${inputClass} w-auto`}
            >
              <option value="">Any billing state</option>
              {BILLING.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
            <label htmlFor="store-plan" className="sr-only">
              Plan
            </label>
            <select
              id="store-plan"
              name="planId"
              defaultValue={planId ?? ''}
              className={`${inputClass} w-auto`}
            >
              <option value="">All plans</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button type="submit" className={buttonClass('secondary')}>
              Filter
            </button>
            {filtered ? (
              <Link href="/platform/stores" className={buttonClass('ghost')}>
                Clear
              </Link>
            ) : null}
          </form>
        </div>

        {stores.items.length === 0 ? (
          <EmptyState
            title={filtered ? 'No stores match these filters' : 'No stores yet'}
            description={
              filtered
                ? 'Try a different search or clear the filters.'
                : 'Stores appear here as merchants sign up.'
            }
          />
        ) : (
          <>
            <ul className="space-y-3">
              {stores.items.map((s) => (
                <StoreRow key={s.id} store={s} plans={plans} canAct={canAct} />
              ))}
            </ul>
            <Pagination
              page={stores.page}
              pageSize={stores.pageSize}
              total={stores.total}
              hrefFor={(n) => {
                const params = new URLSearchParams(filters);
                params.set('page', String(n));
                return `/platform/stores?${params}`;
              }}
            />
          </>
        )}
      </section>
    </>
  );
}
