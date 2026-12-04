'use client';

import { ActionForm, SubmitButton, TextAreaField } from '@/components/form';
import { AttachmentInput } from '@/components/support';
import { replyTicketAction } from '../actions';

export function ReplyForm({ storeId, ticketId }: { storeId: string; ticketId: string }) {
  return (
    <ActionForm action={replyTicketAction.bind(null, storeId, ticketId)}>
      <TextAreaField name="body" label="Message" rows={5} required maxLength={10000} />
      <AttachmentInput />
      <div className="flex justify-end">
        <SubmitButton>Send reply</SubmitButton>
      </div>
    </ActionForm>
  );
}
