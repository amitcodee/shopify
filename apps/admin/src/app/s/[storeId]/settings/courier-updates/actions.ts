'use server';

import type { CourierProvider, CourierSecret } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import type { FormState } from '@/lib/form';
import { toFormState } from '@/lib/form';

export type CourierResult<T> = { ok: true; data: T } | { ok: false; error: string };

const base = (storeId: string) => `/admin/stores/${storeId}/courier-updates`;
const page = (storeId: string) => `/s/${storeId}/settings/courier-updates`;

function failed<T>(error: unknown): CourierResult<T> {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 429) {
    return { ok: false, error: 'That was a lot of tries. Wait a minute and try again.' };
  }
  return { ok: false, error: error.message || 'Something went wrong. Please try again.' };
}

/** Makes the store's webhook for a courier. The token in the answer is shown only once. */
export async function connectCourierAction(
  storeId: string,
  provider: CourierProvider,
): Promise<CourierResult<CourierSecret>> {
  try {
    const data = await api<CourierSecret>(base(storeId), { method: 'POST', body: { provider } });
    revalidatePath(page(storeId));
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}

/** A new token for the same address; the old one stops working at once. */
export async function rotateCourierTokenAction(
  storeId: string,
  linkId: string,
): Promise<CourierResult<CourierSecret>> {
  try {
    const data = await api<CourierSecret>(`${base(storeId)}/${linkId}/token`, { method: 'POST' });
    revalidatePath(page(storeId));
    return { ok: true, data };
  } catch (error) {
    return failed(error);
  }
}

export async function saveCourierSettingsAction(
  storeId: string,
  linkId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const on = (name: string) => formData.get(name) === 'on';
  try {
    await api(`${base(storeId)}/${linkId}`, {
      method: 'PUT',
      body: {
        enabled: on('enabled'),
        notifyCustomer: on('notifyCustomer'),
        autoFulfill: on('autoFulfill'),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(page(storeId));
  return { success: 'Saved.' };
}

export async function removeCourierAction(storeId: string, linkId: string): Promise<void> {
  await api(`${base(storeId)}/${linkId}`, { method: 'DELETE' });
  revalidatePath(page(storeId));
}
