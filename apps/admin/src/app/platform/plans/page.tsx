import {
  formatMoney,
  minorToDecimalString,
  PLAN_FEATURES,
  type Plan,
  PLATFORM_GST_PERCENT,
  type PlatformSettings,
} from '@repo/contracts';
import { ActionForm, CheckboxField, Field, SelectField, SubmitButton } from '@/components/form';
import { Alert, Badge, Card, PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { getCurrentUser } from '@/lib/session';
import { savePlanAction } from '../actions';

function PlanFields({ plan }: { plan: Plan | null }) {
  return (
    <>
      <Field name="code" label="Code" required defaultValue={plan?.code} />
      <Field name="name" label="Name" required defaultValue={plan?.name} />
      <SelectField
        name="currency"
        label="Currency"
        defaultValue={plan?.currency ?? 'INR'}
        options={[
          { value: 'INR', label: 'INR (Razorpay billing)' },
          { value: 'USD', label: 'USD' },
        ]}
      />
      <Field
        name="price"
        label="Price / month"
        required
        inputMode="decimal"
        defaultValue={plan ? minorToDecimalString(plan.priceMonthly, plan.currency) : '799'}
        hint={`Before GST. ${PLATFORM_GST_PERCENT}% GST is added at checkout on INR plans`}
      />
      <Field
        name="priceYearly"
        label="Price / year"
        inputMode="decimal"
        defaultValue={
          plan?.priceYearly != null ? minorToDecimalString(plan.priceYearly, plan.currency) : ''
        }
        hint="Before GST, paid once a year. Empty = monthly only"
      />
      <Field
        name="trialDays"
        label="Free trial (days)"
        inputMode="numeric"
        defaultValue={plan?.trialDays ?? 7}
      />
      <Field
        name="introPrice"
        label="Intro price / month"
        inputMode="decimal"
        defaultValue={
          plan?.introPrice != null ? minorToDecimalString(plan.introPrice, plan.currency) : ''
        }
        hint="Before GST. Empty = no intro offer"
      />
      <Field
        name="introCycles"
        label="Intro months"
        inputMode="numeric"
        defaultValue={plan?.introCycles ?? 0}
      />
      <Field
        name="razorpayOfferId"
        label="Razorpay offer id"
        defaultValue={plan?.razorpayOfferId ?? ''}
        hint="Optional. With an offer (Dashboard → Subscriptions → Offers) one mandate covers the intro and regular price. The offer applies to the price with GST, so its discount must include GST too."
      />
      <Field
        name="maxProducts"
        label="Max products"
        inputMode="numeric"
        defaultValue={plan?.maxProducts}
        hint="Empty = unlimited"
      />
      <Field
        name="maxStaff"
        label="Max staff"
        inputMode="numeric"
        defaultValue={plan?.maxStaff}
        hint="Empty = unlimited"
      />
      <Field
        name="maxOrdersPerMonth"
        label="Max orders / month"
        inputMode="numeric"
        defaultValue={plan?.maxOrdersPerMonth}
        hint="Empty = unlimited"
      />
      <Field
        name="feePercent"
        label="Platform fee %"
        inputMode="decimal"
        defaultValue={plan ? (plan.transactionFeeBps / 100).toString() : '0'}
      />
      <Field
        name="sortOrder"
        label="Sort order"
        inputMode="numeric"
        defaultValue={plan?.sortOrder ?? 0}
      />
      <div className="flex items-end">
        <CheckboxField
          name="active"
          label="Available to merchants"
          defaultChecked={plan?.active ?? true}
        />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium text-slate-700">Included features</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {PLAN_FEATURES.map((f) => (
            <div key={f.key}>
              <CheckboxField
                name={`feature:${f.key}`}
                label={f.label}
                defaultChecked={plan?.features.includes(f.key) ?? false}
              />
              <p className="ml-6 text-xs text-slate-500">{f.description}</p>
            </div>
          ))}
        </div>
      </fieldset>
    </>
  );
}

export default async function PlansPage() {
  const [user, plans, settings] = await Promise.all([
    getCurrentUser(),
    api<Plan[]>('/platform/plans'),
    api<PlatformSettings>('/platform/settings').catch(() => null),
  ]);
  const canEdit = user.platformRole === 'SUPER_ADMIN';
  return (
    <>
      <PageHeader title="Plans" description="Subscription plans offered to merchants." />
      <div className="space-y-6">
        {settings && !settings.gstin ? (
          <Alert tone="error">
            {PLATFORM_GST_PERCENT}% GST is added at checkout, but no GSTIN is saved. Only a
            GST-registered business may collect GST, and invoices show the tax only once your GSTIN
            is saved in Platform settings.
          </Alert>
        ) : null}
        {plans.map((p) => (
          <Card
            key={p.id}
            title={`${p.name} — ${p.priceMonthly === 0 ? 'Free' : `${formatMoney(p.priceMonthly, p.currency)}/mo`}${p.introPrice !== null && p.introCycles > 0 ? ` (intro ${formatMoney(p.introPrice, p.currency)} × ${p.introCycles})` : ''}${p.priceYearly !== null ? ` · ${formatMoney(p.priceYearly, p.currency)}/yr` : ''}`}
            actions={
              <div className="flex gap-2">
                {p.isDefault ? <Badge tone="indigo">Default</Badge> : null}
                {!p.active ? <Badge>Hidden</Badge> : null}
                {PLAN_FEATURES.filter((f) => p.features.includes(f.key)).map((f) => (
                  <Badge key={f.key} tone="green">
                    {f.label}
                  </Badge>
                ))}
              </div>
            }
          >
            <ActionForm
              action={savePlanAction.bind(null, p.id)}
              className="grid gap-3 sm:grid-cols-3"
            >
              <fieldset disabled={!canEdit} className="contents">
                <PlanFields plan={p} />
              </fieldset>
              {canEdit ? (
                <div className="sm:col-span-3">
                  <SubmitButton variant="secondary">Save plan</SubmitButton>
                </div>
              ) : null}
            </ActionForm>
          </Card>
        ))}
        {canEdit ? (
          <Card title="New plan">
            <ActionForm
              action={savePlanAction.bind(null, null)}
              className="grid gap-3 sm:grid-cols-3"
            >
              <PlanFields plan={null} />
              <div className="sm:col-span-3">
                <SubmitButton>Create plan</SubmitButton>
              </div>
            </ActionForm>
          </Card>
        ) : null}
      </div>
    </>
  );
}
