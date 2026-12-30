import {
  WHATSAPP_MESSAGE_LABELS,
  type WhatsappMessage,
  type WhatsappMessageKind,
  type WhatsappStatus,
} from '@repo/contracts';
import Link from 'next/link';
import { ActionForm, CheckboxField, Field, SubmitButton } from '@/components/form';
import {
  Badge,
  type BadgeTone,
  Card,
  EmptyState,
  formatDateTime,
  Table,
  Td,
} from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { ConfirmButton } from '../../confirm-button';
import {
  disconnectWhatsappAction,
  saveWhatsappSettingsAction,
  testWhatsappAction,
} from './actions';
import { ConnectPanel } from './connect-panel';

const STATUS: Record<WhatsappMessage['status'], { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Waiting', tone: 'yellow' },
  SENT: { label: 'Sent', tone: 'green' },
  FAILED: { label: 'Not sent', tone: 'red' },
};

function kindLabel(kind: string): string {
  if (kind === 'test') return 'Test message';
  if (kind === 'invoice') return 'Invoice to pay';
  return WHATSAPP_MESSAGE_LABELS[kind as WhatsappMessageKind] ?? kind;
}

export default async function WhatsappSettings({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  const canEdit = store.permissions.includes('settings:write');
  const base = `/admin/stores/${storeId}/whatsapp`;
  const status = await api<WhatsappStatus>(base);

  if (!status.available) {
    return (
      <EmptyState
        icon="mobile"
        title="WhatsApp order updates"
        description="WhatsApp order updates are not switched on for this platform yet."
      />
    );
  }
  const allowed = status.access === 'ok';
  const upgrade = allowed ? null : (
    <Card
      title={
        status.access === 'trial'
          ? 'WhatsApp order updates start with your first payment'
          : 'WhatsApp order updates are part of the Pro plan'
      }
    >
      <div className="space-y-3 text-sm text-slate-600">
        <p>
          {status.access === 'trial'
            ? 'Your plan includes WhatsApp order updates. They switch on as soon as your subscription is paid; they are not available during the free trial.'
            : 'Send order confirmations, shipping and delivery updates to customers from your own WhatsApp number, automatically or by hand. Move to a plan that includes WhatsApp order updates to switch them on.'}
        </p>
        <Link
          href={`/s/${storeId}/settings/billing`}
          className="inline-flex rounded-md bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-500"
        >
          {status.access === 'trial' ? 'Subscribe now' : 'See plans'}
        </Link>
      </div>
    </Card>
  );
  // Nothing linked and not allowed: only the upgrade card.
  if (!allowed && status.state === 'not_connected') return upgrade;
  const linked = status.state === 'ready';
  const messages =
    status.state === 'not_connected' ? [] : await api<WhatsappMessage[]>(`${base}/messages`);

  return (
    <div className="space-y-6">
      {upgrade}
      <Card
        title="Your WhatsApp number"
        description="Order messages go to your customers from your own WhatsApp number, so they can reply to you directly."
        actions={
          linked ? (
            <Badge tone="green">Connected</Badge>
          ) : status.state === 'not_connected' ? null : (
            <Badge
              tone={status.state === 'scan' || status.state === 'connecting' ? 'yellow' : 'red'}
            >
              {status.state === 'scan' || status.state === 'connecting'
                ? 'Waiting for your phone'
                : 'Not connected'}
            </Badge>
          )
        }
      >
        {linked ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-700">
              Sending from <span className="font-semibold text-slate-900">+{status.phone}</span>.
              Keep WhatsApp installed on that phone; removing this linked device there stops the
              messages.
            </p>
            {canEdit ? (
              <ConfirmButton
                action={disconnectWhatsappAction.bind(null, storeId)}
                label="Disconnect"
                confirmLabel="Disconnect this number"
              />
            ) : null}
          </div>
        ) : canEdit && allowed ? (
          <ConnectPanel storeId={storeId} initialState={status.state} problem={status.problem} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              {allowed
                ? 'Ask a store owner or admin to connect the store\u2019s WhatsApp number.'
                : 'This number is not sending messages while your plan does not include WhatsApp order updates.'}
            </p>
            {canEdit && !allowed ? (
              <ConfirmButton
                action={disconnectWhatsappAction.bind(null, storeId)}
                label="Remove link"
                confirmLabel="Remove this WhatsApp link"
              />
            ) : null}
          </div>
        )}
        <div className="mt-5 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">
          <p className="font-medium">Good to know before you connect</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>
              This links your number like WhatsApp Web does. It is not the official WhatsApp
              Business API, and WhatsApp can restrict numbers that send a lot of automated messages.
            </li>
            <li>
              Use it only for updates about a customer&apos;s own order, never for offers or bulk
              messages. A number that has been on WhatsApp for a while is safer than a new SIM.
            </li>
            <li>Email updates keep going out as before, so no customer is left without news.</li>
          </ul>
        </div>
      </Card>

      {linked && allowed ? (
        <>
          <Card
            title="Send automatically"
            description="Ticked messages go out on their own when the order changes. Untick everything to send only by hand, from the order page."
          >
            <ActionForm action={saveWhatsappSettingsAction.bind(null, storeId)}>
              <fieldset disabled={!canEdit} className="space-y-3">
                <CheckboxField
                  name="orderConfirmed"
                  label="Order confirmation"
                  hint="When an order is paid, or a cash on delivery order is confirmed."
                  defaultChecked={status.auto.orderConfirmed}
                />
                <CheckboxField
                  name="codConfirm"
                  label="Cash on delivery: ask the customer to confirm"
                  hint="Only when you require confirmation for cash on delivery orders (Settings → Payments). The message carries the confirmation link."
                  defaultChecked={status.auto.codConfirm}
                />
                <CheckboxField
                  name="shipped"
                  label="Shipped, with tracking"
                  hint="When you fulfil the order and choose to notify the customer."
                  defaultChecked={status.auto.shipped}
                />
                <CheckboxField
                  name="delivery"
                  label="Out for delivery and delivered"
                  hint="When you update the shipment status."
                  defaultChecked={status.auto.delivery}
                />
                <CheckboxField
                  name="cancelled"
                  label="Order cancelled"
                  defaultChecked={status.auto.cancelled}
                />
              </fieldset>
              {canEdit ? <SubmitButton>Save</SubmitButton> : null}
            </ActionForm>
          </Card>

          {canEdit ? (
            <Card
              title="Send a test message"
              description="Send one to your own phone to see how it arrives."
            >
              <ActionForm action={testWhatsappAction.bind(null, storeId)}>
                <Field
                  name="phone"
                  label="Mobile number"
                  type="tel"
                  inputMode="tel"
                  placeholder="98765 43210"
                  hint="With country code for numbers outside India."
                  required
                />
                <SubmitButton>Send test</SubmitButton>
              </ActionForm>
            </Card>
          ) : null}
        </>
      ) : null}

      {messages.length > 0 ? (
        <Card
          title="Recent messages"
          description="The last 50 messages. History is kept for 30 days."
          flush
        >
          <Table head={['Message', 'To', 'Order', 'Status', 'When']}>
            {messages.map((m) => (
              <tr key={m.id}>
                <Td>
                  {kindLabel(m.kind)}
                  {m.manual && m.kind !== 'test' ? (
                    <span className="text-slate-500"> · sent by hand</span>
                  ) : null}
                  {m.error ? <span className="block text-xs text-red-600">{m.error}</span> : null}
                </Td>
                <Td>+{m.phone}</Td>
                <Td>
                  {m.orderId && m.orderNumber ? (
                    <Link
                      href={`/s/${storeId}/orders/${m.orderId}`}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      #{m.orderNumber}
                    </Link>
                  ) : (
                    '—'
                  )}
                </Td>
                <Td>
                  <Badge tone={STATUS[m.status].tone}>{STATUS[m.status].label}</Badge>
                </Td>
                <Td>{formatDateTime(m.sentAt ?? m.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}
    </div>
  );
}
