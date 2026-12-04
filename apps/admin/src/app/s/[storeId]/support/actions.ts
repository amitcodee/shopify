'use server';

import type { SupportTicket } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { type FormState, toFormState } from '@/lib/form';
import { supportBody } from '@/lib/support-form';

export async function createTicketAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  let ticket: SupportTicket;
  try {
    ticket = await api<SupportTicket>(`/admin/stores/${storeId}/support/tickets`, {
      method: 'POST',
      body: supportBody(formData, ['subject', 'category', 'priority', 'body']),
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/support`);
  redirect(`/s/${storeId}/support/${ticket.id}`);
}

export async function replyTicketAction(
  storeId: string,
  ticketId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/support/tickets/${ticketId}/messages`, {
      method: 'POST',
      body: supportBody(formData, ['body']),
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/support`, 'layout');
  return { success: 'Reply sent to support.' };
}

export async function resolveTicketAction(storeId: string, ticketId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/support/tickets/${ticketId}/resolve`, { method: 'POST' });
  revalidatePath(`/s/${storeId}/support`, 'layout');
}
