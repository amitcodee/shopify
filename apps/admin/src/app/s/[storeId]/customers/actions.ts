'use server';

import type { AdminCustomerDetail } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';

export async function redactCustomerAction(storeId: string, customerId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/customers/${customerId}/redact`, { method: 'POST' });
  revalidatePath(`/s/${storeId}/customers/${customerId}`);
}

/** Adds a customer (customerId null) or saves edits to one. */
export async function saveCustomerAction(
  storeId: string,
  customerId: string | null,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const body = {
    email: requiredString(formData, 'email'),
    name: optionalString(formData, 'name') ?? null,
    phone: optionalString(formData, 'phone') ?? null,
    note: optionalString(formData, 'note') ?? null,
    tags: String(formData.get('tags') ?? ''),
    acceptsMarketing: formData.get('acceptsMarketing') === 'on',
  };
  const base = `/admin/stores/${storeId}/customers`;
  let saved: AdminCustomerDetail;
  try {
    saved = customerId
      ? await api<AdminCustomerDetail>(`${base}/${customerId}`, { method: 'PUT', body })
      : await api<AdminCustomerDetail>(base, { method: 'POST', body });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/customers`, 'layout');
  if (!customerId) redirect(`/s/${storeId}/customers/${saved.id}`);
  return { success: 'Customer saved.' };
}
