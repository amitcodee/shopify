'use server';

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
  // No revalidatePath: in Next it re-renders the current page on every heart tap, and the hearts
  // already update on the client. Account pages are dynamic and read the wishlist fresh.
  return { saved: save };
}
