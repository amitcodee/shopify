'use server';

import type { DeliveryCheck } from '@repo/contracts';
import { sf, StorefrontApiError } from '@/lib/api';

export async function checkPincodeAction(
  pincode: string,
): Promise<{ result?: DeliveryCheck; error?: string }> {
  const pin = pincode.replace(/\s+/g, '');
  if (!/^[1-9]\d{5}$/.test(pin)) return { error: 'Enter a valid 6-digit PIN code.' };
  try {
    return { result: await sf<DeliveryCheck>(`/delivery/${pin}`) };
  } catch (error) {
    if (error instanceof StorefrontApiError) return { error: error.message };
    throw error;
  }
}
