import { type DeliverySettings, formatMoney, type ShippingZone } from '@repo/contracts';
import { ActionForm, Field, SelectField, SubmitButton, TextAreaField } from '@/components/form';
import { SheetButton } from '@/components/sheet';
import { Alert, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { ConfirmButton } from '../../confirm-button';
import {
  addRateAction,
  createZoneAction,
  deleteRateAction,
  deleteZoneAction,
  quickShippingAction,
  saveDeliveryAction,
} from '../commerce-actions';

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
/** "IN" -> "India" (the code itself when unknown). */
function regionName(code: string): string {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

export default async function ShippingPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const [store, zones, delivery] = await Promise.all([
    getStore(storeId),
    api<ShippingZone[]>(`/admin/stores/${storeId}/shipping-zones`),
    api<DeliverySettings>(`/admin/stores/${storeId}/delivery-settings`),
  ]);
  const canEdit = store.permissions.includes('settings:write');
  const money = (n: number) => formatMoney(n, store.currency);

  const conditions = (r: ShippingZone['rates'][number]) =>
    [
      r.minSubtotal !== null ? `orders ≥ ${money(r.minSubtotal)}` : null,
      r.maxSubtotal !== null ? `orders ≤ ${money(r.maxSubtotal)}` : null,
      r.minWeightGrams !== null ? `≥ ${r.minWeightGrams} g` : null,
      r.maxWeightGrams !== null ? `≤ ${r.maxWeightGrams} g` : null,
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <div className="space-y-6">
      {canEdit ? (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-slate-600">Zones group countries that share shipping rates.</p>
          <SheetButton
            label="Create zone"
            icon="plus"
            size="sm"
            title="Create a shipping zone"
            description="Group countries that share rates. Use * for the rest of the world."
          >
            <ActionForm action={createZoneAction.bind(null, storeId)} className="space-y-5">
              <Field name="name" label="Zone name" required placeholder="Domestic" />
              <Field
                name="countries"
                label="Countries"
                required
                placeholder="IN"
                hint="2-letter codes, comma separated"
              />
              <SubmitButton>Create zone</SubmitButton>
            </ActionForm>
          </SheetButton>
        </div>
      ) : null}
      {zones.length === 0 ? (
        <Alert tone="info">
          No shipping zones yet: customers currently get free standard shipping everywhere.
        </Alert>
      ) : null}
      {zones.length === 0 && canEdit ? (
        <Card
          title="Quick setup"
          description={`One rate for ${store.currency === 'INR' ? 'all of India' : 'every country'}, with free shipping above an order value if you like. You can change it any time.`}
        >
          <ActionForm
            action={quickShippingAction.bind(null, storeId, store.currency)}
            className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <Field
              name="price"
              label={`Shipping charge (${store.currency})`}
              required
              inputMode="decimal"
              defaultValue={store.currency === 'INR' ? '49' : '5'}
            />
            <Field
              name="freeOver"
              label="Free shipping on orders from (optional)"
              inputMode="decimal"
              defaultValue={store.currency === 'INR' ? '499' : ''}
              hint="Leave empty to always charge."
            />
            <SubmitButton>Set up shipping</SubmitButton>
          </ActionForm>
        </Card>
      ) : null}
      {zones.map((zone) => (
        <Card
          key={zone.id}
          title={zone.name}
          description={
            zone.countries.includes('*')
              ? 'Rest of world'
              : zone.countries.map((c) => regionName(c)).join(', ')
          }
          actions={
            canEdit ? (
              <div className="flex items-center gap-2">
                <SheetButton
                  label="Add rate"
                  icon="plus"
                  variant="secondary"
                  size="sm"
                  title={`Add a rate to ${zone.name}`}
                  description="Shoppers in this zone choose from its rates at checkout. Leave the limits empty to apply to every order."
                >
                  <ActionForm
                    action={addRateAction.bind(null, storeId, zone.id, store.currency)}
                    className="grid gap-4 sm:grid-cols-2"
                  >
                    <Field name="name" label="Name" required placeholder="Standard" />
                    <Field
                      name="price"
                      label={`Price (${store.currency})`}
                      required
                      inputMode="decimal"
                      placeholder="0.00"
                    />
                    <Field name="minSubtotal" label="Min order (optional)" inputMode="decimal" />
                    <Field name="maxSubtotal" label="Max order (optional)" inputMode="decimal" />
                    <Field
                      name="minWeightGrams"
                      label="Min weight g (optional)"
                      inputMode="numeric"
                    />
                    <Field
                      name="maxWeightGrams"
                      label="Max weight g (optional)"
                      inputMode="numeric"
                    />
                    <div className="sm:col-span-2">
                      <SubmitButton>Add rate</SubmitButton>
                    </div>
                  </ActionForm>
                </SheetButton>
                <ConfirmButton
                  action={deleteZoneAction.bind(null, storeId, zone.id)}
                  label="Delete zone"
                  confirmLabel="Delete"
                />
              </div>
            ) : null
          }
        >
          {zone.rates.length === 0 ? (
            <p className="text-sm text-slate-500">
              No rates — customers in this zone cannot check out.
            </p>
          ) : null}
          <ul className="divide-y divide-slate-100">
            {zone.rates.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <span className="font-medium">{r.name}</span> ·{' '}
                  {r.price === 0 ? 'Free' : money(r.price)}
                  {conditions(r) ? (
                    <span className="text-slate-500"> ({conditions(r)})</span>
                  ) : null}
                </span>
                {canEdit ? (
                  <form action={deleteRateAction.bind(null, storeId, r.id)}>
                    <button type="submit" className="text-xs text-red-600 hover:underline">
                      Remove
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ))}

      <Card
        title="Delivery & PIN codes"
        description="Shown on product pages as a PIN code check, and enforced at checkout for Indian addresses."
      >
        <ActionForm action={saveDeliveryAction.bind(null, storeId)} className="space-y-5">
          <fieldset disabled={!canEdit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                name="minDays"
                label="Fastest delivery (days)"
                type="number"
                min={0}
                max={60}
                defaultValue={delivery.minDays}
                placeholder="2"
              />
              <Field
                name="maxDays"
                label="Slowest delivery (days)"
                type="number"
                min={0}
                max={90}
                defaultValue={delivery.maxDays}
                placeholder="5"
                hint="Leave both empty to hide the delivery estimate."
              />
            </div>
            <SelectField
              name="pincodeMode"
              label="Where do you deliver?"
              defaultValue={delivery.pincodeMode}
              options={[
                { value: 'ALL', label: 'All PIN codes' },
                { value: 'ONLY', label: 'Only the PIN codes listed below' },
                { value: 'EXCEPT', label: 'All PIN codes except those listed below' },
              ]}
            />
            <TextAreaField
              name="pincodes"
              label="PIN codes"
              rows={3}
              defaultValue={delivery.pincodes.join(', ')}
              placeholder="411001, 411002, 560"
              hint="Separate with commas or new lines. A 3–5 digit prefix covers every PIN starting with it (560 = most of Bengaluru)."
            />
            <TextAreaField
              name="codBlockedPincodes"
              label="No cash on delivery at"
              rows={2}
              defaultValue={delivery.codBlockedPincodes.join(', ')}
              placeholder="Areas with many returned COD parcels"
              hint="Shoppers at these PIN codes must pay online."
            />
            {canEdit ? <SubmitButton>Save delivery settings</SubmitButton> : null}
          </fieldset>
        </ActionForm>
      </Card>
    </div>
  );
}
