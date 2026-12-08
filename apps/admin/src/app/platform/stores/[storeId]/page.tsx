import {
  formatMoney,
  ONBOARDING_CHANNELS,
  ONBOARDING_SOURCES,
  ONBOARDING_STAGES,
  type Plan,
  type PlatformStoreDetail,
  type PlatformSupportAccess,
} from '@repo/contracts';
import Link from 'next/link';
import { ActionForm, Field, SelectField, SubmitButton } from '@/components/form';
import {
  Alert,
  Badge,
  Card,
  DescriptionList,
  EmptyState,
  formatDateTime,
  linkClass,
  ButtonLink,
  PageHeader,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
import { SmallAction } from '../../../s/[storeId]/settings/small-action';
import { reactivateStoreAction, setStorePlanAction, suspendStoreAction } from '../../actions';
import { moneyList, Stat, statusLabel, statusTone } from '../../parts';
import { SupportAccessCard } from './support-access-card';

const date = (value: string | null) => (value ? formatDateTime(value) : '—');

export default async function PlatformStorePage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const [user, s, plans, grants] = await Promise.all([
    getCurrentUser(),
    api<PlatformStoreDetail>(`/platform/stores/${storeId}`),
    api<Plan[]>('/platform/plans'),
    api<PlatformSupportAccess[]>(`/platform/stores/${storeId}/support-access`),
  ]);
  const canAct = user.platformRole === 'SUPER_ADMIN';
  const sub = s.subscription;

  return (
    <>
      <PageHeader
        title={s.name}
        back={{ href: '/platform/stores', label: 'Stores' }}
        description={`${s.subdomain} · created ${formatDateTime(s.createdAt)}`}
        meta={
          <>
            <Badge tone={statusTone(s.status)}>{statusLabel(s.status)}</Badge>
            {s.billingLocked ? <Badge tone="red">Billing locked</Badge> : null}
          </>
        }
        actions={
          <>
            <ButtonLink variant="secondary" href={`/platform/products?storeId=${s.id}`}>
              Products
            </ButtonLink>
            <ButtonLink variant="secondary" href={`/platform/orders?storeId=${s.id}`}>
              Orders
            </ButtonLink>
            <ButtonLink variant="secondary" href={`/platform/customers?storeId=${s.id}`}>
              Customers
            </ButtonLink>
          </>
        }
      />
      {s.suspendedReason ? (
        <div className="mb-4">
          <Alert tone="error">Suspended: {s.suspendedReason}</Alert>
        </div>
      ) : null}
      {s.billingLocked ? (
        <div className="mb-4">
          <Alert tone="warning">
            The storefront is paused because the plan is not paid. Assign a plan below to unlock it.
          </Alert>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Sales (all time)"
          value={moneyList(s.salesAllTime)}
          hint="Live payments only"
        />
        <Stat label="Sales (30 days)" value={moneyList(s.sales30d)} />
        <Stat
          label="Orders"
          value={s.counts.orders}
          hint={`${s.counts.paidOrders} paid · refunded ${moneyList(s.refundedAllTime)}`}
        />
        <Stat
          label="Catalogue"
          value={`${s.counts.products} products`}
          hint={`${s.counts.customers} customers · ${s.counts.reviews} reviews`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Store">
          <DescriptionList
            items={[
              { term: 'Owner', detail: <OwnerLink {...s.owner} /> },
              { term: 'Contact email', detail: s.contactEmail },
              { term: 'Address', detail: s.subdomain },
              {
                term: 'Domains',
                detail:
                  s.domains.length === 0
                    ? '—'
                    : s.domains.map((d) => (
                        <span key={d.hostname} className="mr-2 inline-flex items-center gap-1">
                          {d.hostname}
                          <Badge tone={d.verified ? 'green' : 'yellow'}>
                            {d.verified ? 'Verified' : 'Pending'}
                          </Badge>
                        </span>
                      )),
              },
              { term: 'Currency / timezone', detail: `${s.currency} · ${s.timezone}` },
              { term: 'Template', detail: s.template },
              { term: 'GSTIN', detail: s.gstin ?? '—' },
              {
                term: 'Heard about us',
                detail:
                  ONBOARDING_SOURCES.find((x) => x.id === s.onboarding?.heardFrom)?.label ?? '—',
              },
              {
                term: 'Business',
                detail:
                  [
                    ONBOARDING_STAGES.find((x) => x.id === s.onboarding?.stage)?.label,
                    ...(s.onboarding?.channels ?? []).map(
                      (c) => ONBOARDING_CHANNELS.find((x) => x.id === c)?.label ?? c,
                    ),
                  ]
                    .filter(Boolean)
                    .join(' · ') || '—',
              },
              { term: 'Cash on delivery', detail: s.codEnabled ? 'On' : 'Off' },
              ...(s.closedAt ? [{ term: 'Closed', detail: date(s.closedAt) }] : []),
              ...(s.deletionScheduledAt
                ? [{ term: 'Erase scheduled', detail: date(s.deletionScheduledAt) }]
                : []),
            ]}
          />
        </Card>

        <Card title="Subscription">
          {sub ? (
            <DescriptionList
              items={[
                {
                  term: 'Plan',
                  detail: (
                    <span className="inline-flex items-center gap-2">
                      {sub.plan}
                      <Badge tone={statusTone(sub.status)}>{statusLabel(sub.status)}</Badge>
                    </span>
                  ),
                },
                {
                  term: 'Billed by',
                  detail:
                    sub.provider === 'manual' ? 'Assigned by platform (no charge)' : sub.provider,
                },
                { term: 'Provider reference', detail: sub.providerRef ?? '—' },
                {
                  term: 'Current period',
                  detail: `${date(sub.currentPeriodStart)} → ${date(sub.currentPeriodEnd)}`,
                },
                { term: 'Trial ends', detail: date(sub.trialEndsAt) },
                ...(sub.graceEndsAt ? [{ term: 'Grace ends', detail: date(sub.graceEndsAt) }] : []),
                { term: 'Cancels at period end', detail: sub.cancelAtPeriodEnd ? 'Yes' : 'No' },
                { term: 'Last synced', detail: date(sub.lastSyncedAt) },
              ]}
            />
          ) : (
            <p className="text-sm text-slate-500">No subscription yet (trial not started).</p>
          )}
          {canAct ? (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              <ActionForm
                action={setStorePlanAction.bind(null, s.id)}
                className="flex flex-wrap items-end gap-2"
              >
                <div className="min-w-48 flex-1">
                  <SelectField
                    name="planId"
                    label="Plan"
                    options={plans.map((p) => ({ value: p.id, label: p.name }))}
                  />
                </div>
                <div className="min-w-48 flex-1">
                  <SelectField
                    name="status"
                    label="How"
                    options={[
                      { value: 'ACTIVE', label: 'Free, no billing' },
                      { value: 'EXPIRED', label: 'End trial: merchant pays now' },
                    ]}
                  />
                </div>
                <SubmitButton variant="secondary">Assign plan</SubmitButton>
              </ActionForm>
              {s.status === 'ACTIVE' ? (
                <details>
                  <summary className="cursor-pointer text-sm text-red-600">Suspend store…</summary>
                  <ActionForm
                    action={suspendStoreAction.bind(null, s.id)}
                    className="mt-2 space-y-2"
                  >
                    <Field name="reason" label="Reason" required minLength={3} />
                    <SubmitButton variant="danger">Suspend store</SubmitButton>
                  </ActionForm>
                </details>
              ) : s.status === 'SUSPENDED' ? (
                <SmallAction action={reactivateStoreAction.bind(null, s.id)} label="Reactivate" />
              ) : null}
            </div>
          ) : null}
        </Card>

        <Card title="Payments setup">
          {s.gateways.length === 0 && !s.payoutAccount ? (
            <p className="text-sm text-slate-500">
              No payment gateway connected{s.codEnabled ? ' (cash on delivery only)' : ''}.
            </p>
          ) : (
            <Table head={['Gateway', 'Mode', 'Key', 'Status']}>
              {s.gateways.map((g) => (
                <tr key={g.provider}>
                  <Td className="capitalize">{g.provider}</Td>
                  <Td>
                    <Badge tone={g.mode === 'live' ? 'green' : 'yellow'}>{g.mode}</Badge>
                  </Td>
                  <Td className="font-mono text-xs">{g.keyHint}</Td>
                  <Td>{g.active ? <Badge tone="green">In use</Badge> : <Badge>Saved</Badge>}</Td>
                </tr>
              ))}
              {s.payoutAccount ? (
                <tr>
                  <Td className="capitalize">{s.payoutAccount.provider} (platform payouts)</Td>
                  <Td>—</Td>
                  <Td className="text-xs">
                    Charges {s.payoutAccount.chargesEnabled ? 'on' : 'off'} · payouts{' '}
                    {s.payoutAccount.payoutsEnabled ? 'on' : 'off'}
                  </Td>
                  <Td>
                    <Badge tone={statusTone(s.payoutAccount.status)}>
                      {statusLabel(s.payoutAccount.status)}
                    </Badge>
                  </Td>
                </tr>
              ) : null}
            </Table>
          )}
        </Card>

        <Card title="Team" flush>
          <Table head={['Member', 'Role', 'Joined']}>
            {s.members.map((m) => (
              <tr key={m.userId}>
                <Td>
                  <Link href={`/platform/users/${m.userId}`} className={linkClass}>
                    {m.name}
                  </Link>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </Td>
                <Td>{statusLabel(m.role)}</Td>
                <Td>{formatDateTime(m.joinedAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>

      <div className="mt-6 space-y-6">
        <SupportAccessCard
          storeId={s.id}
          grants={grants}
          userId={user.id}
          canAct={canAct}
          storeActive={s.status === 'ACTIVE'}
        />
        <Card title="Recent orders" description="Latest 10 orders, any status." flush>
          {s.recentOrders.length === 0 ? (
            <EmptyState title="No orders yet" />
          ) : (
            <Table head={['Order', 'Total', 'Payment', 'Status', 'Placed']}>
              {s.recentOrders.map((o) => (
                <tr key={o.id}>
                  <Td>
                    #{o.number}
                    {o.test ? (
                      <span className="ml-2">
                        <Badge tone="yellow">Test</Badge>
                      </span>
                    ) : null}
                  </Td>
                  <Td className="tabular-nums">{formatMoney(o.total, o.currency)}</Td>
                  <Td>{o.paymentProvider}</Td>
                  <Td>
                    <span className="inline-flex gap-1">
                      <Badge tone={statusTone(o.financialStatus)}>
                        {statusLabel(o.financialStatus)}
                      </Badge>
                      {o.status === 'CANCELLED' ? <Badge>Cancelled</Badge> : null}
                    </span>
                  </Td>
                  <Td>{formatDateTime(o.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card title="Subscription invoices" flush>
            {s.invoices.length === 0 ? (
              <EmptyState title="No invoices yet" />
            ) : (
              <Table head={['Plan', 'Amount', 'Status', 'Period']}>
                {s.invoices.map((i) => (
                  <tr key={i.id}>
                    <Td>{i.planName}</Td>
                    <Td className="tabular-nums">{formatMoney(i.amount, i.currency)}</Td>
                    <Td>
                      <Badge tone={statusTone(i.status)}>{statusLabel(i.status)}</Badge>
                    </Td>
                    <Td className="text-xs">
                      {formatDateTime(i.periodStart)} → {formatDateTime(i.periodEnd)}
                    </Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          <Card title="Template purchases" flush>
            {s.templatePurchases.length === 0 ? (
              <EmptyState title="No premium templates bought" />
            ) : (
              <Table head={['Template', 'Amount', 'Status', 'Date']}>
                {s.templatePurchases.map((t) => (
                  <tr key={t.id}>
                    <Td>{t.styleLabel}</Td>
                    <Td className="tabular-nums">{formatMoney(t.amount, t.currency)}</Td>
                    <Td>
                      <Badge tone={statusTone(t.status)}>{statusLabel(t.status)}</Badge>
                    </Td>
                    <Td>{formatDateTime(t.paidAt ?? t.createdAt)}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </div>

        <Card title="Platform actions on this store" flush>
          {s.audit.length === 0 ? (
            <EmptyState title="No platform actions yet" />
          ) : (
            <Table head={['Action', 'By', 'When']}>
              {s.audit.map((a, index) => (
                <tr key={`${a.createdAt}-${index}`}>
                  <Td className="font-mono text-xs">{a.action}</Td>
                  <Td>{a.actorEmail ?? '—'}</Td>
                  <Td>{formatDateTime(a.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}

function OwnerLink({ id, name, email }: { id: string; name: string; email: string }) {
  return (
    <>
      <Link href={`/platform/users/${id}`} className={linkClass}>
        {name}
      </Link>
      <span className="block text-xs text-slate-500">{email}</span>
    </>
  );
}
