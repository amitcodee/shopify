'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormResult } from '@/components/form';
import { sf, StorefrontApiError } from '@/lib/api';
import { clearCustomerToken, getCustomerToken } from '@/lib/shop';

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === 'string' ? value : '';
}

function values(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === 'string' && !k.startsWith('$') && !/password/i.test(k)) out[k] = v;
  }
  return out;
}

function toResult(error: unknown, formData?: FormData): FormResult {
  if (!(error instanceof StorefrontApiError)) throw error;
  if (error.status === 401) redirect('/account/login');
  const fieldErrors: Record<string, string> = {};
  for (const e of error.problem.errors ?? []) fieldErrors[e.path] ??= e.message;
  return {
    error: error.problem.errors?.length ? 'Please check the highlighted fields.' : error.message,
    fieldErrors,
    values: formData ? values(formData) : undefined,
  };
}

async function token(): Promise<string> {
  const t = await getCustomerToken();
  if (!t) redirect('/account/login');
  return t;
}

export async function saveProfileAction(_: FormResult, formData: FormData): Promise<FormResult> {
  try {
    await sf('/customers/me', {
      method: 'PUT',
      customerToken: await token(),
      body: {
        name: str(formData, 'name'),
        phone: str(formData, 'phone'),
        acceptsMarketing: formData.get('acceptsMarketing') === 'on',
      },
    });
  } catch (error) {
    return toResult(error, formData);
  }
  revalidatePath('/account', 'layout');
  return { success: 'Your details are saved.' };
}

export async function changePasswordAction(_: FormResult, formData: FormData): Promise<FormResult> {
  if (str(formData, 'newPassword') !== str(formData, 'confirmPassword')) {
    return {
      error: 'The new passwords do not match.',
      fieldErrors: { confirmPassword: 'Type the same new password again.' },
    };
  }
  try {
    await sf('/customers/me/password', {
      method: 'POST',
      customerToken: await token(),
      body: {
        currentPassword: str(formData, 'currentPassword'),
        newPassword: str(formData, 'newPassword'),
      },
    });
  } catch (error) {
    return toResult(error);
  }
  return { success: 'Password changed. Other devices were signed out.' };
}

/** Signs out on every device, this one too, then back to the sign-in page. */
export async function logoutEverywhereAction(): Promise<void> {
  try {
    await sf('/customers/me/logout-everywhere', { method: 'POST', customerToken: await token() });
  } catch (error) {
    if (!(error instanceof StorefrontApiError)) throw error;
  }
  await clearCustomerToken();
  redirect('/account/login');
}

export async function saveAddressAction(
  id: string | null,
  _: FormResult,
  formData: FormData,
): Promise<FormResult> {
  const body = {
    label: str(formData, 'label') || undefined,
    name: str(formData, 'name'),
    phone: str(formData, 'phone'),
    line1: str(formData, 'line1'),
    line2: str(formData, 'line2') || undefined,
    city: str(formData, 'city'),
    region: str(formData, 'region') || undefined,
    postalCode: str(formData, 'postalCode'),
    country: str(formData, 'country') || 'IN',
    isDefault: formData.get('isDefault') === 'on',
  };
  try {
    await sf(id ? `/customers/me/addresses/${id}` : '/customers/me/addresses', {
      method: id ? 'PUT' : 'POST',
      customerToken: await token(),
      body,
    });
  } catch (error) {
    return toResult(error, formData);
  }
  revalidatePath('/account', 'layout');
  return { redirectTo: '/account/addresses?saved=1' };
}

export async function deleteAddressAction(id: string): Promise<void> {
  await sf(`/customers/me/addresses/${id}`, { method: 'DELETE', customerToken: await token() });
  revalidatePath('/account', 'layout');
}

export async function setDefaultAddressAction(id: string): Promise<void> {
  await sf(`/customers/me/addresses/${id}/default`, {
    method: 'POST',
    customerToken: await token(),
  });
  revalidatePath('/account', 'layout');
}

export async function removeFromWishlistAction(productId: string): Promise<void> {
  await sf(`/customers/me/wishlist/${productId}`, {
    method: 'DELETE',
    customerToken: await token(),
  });
  revalidatePath('/account', 'layout');
}
