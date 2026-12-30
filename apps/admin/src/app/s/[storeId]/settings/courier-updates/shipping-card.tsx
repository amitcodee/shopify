import type { ShippingPush, ShippingStatus } from '@repo/contracts';
import Link from 'next/link';
import { ActionForm, CheckboxField, Field, SelectField, SubmitButton } from '@/components/form';
import { Badge, type BadgeTone, Card, formatDateTime, Table, Td } from '@/components/ui';
import { ConfirmButton } from '../../confirm-button';
import {
  connectShippingAction,
  disconnectShippingAction,
  saveShippingSettingsAction,
} from './shipping-actions';

const PUSH: Record<ShippingPush['status'], { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Sending', tone: 'yellow' },
  SENT: { label: 'In Shiprocket', tone: 'green' },
  FAILED: { label: 'Not sent', tone: 'red' },
};

/** Connect the store's Shiprocket account so confirmed orders appear there by themselves. */
export function ShippingAccountCard({
  storeId,
  status,
  canEdit,
}: {
  storeId: string;
  status: ShippingStatus;
  canEdit: boolean;
}) {
  const account = status.account;
  const pickups = account
    ? [
        ...new Set([
          ...(account.pickupLocation ? [account.pickupLocation] : []),
          ...account.pickupLocations,
        ]),
      ]
    : [];
  return (
    <>
      <Card
        title="Send orders to Shiprocket"
        description="Every confirmed order appears in your Shiprocket panel with the address, items, weight and the amount to collect, ready for you to choose a courier. You still book the courier and print the label in Shiprocket."
        actions={
          account ? (
            <Badge tone={account.problem ? 'yellow' : 'green'}>
              {account.problem ? 'Needs attention' : 'Connected'}
            </Badge>
          ) : null
        }
      >
        <div className="space-y-5">
          {account?.problem ? (
            <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {account.problem}
            </p>
          ) : null}
          {account ? (
            <p className="text-sm text-slate-700">
              Connected as <strong>{account.accountHint}</strong> since{' '}
              {formatDateTime(account.connectedAt)}.
            </p>
          ) : (
            <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-700">
              <li>
                In Shiprocket, open <strong>Settings → API → API Users</strong> and add an API user.
                Its email must be different from the one you log in to Shiprocket with.
              </li>
              <li>Shiprocket emails that user&apos;s password to your registered email.</li>
              <li>Enter the API user&apos;s email and password here.</li>
            </ol>
          )}
          {canEdit ? (
            <details open={!account} className="group">
              {account ? (
                <summary className="cursor-pointer text-sm font-medium text-indigo-600">
                  Change the API user
                </summary>
              ) : null}
              <div className={account ? 'mt-3' : ''}>
                <ActionForm action={connectShippingAction.bind(null, storeId)}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      name="email"
                      type="email"
                      label="API user email"
                      autoComplete="off"
                      required
                    />
                    <Field
                      name="password"
                      type="password"
                      label="API user password"
                      autoComplete="new-password"
                      revealable
                      required
                      hint="Stored encrypted. It is never shown again."
                    />
                  </div>
                  <SubmitButton>{account ? 'Save login' : 'Connect Shiprocket'}</SubmitButton>
                </ActionForm>
              </div>
            </details>
          ) : null}
          {account ? (
            <ActionForm action={saveShippingSettingsAction.bind(null, storeId)}>
              <fieldset disabled={!canEdit} className="space-y-4">
                {pickups.length > 0 ? (
                  <SelectField
                    name="pickupLocation"
                    label="Pickup address"
                    hint="Where the courier collects parcels. These are the pickup addresses saved in Shiprocket."
                    defaultValue={account.pickupLocation ?? pickups[0]}
                    options={pickups.map((p) => ({ value: p, label: p }))}
                  />
                ) : (
                  <Field
                    name="pickupLocation"
                    label="Pickup address"
                    hint="The nickname of a pickup address saved in Shiprocket (Settings → Pickup Addresses), for example Primary."
                    defaultValue={account.pickupLocation}
                    required
                  />
                )}
                <CheckboxField
                  name="autoPush"
                  label="Send every confirmed order automatically"
                  hint="Unticked, you send orders one by one with the button on the order page."
                  defaultChecked={account.autoPush}
                />
                <div>
                  <p className="text-sm font-medium text-slate-900">Usual parcel</p>
                  <p className="mb-2 text-xs text-slate-500">
                    The box size sent with each order, and the weight used when the products have
                    none. You can correct both in Shiprocket before booking.
                  </p>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <Field
                      name="defaultWeightGrams"
                      type="number"
                      min={1}
                      label="Weight (g)"
                      defaultValue={account.defaultWeightGrams}
                      required
                    />
                    <Field
                      name="lengthCm"
                      type="number"
                      min={1}
                      label="Length (cm)"
                      defaultValue={account.lengthCm}
                      required
                    />
                    <Field
                      name="breadthCm"
                      type="number"
                      min={1}
                      label="Breadth (cm)"
                      defaultValue={account.breadthCm}
                      required
                    />
                    <Field
                      name="heightCm"
                      type="number"
                      min={1}
                      label="Height (cm)"
                      defaultValue={account.heightCm}
                      required
                    />
                  </div>
                </div>
              </fieldset>
              {canEdit ? <SubmitButton>Save</SubmitButton> : null}
            </ActionForm>
          ) : null}
          {account && canEdit ? (
            <div className="border-t border-slate-100 pt-4">
              <ConfirmButton
                action={disconnectShippingAction.bind(null, storeId)}
                label="Disconnect"
                confirmLabel="Disconnect Shiprocket"
              />
            </div>
          ) : null}
        </div>
      </Card>

      {status.pushes.length > 0 ? (
        <Card
          title="Orders sent to Shiprocket"
          description="The last 30 orders and what Shiprocket answered."
          flush
        >
          <Table head={['Order', 'Result', 'Shiprocket order', 'When']}>
            {status.pushes.map((p) => (
              <tr key={p.id}>
                <Td>
                  <Link
                    href={`/s/${storeId}/orders/${p.orderId}`}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    #{p.orderNumber ?? '—'}
                  </Link>
                </Td>
                <Td>
                  <Badge tone={PUSH[p.status].tone}>{PUSH[p.status].label}</Badge>
                  {p.error && p.status !== 'SENT' ? (
                    <span className="mt-1 block text-xs text-slate-500">{p.error}</span>
                  ) : null}
                </Td>
                <Td>{p.externalOrderId ?? '—'}</Td>
                <Td>{formatDateTime(p.sentAt ?? p.createdAt)}</Td>
              </tr>
            ))}
          </Table>
        </Card>
      ) : null}
    </>
  );
}
