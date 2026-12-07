import type { ProductStatus } from '@repo/contracts';
import type { BadgeTone } from '@/components/ui';

export function statusTone(status: ProductStatus): BadgeTone {
  return status === 'ACTIVE' ? 'green' : status === 'DRAFT' ? 'yellow' : 'gray';
}

/** Shoppers can open the product page now: active and not scheduled for later. */
export function isLiveNow(product: { status: ProductStatus; scheduled: boolean }): boolean {
  return product.status === 'ACTIVE' && !product.scheduled;
}
