'use server';

import {
  applyThemeTemplate,
  defaultTemplateFor,
  findThemeTemplate,
  type StoreSummary,
  type SubdomainCheck,
  type Theme,
  type ThemeTemplate,
} from '@repo/contracts';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';
import { clearStartTemplate } from '@/lib/session';

export async function createStoreAction(_: FormState, formData: FormData): Promise<FormState> {
  let store: StoreSummary;
  try {
    store = await api<StoreSummary>('/admin/stores', {
      method: 'POST',
      body: {
        name: requiredString(formData, 'name'),
        subdomain: requiredString(formData, 'subdomain'),
        contactEmail: requiredString(formData, 'contactEmail'),
        currency: requiredString(formData, 'currency'),
        onboarding: onboardingAnswers(formData),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  // The template picked on the marketing site wins unless the merchant chose another industry.
  const industry = optionalString(formData, 'industry') ?? '';
  const picked = findThemeTemplate(optionalString(formData, 'template') ?? '');
  // A premium pick is bought from the template store; start on the free default meanwhile.
  const premiumPick = picked?.industry === industry && picked.premium !== null;
  const template =
    picked?.industry === industry && !premiumPick ? picked : defaultTemplateFor(industry);
  if (template) await applyStarterTemplate(store.id, template);
  await clearStartTemplate();
  redirect(premiumPick ? `/s/${store.id}/settings/theme?tab=templates` : `/s/${store.id}`);
}

/** Optional wizard answers; unanswered questions are left out. */
function onboardingAnswers(formData: FormData) {
  const pick = (name: string) => optionalString(formData, name) || undefined;
  const channels = formData.getAll('channels').filter((c): c is string => typeof c === 'string');
  return {
    heardFrom: pick('heardFrom'),
    stage: pick('stage'),
    channels: channels.length ? channels : undefined,
    industry: pick('industry'),
  };
}

/** Best effort: the store exists either way, and the merchant can pick a template later. */
async function applyStarterTemplate(storeId: string, template: ThemeTemplate): Promise<void> {
  try {
    const current = await api<Theme>(`/admin/stores/${storeId}/theme`);
    await api(`/admin/stores/${storeId}/theme`, {
      method: 'PUT',
      body: applyThemeTemplate(template, current.settings),
    });
  } catch (error) {
    console.warn(`Could not apply starter template ${template.id} to store ${storeId}`, error);
  }
}

/** Live check for the store address field. */
export async function checkSubdomainAction(subdomain: string): Promise<SubdomainCheck> {
  return api<SubdomainCheck>(
    `/admin/stores/subdomain-check?subdomain=${encodeURIComponent(subdomain.slice(0, 64))}`,
  );
}
