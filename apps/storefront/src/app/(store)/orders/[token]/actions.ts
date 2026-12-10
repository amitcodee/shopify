'use server';

import { revalidatePath } from 'next/cache';
import type { FormResult } from '@/components/form';
import { sf, StorefrontApiError } from '@/lib/api';

/** Cancels the order behind an order-status link (unshipped, nothing paid online). */
export async function cancelByLinkAction(token: string, _: FormResult): Promise<FormResult> {
  try {
    await sf(`/orders/${encodeURIComponent(token)}/cancel`, { method: 'POST' });
  } catch (error) {
    if (error instanceof StorefrontApiError) return { error: error.message };
    throw error;
  }
  revalidatePath(`/orders/${token}`);
  return { success: 'Order cancelled.' };
}
