import type { CurrentUser, Paginated, Plan, PlatformStore } from '@repo/contracts';
import Link from 'next/link';
import { ActionForm, Field, SelectField, SubmitButton } from '@/components/form';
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
} from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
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
  const [user, stores, plans]: [CurrentUser, Paginated<PlatformStore>, Plan[]] = await Promise.all([
    getCurrentUser(),
    api<Paginated<PlatformStore>>('/platform/stores', {
      query: { q, status, billing, planId, page: Number(page) || 1 },
    }),
    api<Plan[]>('/platform/plans'),
  ]);
  const canAct = user.platformRole === 'SUPER_ADMIN';

  return (
    <>
      <PageHeader title="Stores" />
      <form action="/platform/stores" className="mb-4 flex flex-wrap gap-2">
        <label htmlFor="store-search" className="sr-only">
          Search stores
        </label>
        <input
          id="store-search"
          name="q"
          defaultValue={q}
          placeholder="Name, address or owner email"
          className={`${inputClass} w-full sm:w-72`}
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
        <button type="submit" className={buttonClass('secondary', 'sm')}>
          Filter
        </button>
        {q || status || billing || planId ? (
          <Link href="/platform/stores" className={buttonClass('ghost', 'sm')}>
            Clear
          </Link>
        ) : null}
      </form>
      <p className="mb-3 text-sm text-slate-500">
        {stores.total} {stores.total === 1 ? 'store' : 'stores'}
      </p>
      {stores.items.length === 0 ? (
        <EmptyState title="No stores found" />
      ) : (
        <>
          <Table
            head={[
              'Store',
              'Owner',
              'Plan',
              'Usage',
              'Payments',
              'Status',
              canAct ? 'Actions' : '',
            ]}
          >
            {stores.items.map((s) => (
              <tr key={s.id}>
                <Td>
                  <Link href={`/platform/stores/${s.id}`} className={`${linkClass} font-medium`}>
                    {s.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {s.subdomain} · {formatDateTime(s.createdAt)}
                  </p>
                </Td>
                <Td>{s.ownerEmail}</Td>
                <Td>
                  {s.plan}{' '}
                  <span className="text-xs text-slate-500">
                    ({s.subscriptionStatus.toLowerCase()})
                  </span>
                </Td>
                <Td className="text-xs">
                  {s.usage.products} products · {s.usage.staff} staff · {s.usage.ordersThisMonth}{' '}
                  orders/mo
                </Td>
                <Td>
                  {s.paymentsStatus === 'ACTIVE' ? (
                    <Badge tone="green">Active</Badge>
                  ) : s.paymentsStatus === 'RESTRICTED' ? (
                    <Badge tone="red">Restricted</Badge>
                  ) : s.paymentsStatus ? (
                    <Badge tone="yellow">{s.paymentsStatus.toLowerCase()}</Badge>
                  ) : (
                    <Badge>Not set up</Badge>
                  )}
                </Td>
                <Td>
                  {s.status === 'ACTIVE' ? (
                    <Badge tone="green">Active</Badge>
                  ) : (
                    <Badge tone="red">Suspended</Badge>
                  )}
                  {s.suspendedReason ? (
                    <p className="mt-1 max-w-48 text-xs text-slate-500">{s.suspendedReason}</p>
                  ) : null}
                </Td>
                <Td>
                  {canAct ? (
                    <div className="space-y-2">
                      {s.status === 'ACTIVE' ? (
                        <details>
                          <summary className="cursor-pointer text-sm text-red-600">
                            Suspend…
                          </summary>
                          <ActionForm
                            action={suspendStoreAction.bind(null, s.id)}
                            className="mt-2 space-y-2"
                          >
                            <Field name="reason" label="Reason" required minLength={3} />
                            <SubmitButton variant="danger">Suspend store</SubmitButton>
                          </ActionForm>
                        </details>
                      ) : (
                        <SmallAction
                          action={reactivateStoreAction.bind(null, s.id)}
                          label="Reactivate"
                        />
                      )}
                      <details>
                        <summary className="cursor-pointer text-sm text-indigo-600">
                          Change plan…
                        </summary>
                        <ActionForm
                          action={setStorePlanAction.bind(null, s.id)}
                          className="mt-2 space-y-2"
                        >
                          <SelectField
                            name="planId"
                            label="Plan"
                            options={plans.map((p) => ({ value: p.id, label: p.name }))}
                          />
                          <SubmitButton variant="secondary">Assign plan</SubmitButton>
                        </ActionForm>
                      </details>
                    </div>
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={stores.page}
            pageSize={stores.pageSize}
            total={stores.total}
            hrefFor={(n) =>
              `/platform/stores?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), ...(billing ? { billing } : {}), ...(planId ? { planId } : {}), page: String(n) })}`
            }
          />
        </>
      )}
    </>
  );
}
