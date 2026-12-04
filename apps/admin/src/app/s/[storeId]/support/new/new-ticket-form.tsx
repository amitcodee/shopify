'use client';

import { ActionForm, Field, SelectField, SubmitButton, TextAreaField } from '@/components/form';
import { AttachmentInput, CATEGORY_OPTIONS, PRIORITY_OPTIONS } from '@/components/support';
import { Card } from '@/components/ui';
import { createTicketAction } from '../actions';

export function NewTicketForm({ storeId }: { storeId: string }) {
  return (
    <Card>
      <ActionForm action={createTicketAction.bind(null, storeId)}>
        <Field name="subject" label="Subject" required minLength={3} maxLength={150} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            name="category"
            label="Topic"
            options={[{ value: '', label: 'Choose a topic' }, ...CATEGORY_OPTIONS]}
            required
          />
          <SelectField
            name="priority"
            label="Priority"
            defaultValue="NORMAL"
            options={PRIORITY_OPTIONS}
            hint="Urgent: your store or checkout is down."
          />
        </div>
        <TextAreaField name="body" label="Message" rows={8} required maxLength={10000} />
        <AttachmentInput />
        <div className="flex justify-end">
          <SubmitButton>Send to support</SubmitButton>
        </div>
      </ActionForm>
    </Card>
  );
}
