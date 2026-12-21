import 'server-only';
import type { TaxRate, TaxSettings } from '@repo/contracts';
import { api } from './api';

/** The store's India GST rate and whether prices include it; null when none is set (or hidden). */
export async function storeGst(
  storeId: string,
): Promise<{ included: boolean; rateBps: number } | null> {
  try {
    const [rates, settings] = await Promise.all([
      api<TaxRate[]>(`/admin/stores/${storeId}/tax-rates`),
      api<TaxSettings>(`/admin/stores/${storeId}/tax-settings`),
    ]);
    const india = rates.find((r) => r.country === 'IN' && r.region === '');
    return india && india.rateBps > 0
      ? { included: settings.pricesIncludeTax, rateBps: india.rateBps }
      : null;
  } catch {
    return null; // Staff without access to settings still edit products.
  }
}
