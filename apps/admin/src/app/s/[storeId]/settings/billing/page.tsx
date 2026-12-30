import {
  type BillingOverview,
  formatMoney,
  type Plan,
  PLATFORM_GST_PERCENT,
  platformGst,
  type TemplatePurchaseRecord,
  withPlatformGst,
  yearlySavingPercent,
} from '@repo/contracts';
import { Alert, Badge, Card, formatDateTime, Table, Td, ViewTabs } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { SmallAction } from '../small-action';
import { cancelSubscriptionAction } from './actions';
import { SubscribeButton } from './subscribe-button';

const DAY_MS = 24 * 60 * 60 * 1000;

function Meter({ label, used, max }: { label: string; used: number; max: number | null }) {
  const pct = max === null ? 0 : Math.min(100, Math.round((used / Math.max(1, max)) * 100));
  const tone = pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-indigo-600';
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium">
          {used} / {max === null ? 'Unlimited' : max}
        </span>
      </div>
      {max !== null ? (
        <div
          className="mt-1 h-2 rounded-full bg-slate-100"
          role="progressbar"
          aria-label={`${label} usage`}
          aria-valuenow={used}
          aria-valuemin={0}
          aria-valuemax={max}
        >
          <div className={`h-2 rounded-full ${tone}`} style={{ width: `${pct}%` }} />
        </div>
      ) : null}
    </div>
  );
}

const money = (amount: number, currency: string) => formatMoney(amount, currency);
const limitText = (n: number | null, noun: string) =>
  n === null ? `Unlimited ${noun}` : `Up to ${n} ${noun}`;
const daysLeft = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / DAY_MS));

function statusBadge(billing: BillingOverview) {
  if (billing.locked) return <Badge tone="red">Paused</Badge>;
  switch (billing.status) {
    case 'TRIALING':
      return <Badge tone="blue">Free trial</Badge>;
    case 'ACTIVE':
      return billing.cancelAtPeriodEnd ? (
        <Badge tone="yellow">Cancels at period end</Badge>
      ) : (
        <Badge tone="green">Active</Badge>
      );
    case 'PAST_DUE':
      return <Badge tone="yellow">Payment failed</Badge>;
    default:
      return <Badge tone="gray">No subscription</Badge>;
  }
}

/** One sentence about where the merchant stands and what happens next. */
function statusText(billing: BillingOverview): string {
  const plan = billing.plan;
  // What the current mandate takes: older ones were set up with GST inside the price.
  const charge = (price: number) =>
    money(billing.gstAdded ? withPlatformGst(price, plan.currency) : price, plan.currency) +
    (plan.currency === 'INR' ? ' (including GST)' : '');
  const first =
    (billing.introAvailable || billing.onIntroPrice) && plan.introPrice !== null
      ? plan.introPrice
      : plan.priceMonthly;
  if (billing.locked) {
    return 'Your storefront is offline because there is no active subscription. Your data is safe; subscribe to bring the store back online right away.';
  }
  switch (billing.status) {
    case 'TRIALING': {
      if (!billing.trialEndsAt) return 'Free trial.';
      const days = daysLeft(billing.trialEndsAt);
      const when = formatDateTime(billing.trialEndsAt);
      return billing.action === 'subscribe'
        ? `${days} day${days === 1 ? '' : 's'} left in your free trial (ends ${when}). Subscribe any time — you are only charged when the trial ends.`
        : `You are subscribed. Your first charge of ${charge(first)} happens when the trial ends on ${when}.`;
    }
    case 'ACTIVE':
      if (billing.action === 'authorize') {
        return `Your introductory months end on ${formatDateTime(billing.currentPeriodEnd)}. Authorise the regular payment of ${money(withPlatformGst(plan.priceMonthly, plan.currency), plan.currency)}/month${plan.currency === 'INR' ? ' (including GST)' : ''} to keep your store online.`;
      }
      if (billing.pendingPlan && !billing.cancelAtPeriodEnd) {
        // A plan change starts with the next billing period, once it is paid for.
        return `You are on ${plan.name} until ${formatDateTime(billing.currentPeriodEnd)}. Then your plan changes to ${billing.pendingPlan.name}, starting with its first payment.`;
      }
      return billing.cancelAtPeriodEnd
        ? `Your subscription ends on ${formatDateTime(billing.currentPeriodEnd)}. Subscribe again to keep the store online after that.`
        : billing.interval === 'year' && plan.priceYearly !== null
          ? `${charge(plan.priceYearly)} a year · next charge on ${formatDateTime(billing.currentPeriodEnd)}.`
          : `${charge(billing.onIntroPrice && plan.introPrice !== null ? plan.introPrice : plan.priceMonthly)} a month · next charge on ${formatDateTime(billing.currentPeriodEnd)}.`;
    case 'PAST_DUE':
      return `Your last payment failed and is being retried. Your store keeps working until ${formatDateTime(billing.graceEndsAt ?? billing.currentPeriodEnd)}; update your payment method to avoid a pause.`;
    case 'CANCELLED':
      return `Your subscription was cancelled. The store stays online until ${formatDateTime(billing.currentPeriodEnd)}.`;
    default:
      return 'There is no active subscription.';
  }
}

/** The GST added at checkout and the total charged, e.g. "+ ₹17.82 GST (18%) = ₹116.82/month". */
function GstLine({ price, plan, per }: { price: number; plan: Plan; per: 'month' | 'year' }) {
  const gst = platformGst(price, plan.currency);
  if (gst === 0) return null;
  return (
    <p className="mt-1 text-sm text-slate-600">
      + {money(gst, plan.currency)} GST ({PLATFORM_GST_PERCENT}%) ={' '}
      <span className="font-medium text-slate-900">
        {money(price + gst, plan.currency)}/{per}
      </span>
    </p>
  );
}

function PlanPrice({ plan, intro, yearly }: { plan: Plan; intro: boolean; yearly: boolean }) {
  if (yearly && plan.priceYearly !== null) {
    const saving = yearlySavingPercent(plan);
    return (
      <div className="mt-3">
        <p className="text-3xl font-bold tracking-tight">
          {money(plan.priceYearly, plan.currency)}
          <span className="text-sm font-normal text-slate-500">/year</span>
        </p>
        <GstLine price={plan.priceYearly} plan={plan} per="year" />
        <p className="mt-1 text-sm text-slate-600">
          Paid once a year
          {saving > 0
            ? ` · save ${saving}% against ${money(plan.priceMonthly, plan.currency)}/month`
            : ''}
        </p>
      </div>
    );
  }
  if (intro && plan.introPrice !== null) {
    return (
      <div className="mt-3">
        <p className="text-3xl font-bold tracking-tight">
          {money(plan.introPrice, plan.currency)}
          <span className="text-sm font-normal text-slate-500">/month</span>
        </p>
        <GstLine price={plan.introPrice} plan={plan} per="month" />
        <p className="mt-1 text-sm text-slate-600">
          for your first {plan.introCycles} months, then{' '}
          <span className="font-medium text-slate-900">
            {money(plan.priceMonthly, plan.currency)}/month
          </span>
          {plan.currency === 'INR' ? ' + GST' : ''}
        </p>
        {plan.razorpayOfferId ? (
          <p className="mt-1 text-xs text-slate-500">
            Launch price applies when you pay with UPI AutoPay.
          </p>
        ) : null}
      </div>
    );
  }
  return (
    <div className="mt-3">
      <p className="text-3xl font-bold tracking-tight">
        {money(plan.priceMonthly, plan.currency)}
        <span className="text-sm font-normal text-slate-500">/month</span>
      </p>
      <GstLine price={plan.priceMonthly} plan={plan} per="month" />
    </div>
  );
}

export default async function BillingPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ upgraded?: string; locked?: string; interval?: string }>;
}) {
  const { storeId } = await params;
  const { upgraded, locked, interval: intervalParam } = await searchParams;
  const [store, billing, templatePurchases] = await Promise.all([
    getStore(storeId),
    api<BillingOverview>(`/admin/stores/${storeId}/billing`),
    api<TemplatePurchaseRecord[]>(`/admin/stores/${storeId}/premium-templates/purchases`).catch(
      () => [] as TemplatePurchaseRecord[],
    ),
  ]);
  const canManage = store.permissions.includes('billing:manage');
  const anyYearly = billing.plans.some((p) => p.priceYearly !== null && p.priceMonthly > 0);
  const interval: 'month' | 'year' =
    anyYearly && (intervalParam ?? billing.interval) === 'year' ? 'year' : 'month';
  const subscribed =
    billing.provider !== 'none' &&
    billing.action !== 'subscribe' &&
    !['EXPIRED', 'CANCELLED'].includes(billing.status);

  return (
    <div className="space-y-6">
      {upgraded ? (
        <Alert tone="success">
          Thanks! Your subscription is being confirmed by the payment provider.
        </Alert>
      ) : null}
      {locked && billing.locked ? (
        <Alert tone="error">
          Choose a plan to continue. Everything else in the admin opens again as soon as you
          subscribe.
        </Alert>
      ) : null}

      <Card
        title={`${billing.plan.name} plan`}
        description={statusText(billing)}
        actions={statusBadge(billing)}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Meter label="Products" used={billing.usage.products} max={billing.plan.maxProducts} />
          <Meter label="Staff accounts" used={billing.usage.staff} max={billing.plan.maxStaff} />
          <Meter
            label="Orders this month"
            used={billing.usage.ordersThisMonth}
            max={billing.plan.maxOrdersPerMonth}
          />
        </div>
        {canManage && billing.action === 'update_payment' ? (
          <div className="mt-5">
            <SubscribeButton
              storeId={storeId}
              planId={billing.plan.id}
              label="Update payment method"
            />
          </div>
        ) : null}
        {canManage && billing.action === 'authorize' ? (
          <div className="mt-5">
            <SubscribeButton
              storeId={storeId}
              planId={billing.plan.id}
              label={`Authorise ${money(withPlatformGst(billing.plan.priceMonthly, billing.plan.currency), billing.plan.currency)}/month`}
            />
          </div>
        ) : null}
      </Card>

      {anyYearly ? (
        <ViewTabs
          label="Billing period"
          items={[
            {
              label: 'Monthly',
              href: `/s/${storeId}/settings/billing?interval=month`,
              active: interval === 'month',
            },
            {
              label: `Yearly · save up to ${Math.max(...billing.plans.map(yearlySavingPercent))}%`,
              href: `/s/${storeId}/settings/billing?interval=year`,
              active: interval === 'year',
            },
          ]}
        />
      ) : null}
      <div
        className={`grid grid-cols-1 gap-4 ${billing.plans.length > 1 ? 'md:grid-cols-2 xl:grid-cols-3' : 'max-w-xl'}`}
      >
        {billing.plans.map((p) => {
          const yearly = interval === 'year' && p.priceYearly !== null && p.priceMonthly > 0;
          const current = p.id === billing.plan.id;
          const currentTerms = current && billing.interval === (yearly ? 'year' : 'month');
          const intro =
            !yearly &&
            (billing.introAvailable || (current && billing.onIntroPrice)) &&
            p.introPrice !== null &&
            p.introCycles > 0;
          const showSubscribe = canManage && (!currentTerms || !subscribed);
          return (
            <section
              key={p.id}
              className={`rounded-xl border bg-white p-6 shadow-card ${current ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{p.name}</h3>
                {intro ? (
                  <Badge tone="indigo">Launch offer</Badge>
                ) : yearly && yearlySavingPercent(p) > 0 ? (
                  <Badge tone="green">Save {yearlySavingPercent(p)}%</Badge>
                ) : null}
              </div>
              <PlanPrice plan={p} intro={intro} yearly={yearly} />
              <ul className="mt-4 space-y-1.5 text-sm text-slate-600">
                {p.trialDays > 0 && billing.status === 'TRIALING' ? (
                  <li>✓ {p.trialDays}-day free trial — pay nothing today</li>
                ) : null}
                <li>
                  ✓{' '}
                  {p.transactionFeeBps === 0
                    ? '0% platform fee on your sales'
                    : `${(p.transactionFeeBps / 100).toFixed(1)}% platform fee on sales via built-in payments (none on your own gateway or COD)`}
                </li>
                {p.features.includes('premium_templates') ? (
                  <li>✓ Premium templates included</li>
                ) : (
                  <li className="text-slate-500">
                    ✕ Premium templates not included (buy separately)
                  </li>
                )}
                {p.features.includes('custom_themes') ? (
                  <li>✓ Design your own themes with the block editor</li>
                ) : (
                  <li className="text-slate-500">✕ Design your own themes</li>
                )}
                {p.features.includes('whatsapp_updates') ? (
                  <li>✓ WhatsApp order updates from your own number (after your first payment)</li>
                ) : (
                  <li className="text-slate-500">✕ WhatsApp order updates</li>
                )}
                <li>✓ {limitText(p.maxProducts, 'products')}</li>
                <li>✓ {limitText(p.maxStaff, 'staff accounts')}</li>
                <li>✓ {limitText(p.maxOrdersPerMonth, 'orders a month')}</li>
                <li>
                  ✓ Your own gateway (Razorpay, PayU, Cashfree, PhonePe, Paytm…) and cash on
                  delivery
                </li>
                <li>✓ All free templates, custom domain and apps included</li>
                <li>
                  ✓ Pay by {intro && p.razorpayOfferId ? 'UPI AutoPay' : 'UPI AutoPay or card'}
                </li>
              </ul>
              <div className="mt-5">
                {showSubscribe ? (
                  <SubscribeButton
                    storeId={storeId}
                    planId={p.id}
                    interval={yearly ? 'year' : 'month'}
                    label={
                      current && !subscribed
                        ? billing.status === 'TRIALING'
                          ? 'Subscribe now'
                          : 'Subscribe'
                        : current
                          ? yearly
                            ? 'Switch to yearly billing'
                            : 'Switch to monthly billing'
                          : `Switch to ${p.name}${yearly ? ' (yearly)' : ''}`
                    }
                  />
                ) : currentTerms ? (
                  <Badge tone="indigo">Your plan</Badge>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
      <p className="text-sm text-slate-600">
        {PLATFORM_GST_PERCENT}% GST is added to prices in rupees at checkout.{' '}
        {billing.gstin ? (
          <>
            Your GSTIN <span className="font-mono font-medium">{billing.gstin}</span> is printed on
            your MakeeShop invoices.
          </>
        ) : (
          <>
            Registered for GST?{' '}
            <a
              href={`/s/${storeId}/settings/taxes`}
              className="font-medium text-emerald-700 hover:underline"
            >
              Add your GSTIN
            </a>{' '}
            to have it printed on your MakeeShop invoices.
          </>
        )}
      </p>
      {!canManage ? (
        <p className="text-sm text-slate-500">Only the store owner can manage billing.</p>
      ) : null}

      <Card title="Invoices">
        {billing.invoices.length === 0 ? (
          <p className="text-sm text-slate-500">No invoices yet.</p>
        ) : (
          <Table head={['Invoice', 'Date', 'Plan', 'Period', 'Amount', 'Status', '']}>
            {billing.invoices.map((i) => (
              <tr key={i.id}>
                <Td>{i.number}</Td>
                <Td>{formatDateTime(i.createdAt)}</Td>
                <Td>{i.planName}</Td>
                <Td>
                  {new Date(i.periodStart).toLocaleDateString()} –{' '}
                  {new Date(i.periodEnd).toLocaleDateString()}
                </Td>
                <Td>{money(i.amount, i.currency)}</Td>
                <Td>
                  <Badge tone={i.status === 'PAID' ? 'green' : 'gray'}>
                    {i.status.toLowerCase()}
                  </Badge>
                </Td>
                <Td>
                  {i.status === 'PAID' ? (
                    <a
                      href={`/s/${storeId}/settings/billing/invoices/${i.id}`}
                      className="text-sm font-medium text-emerald-700 hover:underline"
                    >
                      Download PDF
                    </a>
                  ) : null}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {templatePurchases.length > 0 ? (
        <Card
          title="Premium templates"
          description="One-time purchases. Each unlocks that design for every industry in this store."
        >
          <Table head={['Date', 'Template', 'Amount', 'Status']}>
            {templatePurchases.map((p) => (
              <tr key={p.id}>
                <Td>{formatDateTime(p.paidAt ?? p.createdAt)}</Td>
                <Td>{p.styleLabel}</Td>
                <Td>{money(p.amount, p.currency)}</Td>
                <Td>
                  <Badge tone="green">paid</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}

      {canManage && subscribed && !billing.cancelAtPeriodEnd ? (
        <Card
          title="Cancel subscription"
          description="Your store stays online until the end of the period you paid for. No further charges are made."
        >
          <SmallAction
            action={cancelSubscriptionAction.bind(null, storeId)}
            label="Cancel subscription"
            danger
          />
        </Card>
      ) : null}
    </div>
  );
}
