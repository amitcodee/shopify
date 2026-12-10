'use server';

import { revalidatePath } from 'next/cache';
import { sf, StorefrontApiError } from '@/lib/api';
import { getCustomerToken } from '@/lib/shop';

/** Saves or removes a product; `signIn` when the shopper has no live session. */
export async function setWishlistAction(
  productId: string,
  save: boolean,
): Promise<{ saved: boolean } | { signIn: true }> {
  const customerToken = await getCustomerToken();
  if (!customerToken) return { signIn: true };
  try {
    await sf(`/customers/me/wishlist/${encodeURIComponent(productId)}`, {
      method: save ? 'PUT' : 'DELETE',
      customerToken,
    });
  } catch (error) {
    if (error instanceof StorefrontApiError && error.status === 401) return { signIn: true };
    throw error;
  }
  revalidatePath('/account', 'layout');
  return { saved: save };
}
