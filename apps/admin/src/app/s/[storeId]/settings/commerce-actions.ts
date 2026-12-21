'use server';

import {
  applyThemeTemplate,
  findThemeTemplate,
  parseMoney,
  type TaxRate,
  type Theme,
  type ShippingZone,
  type ThemeDraft,
} from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';

const settingsPath = (storeId: string, tab: string) => `/s/${storeId}/settings/${tab}`;

function money(formData: FormData, key: string, currency: string): number | null | undefined {
  const raw = optionalString(formData, key);
  if (raw === undefined) return null;
  const parsed = parseMoney(raw, currency);
  return parsed === null ? undefined : parsed;
}

function integer(formData: FormData, key: string): number | null {
  const raw = optionalString(formData, key);
  return raw === undefined ? null : Number.parseInt(raw, 10);
}

// Theme
export async function saveThemeAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const text = (key: string) => requiredString(formData, key);
  const checked = (key: string) => formData.get(key) === 'on';
  try {
    await api(`/admin/stores/${storeId}/theme`, {
      method: 'PUT',
      body: {
        preset: text('preset'),
        settings: {
          template: text('template'),
          logoUrl: text('logoUrl'),
          logoWidth: integer(formData, 'logoWidth') ?? 140,
          logoWidthMobile: integer(formData, 'logoWidthMobile') ?? 100,
          faviconUrl: text('faviconUrl'),
          brandColor: text('brandColor'),
          accentColor: text('accentColor'),
          backgroundColor: text('backgroundColor'),
          surfaceColor: text('surfaceColor'),
          textColor: text('textColor'),
          font: text('font'),
          headingFont: text('headingFont'),
          headingCase: text('headingCase'),
          radius: text('radius'),
          buttonStyle: text('buttonStyle'),
          headerStyle: text('headerStyle'),
          cardStyle: text('cardStyle'),
          imageRatio: text('imageRatio'),
          gridColumns: integer(formData, 'gridColumns') ?? 4,
          density: text('density'),
          motion: text('motion'),
          footerStyle: text('footerStyle'),
          showCollections: checked('showCollections'),
          heroTitle: text('heroTitle'),
          heroSubtitle: text('heroSubtitle'),
          heroCta: text('heroCta'),
          featuredTitle: text('featuredTitle'),
          announcement: text('announcement'),
          stickyHeader: checked('stickyHeader'),
          cartStyle: text('cartStyle'),
          showTrustBar: checked('showTrustBar'),
          trustItem1: text('trustItem1'),
          trustItem2: text('trustItem2'),
          trustItem3: text('trustItem3'),
          showCollectionCarousels: checked('showCollectionCarousels'),
          showBrandStory: checked('showBrandStory'),
          brandStoryTitle: text('brandStoryTitle'),
          brandStoryText: text('brandStoryText'),
          showBlogPosts: checked('showBlogPosts'),
          showNewsletter: checked('showNewsletter'),
          newsletterTitle: text('newsletterTitle'),
          newsletterText: text('newsletterText'),
          socialInstagram: text('socialInstagram'),
          socialFacebook: text('socialFacebook'),
          socialX: text('socialX'),
          socialYoutube: text('socialYoutube'),
          socialTiktok: text('socialTiktok'),
        },
      },
    });
  } catch (error) {
    const state = toFormState(error, formData);
    // The API reports `settings.brandColor`; the form's fields are named `brandColor`.
    const fieldErrors = Object.fromEntries(
      Object.entries(state?.fieldErrors ?? {}).map(([key, message]) => [
        key.replace(/^settings\./, ''),
        message,
      ]),
    );
    return { ...state, fieldErrors };
  }
  revalidatePath(settingsPath(storeId, 'theme'));
  return { success: 'Theme saved. Your storefront updates within 30 seconds.' };
}

/** Applies a catalog template's design, keeping the merchant's own homepage text. */
export async function applyTemplateAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const template = findThemeTemplate(requiredString(formData, 'templateId'));
  if (!template) return { error: 'That template no longer exists.' };
  try {
    const current = await api<Theme>(`/admin/stores/${storeId}/theme`);
    await api(`/admin/stores/${storeId}/theme`, {
      method: 'PUT',
      body: applyThemeTemplate(template, current.settings),
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { error: `“${template.name}” could not be applied: ${error.message}` };
  }
  // An open draft of the live design follows too: otherwise the editor keeps showing the old
  // design and publishing it would quietly bring the old template back. Its own text stays.
  // A draft of a saved theme from the library is a different theme and is left alone.
  // The live store has already changed, so a failure here is reported, not treated as failure.
  let draftNote = '';
  try {
    const { draft } = await api<{ draft: ThemeDraft | null }>(
      `/admin/stores/${storeId}/theme/draft`,
    );
    if (draft && !draft.theme) {
      await api(`/admin/stores/${storeId}/theme/draft`, {
        method: 'PUT',
        body: applyThemeTemplate(template, draft.settings),
      });
    }
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    draftNote =
      ' Your unpublished editor changes still use the old design: discard them in the editor.';
  }
  revalidatePath(settingsPath(storeId, 'theme'));
  revalidatePath(settingsPath(storeId, 'theme/editor'));
  return {
    success: `“${template.name}” applied. Your storefront updates within 30 seconds.${draftNote}`,
  };
}

// Domains
export async function addDomainAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/domains`, {
      method: 'POST',
      body: { hostname: requiredString(formData, 'hostname') },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'domains'));
  return { success: 'Domain added. Publish the DNS records below, then verify.' };
}

export async function domainAction(
  storeId: string,
  domainId: string,
  action: 'verify' | 'primary' | 'remove',
  _: FormState,
): Promise<FormState> {
  try {
    if (action === 'remove') {
      await api(`/admin/stores/${storeId}/domains/${domainId}`, { method: 'DELETE' });
    } else {
      await api(`/admin/stores/${storeId}/domains/${domainId}/${action}`, { method: 'POST' });
    }
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath(settingsPath(storeId, 'domains'));
  return {
    success:
      action === 'verify'
        ? 'Domain verified.'
        : action === 'primary'
          ? 'Primary domain updated.'
          : 'Domain removed.',
  };
}

// Shipping
export async function createZoneAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const countries = requiredString(formData, 'countries')
    .split(/[\s,]+/)
    .map((c) => c.trim())
    .filter(Boolean);
  try {
    await api(`/admin/stores/${storeId}/shipping-zones`, {
      method: 'POST',
      body: { name: requiredString(formData, 'name'), countries },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'shipping'));
  return { success: 'Zone created.' };
}

export async function addRateAction(
  storeId: string,
  zoneId: string,
  currency: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const price = money(formData, 'price', currency);
  const minSubtotal = money(formData, 'minSubtotal', currency);
  const maxSubtotal = money(formData, 'maxSubtotal', currency);
  if (
    price === null ||
    price === undefined ||
    minSubtotal === undefined ||
    maxSubtotal === undefined
  ) {
    return { error: 'Enter valid amounts (e.g. 7.50).' };
  }
  try {
    await api(`/admin/stores/${storeId}/shipping-zones/${zoneId}/rates`, {
      method: 'POST',
      body: {
        name: requiredString(formData, 'name'),
        price,
        minSubtotal,
        maxSubtotal,
        minWeightGrams: integer(formData, 'minWeightGrams'),
        maxWeightGrams: integer(formData, 'maxWeightGrams'),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'shipping'));
  return { success: 'Rate added.' };
}

/**
 * One-click shipping for a new store: a domestic zone (India for rupee stores, everywhere
 * otherwise) with one paid rate and, optionally, free shipping from an order value.
 */
export async function quickShippingAction(
  storeId: string,
  currency: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const price = money(formData, 'price', currency);
  const freeOver = money(formData, 'freeOver', currency);
  if (price === null || price === undefined || freeOver === undefined) {
    return { error: 'Enter valid amounts (e.g. 49).' };
  }
  if (freeOver !== null && freeOver <= 0) {
    return { error: 'Free shipping needs an order value above zero, or leave it empty.' };
  }
  // The API caps amounts at 100,000,000 minor units; check before creating anything.
  if (price > 100_000_000 || (freeOver !== null && freeOver > 100_000_000)) {
    return { error: 'That amount is too large.' };
  }
  const domestic = currency === 'INR';
  const name = domestic ? 'India' : 'Everywhere';
  try {
    const zones = await api<ShippingZone[]>(`/admin/stores/${storeId}/shipping-zones`, {
      method: 'POST',
      body: { name, countries: [domestic ? 'IN' : '*'] },
    });
    const zone = zones.filter((z) => z.name === name && z.rates.length === 0).at(-1);
    if (!zone)
      return { error: 'The zone was created, but rates could not be added. Add them below.' };
    const base = `/admin/stores/${storeId}/shipping-zones/${zone.id}/rates`;
    try {
      await api(base, {
        method: 'POST',
        body: {
          name: 'Standard shipping',
          price,
          minSubtotal: null,
          maxSubtotal: freeOver !== null && price > 0 ? freeOver - 1 : null,
          minWeightGrams: null,
          maxWeightGrams: null,
        },
      });
      if (freeOver !== null && price > 0) {
        await api(base, {
          method: 'POST',
          body: {
            name: 'Free shipping',
            price: 0,
            minSubtotal: freeOver,
            maxSubtotal: null,
            minWeightGrams: null,
            maxWeightGrams: null,
          },
        });
      }
    } catch (error) {
      // An empty zone would leave shoppers there with no way to check out: undo it.
      await api(`/admin/stores/${storeId}/shipping-zones/${zone.id}`, { method: 'DELETE' }).catch(
        () => undefined,
      );
      throw error;
    }
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'shipping'));
  return { success: 'Shipping is set up. Shoppers see these rates at checkout.' };
}

export async function saveDeliveryAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/delivery-settings`, {
      method: 'PUT',
      body: {
        minDays: integer(formData, 'minDays'),
        maxDays: integer(formData, 'maxDays'),
        pincodeMode: String(formData.get('pincodeMode') ?? 'ALL'),
        pincodes: String(formData.get('pincodes') ?? ''),
        codBlockedPincodes: String(formData.get('codBlockedPincodes') ?? ''),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'shipping'));
  return { success: 'Delivery settings saved.' };
}

export async function deleteZoneAction(storeId: string, zoneId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/shipping-zones/${zoneId}`, { method: 'DELETE' });
  revalidatePath(settingsPath(storeId, 'shipping'));
}

export async function deleteRateAction(storeId: string, rateId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/shipping-rates/${rateId}`, { method: 'DELETE' });
  revalidatePath(settingsPath(storeId, 'shipping'));
}

// Taxes
export async function saveTaxRateAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const percent = Number(requiredString(formData, 'percent'));
  if (!Number.isFinite(percent) || percent < 0 || percent > 100)
    return { error: 'Enter a rate between 0 and 100.' };
  try {
    await api(`/admin/stores/${storeId}/tax-rates`, {
      method: 'PUT',
      body: {
        country: requiredString(formData, 'country'),
        region: optionalString(formData, 'region') ?? '',
        name: requiredString(formData, 'name'),
        rateBps: Math.round(percent * 100),
        appliesToShipping: formData.get('appliesToShipping') === 'on',
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'taxes'));
  return { success: 'Tax rate saved.' };
}

export async function deleteTaxRateAction(storeId: string, rateId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/tax-rates/${rateId}`, { method: 'DELETE' });
  revalidatePath(settingsPath(storeId, 'taxes'));
}

// GST registration (tax invoices)
export async function saveGstAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/gst`, {
      method: 'PUT',
      body: {
        gstin: requiredString(formData, 'gstin'),
        legalName: requiredString(formData, 'legalName'),
        address: requiredString(formData, 'address'),
        invoicePrefix: optionalString(formData, 'invoicePrefix') ?? 'INV',
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'taxes'));
  return { success: 'GST details saved. Paid orders now get a tax invoice.' };
}

export async function saveTaxSettingsAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const pricesIncludeTax = formData.get('pricesIncludeTax') === 'on';
  // Empty = leave the India rate as it is (it is removed in the tax rates list).
  const gstRaw = optionalString(formData, 'gstPercent');
  const gstPercent = gstRaw === undefined ? null : Number(gstRaw);
  if (gstPercent !== null && !(gstPercent >= 0 && gstPercent <= 100)) {
    return { error: 'Enter a GST rate between 0 and 100.' };
  }
  try {
    if (gstPercent !== null) {
      const rates = await api<TaxRate[]>(`/admin/stores/${storeId}/tax-rates`);
      const india = rates.find((r) => r.country === 'IN' && r.region === '');
      const rateBps = Math.round(gstPercent * 100);
      if (india?.rateBps !== rateBps) {
        await api(`/admin/stores/${storeId}/tax-rates`, {
          method: 'PUT',
          body: {
            country: 'IN',
            region: '',
            name: india?.name ?? 'GST',
            rateBps,
            appliesToShipping: india?.appliesToShipping ?? false,
          },
        });
      }
    }
    await api(`/admin/stores/${storeId}/tax-settings`, {
      method: 'PUT',
      body: { pricesIncludeTax },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(settingsPath(storeId, 'taxes'));
  return {
    success: pricesIncludeTax
      ? 'Saved. Checkout now takes tax out of your prices instead of adding it.'
      : 'Saved. Checkout now adds tax on top of your prices.',
  };
}

export async function removeGstAction(storeId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/gst`, { method: 'DELETE' });
  revalidatePath(settingsPath(storeId, 'taxes'));
}

// Discounts
export async function createDiscountAction(
  storeId: string,
  currency: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const type = requiredString(formData, 'type');
  let value = 0;
  if (type === 'PERCENTAGE') value = Number.parseInt(requiredString(formData, 'value'), 10);
  if (type === 'FIXED_AMOUNT')
    value = parseMoney(requiredString(formData, 'value'), currency) ?? -1;
  const minSubtotal = money(formData, 'minSubtotal', currency);
  if (minSubtotal === undefined) return { error: 'Enter a valid minimum order amount.' };
  const date = (key: string) => {
    const raw = optionalString(formData, key);
    return raw ? new Date(raw).toISOString() : null;
  };
  try {
    await api(`/admin/stores/${storeId}/discounts`, {
      method: 'POST',
      body: {
        code: requiredString(formData, 'code'),
        type,
        value,
        minSubtotal,
        usageLimit: integer(formData, 'usageLimit'),
        startsAt: date('startsAt'),
        endsAt: date('endsAt'),
        active: true,
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/discounts`);
  return { success: 'Discount created.' };
}

export async function toggleDiscountAction(
  storeId: string,
  discountId: string,
  active: boolean,
): Promise<void> {
  await api(`/admin/stores/${storeId}/discounts/${discountId}`, {
    method: 'PATCH',
    body: { active },
  });
  revalidatePath(`/s/${storeId}/discounts`);
}

export async function deleteDiscountAction(storeId: string, discountId: string): Promise<void> {
  await api(`/admin/stores/${storeId}/discounts/${discountId}`, { method: 'DELETE' });
  revalidatePath(`/s/${storeId}/discounts`);
}
