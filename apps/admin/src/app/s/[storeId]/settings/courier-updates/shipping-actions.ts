'use server';

import type { ShippingOrderInfo } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import type { FormState } from '@/lib/form';
import { toFormState } from '@/lib/form';

const base = (storeId: string) => `/admin/stores/${storeId}/shipping-account`;
const page = (storeId: string) => `/s/${storeId}/settings/courier-updates`;

/** Connects the store's Shiprocket API user. The password is sent on and never echoed back. */
export async function connectShippingAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(base(storeId), {
      method: 'PUT',
      body: {
        email: String(formData.get('email') ?? '').trim(),
        password: String(formData.get('password') ?? ''),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(page(storeId));
  return { success: 'Shiprocket is connected.' };
}

export async function saveShippingSettingsAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const text = (name: string) => String(formData.get(name) ?? '').trim();
  try {
    await api(`${base(storeId)}/settings`, {
      method: 'PUT',
      body: {
        pickupLocation: text('pickupLocation'),
        autoPush: formData.get('autoPush') === 'on',
        defaultWeightGrams: text('defaultWeightGrams'),
        lengthCm: text('lengthCm'),
        breadthCm: text('breadthCm'),
        heightCm: text('heightCm'),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(page(storeId));
  return { success: 'Saved.' };
}

export async function disconnectShippingAction(storeId: string): Promise<void> {
  await api(base(storeId), { method: 'DELETE' });
  revalidatePath(page(storeId));
}

/** Sends one order to Shiprocket from the order page (or tries again after a failure). */
export async function sendOrderToShippingAction(
  storeId: string,
  orderId: string,
): Promise<{ ok: true; data: ShippingOrderInfo } | { ok: false; error: string }> {
  try {
    const data = await api<ShippingOrderInfo>(`${base(storeId)}/orders/${orderId}`, {
      method: 'POST',
    });
    revalidatePath(`/s/${storeId}/orders/${orderId}`);
    return { ok: true, data };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, error: error.message || 'Something went wrong. Please try again.' };
  }
}
