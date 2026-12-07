import {
  minorToDecimalString,
  STORE_GATEWAYS,
  type ConnectedStoreGateway,
  type StoreGatewayInfo,
  type StoreGatewaysOverview,
} from '@repo/contracts';
import { CopyButton } from '@/components/copy-button';
import { ActionForm, CheckboxField, Field, SelectField, SubmitButton } from '@/components/form';
import { GatewayLogo, PaymentMethods } from '@/components/payment-logos';
import { Badge, Card, linkClass } from '@/components/ui';
import { SmallAction } from '../small-action';
import { saveCodAction, saveStoreGatewayAction, storeGatewayAction } from './actions';
import { ConnectPanel } from './connect-panel';

function GatewayCard({
  storeId,
  info,
  connected,
  webhookUrl,
  currency,
  canManage,
}: {
  storeId: string;
  info: StoreGatewayInfo;
  connected: ConnectedStoreGateway | undefined;
  webhookUrl: string;
  currency: string;
  canManage: boolean;
}) {
  const fits = !info.currencies || info.currencies.includes(currency);
  const reach =
    info.region === 'global'
      ? info.currencies
        ? `International · ${info.currencies.length} currencies`
        : 'Worldwide · most currencies'
      : 'India · INR';
  return (
    <section
      aria-labelledby={`store-gateway-${info.id}`}
      className={`flex min-w-0 flex-col rounded-2xl border bg-white p-5 transition-shadow hover:shadow-md ${
        connected?.active
          ? 'border-emerald-500 shadow-sm ring-1 ring-emerald-500'
          : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <GatewayLogo id={info.id} label={info.label} />
          <div className="min-w-0">
            <h3
              id={`store-gateway-${info.id}`}
              className="truncate text-base font-semibold text-slate-900"
            >
              {info.label}
            </h3>
            <p className="text-xs text-slate-500">{reach}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {connected?.active ? <Badge tone="green">Taking payments</Badge> : null}
          {connected ? (
            <Badge tone={connected.mode === 'live' ? 'blue' : 'yellow'}>
              {connected.mode === 'live' ? 'Live keys' : 'Test keys'}
            </Badge>
          ) : null}
        </div>
      </div>
      <p className="mt-4 text-sm leading-6 text-slate-600">{info.description}</p>
      <div className="mt-3">
        <PaymentMethods methods={info.methods} />
      </div>

      {connected ? (
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Account <code className="text-slate-700">{connected.keyHint}</code> · verified{' '}
          {new Date(connected.verifiedAt).toLocaleDateString('en-GB')}
        </p>
      ) : null}

      {!fits ? (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {info.label} charges in {info.currencies?.join(', ')}. This store sells in {currency}. You
          can save keys now and activate after changing the store currency.
        </p>
      ) : null}

      {canManage ? (
        <div className="mt-auto pt-5">
          {connected ? (
            <div className="mb-3 flex flex-wrap items-center gap-4">
              {connected.active ? (
                <SmallAction
                  action={storeGatewayAction.bind(null, storeId, info.id, 'deactivate')}
                  label="Deactivate"
                />
              ) : (
                <SmallAction
                  action={storeGatewayAction.bind(null, storeId, info.id, 'activate')}
                  label="Use for checkout"
                />
              )}
              <SmallAction
                action={storeGatewayAction.bind(null, storeId, info.id, 'remove')}
                label="Remove keys"
                danger
              />
            </div>
          ) : null}
          <ConnectPanel label={info.label} keysUrl={info.keysUrl} connected={Boolean(connected)}>
            <p className="text-xs text-slate-600">
              Find these in your{' '}
              <a className={linkClass} href={info.keysUrl} target="_blank" rel="noreferrer">
                {info.label} dashboard
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              . We check them with {info.label}, store them encrypted and never show secrets again.
            </p>
            <ActionForm
              action={saveStoreGatewayAction.bind(null, storeId, info.id)}
              className="space-y-3"
            >
              {info.modeFromKey ? null : (
                <SelectField
                  name="mode"
                  label="Environment"
                  defaultValue={connected?.mode ?? 'test'}
                  options={[
                    { value: 'test', label: 'Test (no real money)' },
                    { value: 'live', label: 'Live' },
                  ]}
                />
              )}
              {info.fields.map((field) => (
                <Field
                  key={field.key}
                  name={field.key}
                  label={field.label}
                  type={field.secret ? 'password' : 'text'}
                  // Browsers ignore "off" on forms with a password field and fill in the admin login.
                  autoComplete={field.secret ? 'new-password' : 'one-time-code'}
                  data-1p-ignore
                  data-lpignore="true"
                  spellCheck={false}
                  placeholder={
                    connected && field.secret ? 'Saved (leave blank to keep)' : field.placeholder
                  }
                  hint={field.hint}
                  required={!connected && !field.optional}
                />
              ))}
              <SubmitButton variant="secondary">
                {connected ? 'Verify and save' : 'Verify and connect'}
              </SubmitButton>
            </ActionForm>
            {info.webhookSteps ? (
              <div className="border-t border-slate-200 pt-3 text-xs text-slate-600">
                <p>{info.webhookSteps}</p>
                <div className="mt-2 flex items-center gap-2 rounded-md border border-slate-200 bg-white p-2">
                  <code className="min-w-0 flex-1 break-all text-slate-800">{webhookUrl}</code>
                  <CopyButton value={webhookUrl} label="Copy webhook URL" />
                </div>
                {/\/\/(localhost|127\.0\.0\.1)[:/]/.test(webhookUrl) ? (
                  <p className="mt-2 text-amber-800">
                    This is a local address, which {info.label} cannot reach. Deploy the API with
                    PUBLIC_API_URL set, or use a tunnel, before testing payments.
                  </p>
                ) : null}
              </div>
            ) : null}
          </ConnectPanel>
        </div>
      ) : null}
    </section>
  );
}

function CashOnDelivery({
  storeId,
  cod,
  currency,
  canManage,
}: {
  storeId: string;
  cod: StoreGatewaysOverview['cod'];
  currency: string;
  canManage: boolean;
}) {
  return (
    <section
      aria-labelledby="cod-heading"
      className={`rounded-2xl border bg-white p-5 ${
        cod.enabled ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm ring-1 ring-black/5"
            style={{ backgroundColor: '#15803D' }}
          >
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="#fff"
              strokeWidth="1.8"
            >
              <rect x="2.5" y="6" width="19" height="12" rx="2" />
              <circle cx="12" cy="12" r="2.75" />
              <path d="M6 9.5v5M18 9.5v5" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <h3 id="cod-heading" className="text-base font-semibold text-slate-900">
              Cash on delivery
            </h3>
            <p className="text-xs text-slate-500">No account or keys needed</p>
          </div>
        </div>
        <Badge tone={cod.enabled ? 'green' : 'gray'}>{cod.enabled ? 'On' : 'Off'}</Badge>
      </div>
      <p className="mt-4 text-sm leading-6 text-slate-600">
        Shoppers can pay in cash when the order arrives, alongside any gateway. You mark the cash
        received on each order. It needs no account or keys. Each phone number can have at most 3
        cash orders waiting for delivery, and confirmed cash orders count toward your monthly
        orders.
      </p>
      {canManage ? (
        <ActionForm
          action={saveCodAction.bind(null, storeId, currency)}
          className="mt-4 flex flex-wrap items-end gap-4 border-t border-slate-200 pt-4"
        >
          <CheckboxField
            name="enabled"
            label="Offer cash on delivery"
            defaultChecked={cod.enabled}
          />
          <CheckboxField
            name="requireConfirmation"
            label="Shoppers confirm by email (cancels fake orders after 12 hours)"
            defaultChecked={cod.requireConfirmation}
          />
          <div className="w-56">
            <Field
              name="maxAmount"
              label={`Largest order (${currency})`}
              inputMode="decimal"
              placeholder="No limit"
              defaultValue={
                cod.maxAmount === null ? '' : minorToDecimalString(cod.maxAmount, currency)
              }
            />
          </div>
          <SubmitButton variant="secondary">Save</SubmitButton>
        </ActionForm>
      ) : null}
    </section>
  );
}

const REGIONS = [
  { id: 'india', title: 'India', note: 'UPI, RuPay, netbanking and wallets in INR' },
  { id: 'global', title: 'International', note: 'Cards and wallets for selling abroad' },
] as const;

/** Which gateway checkout uses right now, at a glance. */
function CheckoutStatus({ overview }: { overview: StoreGatewaysOverview }) {
  const active = overview.connected.find((c) => c.active);
  const info = active ? STORE_GATEWAYS.find((g) => g.id === active.id) : undefined;
  const saved = overview.connected.length;
  return (
    <div
      className={`flex flex-wrap items-center gap-4 rounded-2xl border p-4 ${
        info ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
      }`}
    >
      {info ? (
        <GatewayLogo id={info.id} label={info.label} size={36} />
      ) : (
        <span
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-lg font-bold text-amber-800"
        >
          !
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">
          {info
            ? `Checkout takes payments with ${info.label}`
            : 'No gateway of your own is taking payments'}
        </p>
        <p className="text-xs text-slate-600">
          {info
            ? `${active?.mode === 'live' ? 'Live keys: real money settles in your account.' : 'Test keys: only test payments go through.'}${overview.cod.enabled ? ' Cash on delivery is on too.' : ''}`
            : saved > 0
              ? 'Keys are saved. Choose "Use for checkout" on a gateway to start taking payments with it.'
              : 'Connect a gateway below, or get paid through the platform further down.'}
        </p>
      </div>
      <p className="text-xs font-medium text-slate-500">
        {saved} of {STORE_GATEWAYS.length} connected
      </p>
    </div>
  );
}

/** Gateways the merchant connects with their own API keys; money settles in their own account. */
export function StoreGateways({
  storeId,
  overview,
  currency,
  canManage,
}: {
  storeId: string;
  overview: StoreGatewaysOverview;
  currency: string;
  canManage: boolean;
}) {
  return (
    <Card
      title="Ways to get paid"
      description="Connect your own gateway account with your API keys. Money goes straight to that account and no platform fee is added. Add as many as you like, and choose one for checkout."
    >
      <CheckoutStatus overview={overview} />
      {REGIONS.map((region) => (
        <div key={region.id} className="mt-8 first:mt-6">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900">{region.title}</h3>
            <p className="text-xs text-slate-500">{region.note}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {STORE_GATEWAYS.filter((info) => info.region === region.id).map((info) => (
              <GatewayCard
                key={info.id}
                storeId={storeId}
                info={info}
                connected={overview.connected.find((c) => c.id === info.id)}
                webhookUrl={overview.webhookUrls[info.id]}
                currency={currency}
                canManage={canManage}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="mt-8">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Offline</h3>
        <CashOnDelivery
          storeId={storeId}
          cod={overview.cod}
          currency={currency}
          canManage={canManage}
        />
      </div>
      {canManage ? null : (
        <p className="mt-4 text-sm text-slate-500">Only the store owner can change gateways.</p>
      )}
    </Card>
  );
}
