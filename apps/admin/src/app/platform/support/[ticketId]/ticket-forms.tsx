'use client';

import type { SupportPriority, SupportStaff, SupportStatus } from '@repo/contracts';
import {
  ActionForm,
  CheckboxField,
  SelectField,
  SubmitButton,
  TextAreaField,
} from '@/components/form';
import { AttachmentInput, PRIORITY_OPTIONS } from '@/components/support';
import { replySupportTicketAction, updateSupportTicketAction } from '../../actions';

const STATUS_OPTIONS: { value: SupportStatus; label: string }[] = [
  { value: 'OPEN', label: 'Open (needs reply)' },
  { value: 'PENDING', label: 'Waiting on merchant' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

export function StaffReplyForm({ ticketId }: { ticketId: string }) {
  return (
    <ActionForm action={replySupportTicketAction.bind(null, ticketId)}>
      <TextAreaField name="body" label="Message" rows={6} required maxLength={10000} />
      <AttachmentInput />
      <CheckboxField
        name="internal"
        label="Internal note"
        hint="Only platform staff see it; the merchant is not emailed and the status does not change."
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-60">
          <SelectField
            name="status"
            label="Then set status"
            defaultValue=""
            options={[
              { value: '', label: 'Waiting on merchant (default)' },
              ...STATUS_OPTIONS.filter((o) => o.value !== 'PENDING'),
            ]}
          />
        </div>
        <SubmitButton>Send</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ManageTicketForm({
  ticketId,
  status,
  priority,
  assignedToId,
  staff,
}: {
  ticketId: string;
  status: SupportStatus;
  priority: SupportPriority;
  assignedToId: string | null;
  staff: SupportStaff;
}) {
  return (
    <ActionForm action={updateSupportTicketAction.bind(null, ticketId)}>
      <SelectField name="status" label="Status" defaultValue={status} options={STATUS_OPTIONS} />
      <SelectField
        name="priority"
        label="Priority"
        defaultValue={priority}
        options={PRIORITY_OPTIONS}
      />
      <SelectField
        name="assignedToId"
        label="Assignee"
        defaultValue={assignedToId ?? ''}
        options={[
          { value: '', label: 'Unassigned' },
          ...staff.map((s) => ({ value: s.id, label: s.name })),
        ]}
      />
      <SubmitButton variant="secondary" fullWidth>
        Save
      </SubmitButton>
    </ActionForm>
  );
}
