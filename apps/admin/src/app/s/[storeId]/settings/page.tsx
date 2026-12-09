import { ABANDONED_CHECKOUT_DELAYS, SUPPORTED_CURRENCIES } from '@repo/contracts';
import type { ReactNode } from 'react';
import { ActionForm, Field, SelectField, SubmitButton } from '@/components/form';
import { Icon, type IconName } from '@/components/icons';
import { Badge, formatDateTime } from '@/components/ui';
import { getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { closeStoreAction } from '../store-actions';
import { updateStoreAction } from './actions';

/** Common zones first (India on top), then every zone the runtime knows. */
const COMMON_TIMEZONES = ['Asia/Kolkata', 'UTC', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London'];
const TIMEZONES = [
  ...COMMON_TIMEZONES,
  ...Intl.supportedValuesOf('timeZone').filter((tz) => !COMMON_TIMEZONES.includes(tz)),
];

/** One part of the settings form: what it is on the left, its fields on the right. */
function Row({
  icon,
  title,
  description,
  children,
}: {
  icon: IconName;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-x-10 gap-y-4 px-5 py-6 sm:px-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
      <div className="flex gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm leading-6 font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-[13px] leading-5 text-slate-500">{description}</p>
        </div>
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </div>
  );
}

export default async function GeneralSettings({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  const canEdit = store.permissions.includes('settings:write');
  const url = storefrontUrlFor(store.subdomain);
  const host = url.replace(/^https?:\/\//, '');

  return (
    <div className="space-y-6">
      {/* The store at a glance. */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-900 text-white shadow-card">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_16rem_at_100%_0%,rgb(129_140_248/0.35),transparent_65%),radial-gradient(30rem_14rem_at_0%_100%,rgb(56_189_248/0.18),transparent_60%)]"
        />
        <div className="relative flex flex-wrap items-center gap-5 p-5 sm:p-6">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-2xl font-semibold text-slate-900 shadow-sm">
            {store.name.trim().charAt(0).toUpperCase() || 'S'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl leading-7 font-semibold tracking-tight">{store.name}</p>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex max-w-full items-center gap-1.5 text-sm text-slate-300 hover:text-white"
            >
              <span className="truncate">{host}</span>
              <Icon name="external" className="h-3.5 w-3.5" />
              <span className="sr-only"> (opens your store in a new tab)</span>
            </a>
          </div>
          <dl className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:min-w-[22rem]">
            {[
              ['Currency', store.currency],
              ['Time zone', store.timezone.split('/').pop()?.replace(/_/g, ' ') ?? store.timezone],
              ['Your role', store.role.charAt(0) + store.role.slice(1).toLowerCase()],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-white/[0.07] px-3 py-2 ring-1 ring-white/10"
              >
                <dt className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
                  {label}
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 px-5 py-3 text-xs text-slate-400 sm:px-6">
          <span>Created {formatDateTime(store.createdAt)}</span>
          {store.trialEndsAt ? <span>Trial ends {formatDateTime(store.trialEndsAt)}</span> : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/90 bg-white shadow-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Store profile</h2>
            <p className="text-[13px] text-slate-500">
              Shown to customers on your storefront, invoices and emails.
            </p>
          </div>
          {!canEdit ? <Badge tone="gray">View only</Badge> : null}
        </header>
        <ActionForm action={updateStoreAction.bind(null, store.id)}>
          <fieldset disabled={!canEdit} className="divide-y divide-slate-100">
            <Row
              icon="store"
              title="Store details"
              description="Your store's name and the address customers and the platform write to."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  name="name"
                  label="Store name"
                  defaultValue={store.name}
                  required
                  maxLength={100}
                />
                <Field
                  name="contactEmail"
                  label="Contact email"
                  type="email"
                  defaultValue={store.contactEmail}
                  required
                />
              </div>
            </Row>
            <Row
              icon="globe"
              title="Region"
              description="The currency prices are set in, and the time zone reports and dates follow."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  name="currency"
                  label="Store currency"
                  defaultValue={store.currency}
                  options={SUPPORTED_CURRENCIES.map((code) => ({ value: code, label: code }))}
                  hint="Changing it does not convert existing prices."
                />
                <SelectField
                  name="timezone"
                  label="Time zone"
                  defaultValue={store.timezone}
                  options={TIMEZONES.map((tz) => ({ value: tz, label: tz.replace(/_/g, ' ') }))}
                />
              </div>
            </Row>
            <Row
              icon="mail"
              title="Checkout recovery"
              description="Win back shoppers who left checkout without paying."
            >
              <SelectField
                name="abandonedCheckoutDelayHours"
                label="Abandoned checkout email"
                defaultValue={String(store.abandonedCheckoutDelayHours ?? 'off')}
                options={[
                  ...ABANDONED_CHECKOUT_DELAYS.map((h) => ({
                    value: String(h),
                    label: `Send ${h} hour${h === 1 ? '' : 's'} after an unpaid checkout`,
                  })),
                  { value: 'off', label: "Don't send" },
                ]}
                hint="Shoppers get one email with a link back to their cart."
              />
            </Row>
          </fieldset>
          {canEdit ? (
            <div className="flex items-center justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
              <SubmitButton>Save changes</SubmitButton>
            </div>
          ) : null}
        </ActionForm>
      </section>

      {store.role === 'OWNER' ? (
        <section className="rounded-2xl border border-red-200 bg-white shadow-card">
          <div className="grid gap-x-10 gap-y-4 px-5 py-6 sm:px-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
            <div className="flex gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-600">
                <Icon name="warning" className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm leading-6 font-semibold text-red-700">Close store</h2>
                <p className="mt-0.5 text-[13px] leading-5 text-slate-500">
                  Danger zone: only the owner sees this.
                </p>
              </div>
            </div>
            <div className="min-w-0 space-y-4">
              <p className="text-sm leading-6 text-slate-600">
                Takes your storefront offline and stops your subscription. You can reopen the store
                within 30 days; after that its products, orders, customers and images are
                permanently deleted. Download your data first.
              </p>
              <ActionForm action={closeStoreAction.bind(null, store.id)} className="space-y-4">
                <div className="max-w-sm">
                  <Field
                    name="confirmSubdomain"
                    label={`Type ${store.subdomain} to confirm`}
                    autoComplete="off"
                    required
                  />
                </div>
                <SubmitButton variant="danger">Close store</SubmitButton>
              </ActionForm>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
