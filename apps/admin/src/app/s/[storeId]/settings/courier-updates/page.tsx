import {
  COURIER_PROVIDER_LABELS,
  COURIER_PROVIDERS,
  type CourierEvent,
  type CourierLink,
  type CourierOverview,
  type CourierProvider,
  type ShippingStatus,
} from '@repo/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ActionForm, CheckboxField, SubmitButton } from '@/components/form';
import { Badge, type BadgeTone, Card, formatDateTime, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { ConfirmButton } from '../../confirm-button';
import { removeCourierAction, saveCourierSettingsAction } from './actions';
import { SecretPanel } from './secret-panel';
import { ShippingAccountCard } from './shipping-card';

const RESULT: Record<CourierEvent['result'], { label: string; tone: BadgeTone }> = {
  applied: { label: 'Order updated', tone: 'green' },
  unchanged: { label: 'Already up to date', tone: 'gray' },
  no_match: { label: 'No matching order', tone: 'yellow' },
  ignored: { label: 'Nothing to do', tone: 'gray' },
  not_ready: { label: 'Order cannot ship', tone: 'yellow' },
};

const STATUS_LABEL: Record<NonNullable<CourierEvent['status']>, string> = {
  SHIPPED: 'Shipped',
  IN_TRANSIT: 'In transit',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  RETURNED: 'Returned to you',
};

const INTRO: Record<CourierProvider, { description: string; connect: string }> = {
  shiprocket: {
    description:
      'Shiprocket tells your store where each parcel is, so orders move to shipped, out for delivery and delivered on their own.',
    connect: 'Set up Shiprocket updates',
  },
  custom: {
    description:
      'For any other courier panel, script or automation tool that can send a web request when a parcel moves.',
    connect: 'Set up a webhook',
  },
};

function Steps({ children }: { children: ReactNode }) {
  return (
    <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-700">{children}</ol>
  );
}

function ShiprocketSteps() {
  return (
    <Steps>
      <li>
        In Shiprocket, open <strong>Settings → API → Webhooks</strong>.
      </li>
      <li>
        Paste the <strong>Webhook URL</strong> above. Keep the token type on{' '}
        <code className="rounded bg-slate-100 px-1 font-mono text-xs">x-api-key</code> and paste the{' '}
        <strong>Token</strong>.
      </li>
      <li>
        Switch the webhook on and save. Shiprocket sends a test right away; it shows up under
        &ldquo;Recent updates&rdquo; here as &ldquo;No matching order&rdquo;, which is expected.
      </li>
      <li>
        Orders sent to Shiprocket from here already carry your store&apos;s order number, so they
        are marked shipped by themselves. If you type an order into Shiprocket by hand, use the
        order number (for example <strong>1004</strong>) as the Order ID.
      </li>
    </Steps>
  );
}

function CustomSteps({ url }: { url: string }) {
  const example = `curl -X POST "${url}" \\
  -H "x-api-key: YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"orderNumber": 1004, "status": "shipped", "courier": "India Post", "trackingNumber": "EE123456789IN"}'`;
  return (
    <div className="space-y-3">
      <Steps>
        <li>
          Send a <strong>POST</strong> request with JSON to the Webhook URL, with the token in the{' '}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">x-api-key</code> header.
        </li>
        <li>
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">status</code> is one of{' '}
          <em>shipped, in_transit, out_for_delivery, delivered, returned</em>.
        </li>
        <li>
          Name the parcel with{' '}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">trackingNumber</code> (an
          order you already shipped) or{' '}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">orderNumber</code> (it is
          then marked shipped with that tracking).{' '}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">courier</code> and{' '}
          <code className="rounded bg-slate-100 px-1 font-mono text-xs">trackingUrl</code> are
          optional.
        </li>
      </Steps>
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs leading-5 text-slate-100">
        {example}
      </pre>
    </div>
  );
}

function ProviderCard({
  storeId,
  provider,
  link,
  canEdit,
}: {
  storeId: string;
  provider: CourierProvider;
  link: CourierLink | null;
  canEdit: boolean;
}) {
  return (
    <Card
      title={COURIER_PROVIDER_LABELS[provider]}
      description={INTRO[provider].description}
      actions={
        link ? (
          <Badge tone={link.enabled ? (link.lastEventAt ? 'green' : 'yellow') : 'gray'}>
            {!link.enabled
              ? 'Paused'
              : link.lastEventAt
                ? 'Receiving updates'
                : 'Waiting for the first update'}
          </Badge>
        ) : null
      }
    >
      <div className="space-y-5">
        <SecretPanel
          storeId={storeId}
          provider={provider}
          link={link}
          canEdit={canEdit}
          connectLabel={INTRO[provider].connect}
        />
        {link ? (
          <>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-900">How to connect it</p>
              {provider === 'shiprocket' ? (
                <ShiprocketSteps />
              ) : (
                <CustomSteps url={link.webhookUrl} />
              )}
            </div>
            <ActionForm action={saveCourierSettingsAction.bind(null, storeId, link.id)}>
              <fieldset disabled={!canEdit} className="space-y-3">
                <CheckboxField
                  name="enabled"
                  label="Use these updates"
                  hint="Untick to pause: updates are received but change nothing."
                  defaultChecked={link.enabled}
                />
                <CheckboxField
                  name="autoFulfill"
                  label="Mark orders as shipped automatically"
                  hint="When the courier picks up a parcel and names your order number. Unticked, you mark orders shipped yourself and only the later updates are automatic."
                  defaultChecked={link.autoFulfill}
                />
                <CheckboxField
                  name="notifyCustomer"
                  label="Tell the customer on each update"
                  hint="The same email, and WhatsApp message if you use it, as when you update the order by hand."
                  defaultChecked={link.notifyCustomer}
                />
              </fieldset>
              {canEdit ? <SubmitButton>Save</SubmitButton> : null}
            </ActionForm>
            {canEdit ? (
              <div className="border-t border-slate-100 pt-4">
                <ConfirmButton
                  action={removeCourierAction.bind(null, storeId, link.id)}
                  label="Remove"
                  confirmLabel="Remove this webhook"
                />
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </Card>
  );
}

export default async function CourierUpdatesSettings({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  const canEdit = store.permissions.includes('settings:write');
  const overview = await api<CourierOverview>(`/admin/stores/${storeId}/courier-updates`);
  const shipping = await api<ShippingStatus>(`/admin/stores/${storeId}/shipping-account`);
  const linkOf = (provider: CourierProvider) =>
    overview.links.find((l) => l.provider === provider) ?? null;

  return (
    <div className="space-y-6">
      <ShippingAccountCard storeId={storeId} status={shipping} canEdit={canEdit} />
      {COURIER_PROVIDERS.map((provider) => (
        <ProviderCard
          key={provider}
          storeId={storeId}
          provider={provider}
          link={linkOf(provider)}
          canEdit={canEdit}
        />
      ))}

      {overview.events.length > 0 ? (
        <Card
          title="Recent updates"
          description="The last 30 updates your couriers sent. History is kept for 30 days."
          flush
        >
          <Table head={['Parcel', 'Courier said', 'Order', 'Result', 'When']}>
            {overview.events.map((e) => (
              <tr key={e.id}>
                <Td>
                  {e.trackingNumber ?? '—'}
                  {e.courier ? (
                    <span className="block text-xs text-slate-500">{e.courier}</span>
                  ) : null}
                </Td>
                <Td>
                  {e.rawStatus ?? '—'}
                  {e.status ? (
                    <span className="block text-xs text-slate-500">{STATUS_LABEL[e.status]}</span>
                  ) : null}
                </Td>
                <Td>
                  {e.orderId && e.orderNumber ? (
                    <Link
                      href={`/s/${storeId}/orders/${e.orderId}`}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      #{e.orderNumber}
                    </Link>
                  ) : e.orderNumber ? (
                    `#${e.orderNumber}`
                  ) : (
                    '—'
                  )}
                </Td>
                <Td>
                  <Badge tone={RESULT[e.result].tone}>{RESULT[e.result].label}</Badge>
                </Td>
                <Td>{formatDateTime(e.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}
    </div>
  );
}
