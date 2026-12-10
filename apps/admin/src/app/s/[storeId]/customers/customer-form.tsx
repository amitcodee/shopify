import type { AdminCustomerDetail } from '@repo/contracts';
import { ActionForm, CheckboxField, Field, SubmitButton, TextAreaField } from '@/components/form';
import { saveCustomerAction } from './actions';

/** Add or edit a customer: contact details, staff note and tags. */
export function CustomerForm({
  storeId,
  customer,
}: {
  storeId: string;
  customer?: AdminCustomerDetail;
}) {
  return (
    <ActionForm
      action={saveCustomerAction.bind(null, storeId, customer?.id ?? null)}
      className="space-y-5"
    >
      <Field name="name" label="Name" defaultValue={customer?.name} autoComplete="off" />
      <Field
        name="email"
        label="Email"
        type="email"
        required
        defaultValue={customer?.email}
        hint={
          customer?.hasAccount
            ? 'They sign in with this email. Changing it signs them out.'
            : undefined
        }
      />
      <Field
        name="phone"
        label="Mobile number"
        type="tel"
        defaultValue={customer?.phone}
        placeholder="98765 43210"
      />
      <Field
        name="tags"
        label="Tags"
        defaultValue={customer?.tags.join(', ')}
        placeholder="vip, wholesale"
        hint="Separate with commas. Use them to search, filter and build segments."
      />
      <TextAreaField
        name="note"
        label="Note"
        rows={3}
        defaultValue={customer?.note}
        hint="Only your staff see this."
      />
      <CheckboxField
        name="acceptsMarketing"
        label="Agreed to receive marketing emails"
        defaultChecked={customer?.acceptsMarketing ?? false}
      />
      <SubmitButton>{customer ? 'Save customer' : 'Add customer'}</SubmitButton>
    </ActionForm>
  );
}
