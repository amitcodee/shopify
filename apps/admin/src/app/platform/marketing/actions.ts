'use server';

import {
  emailSchema,
  type ImportLeadsResult,
  LEAD_IMPORT_BATCH,
  type MarketingContent,
  parseCsv,
} from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';
import {
  type FormState,
  formValues,
  optionalString,
  requiredString,
  toFormState,
} from '@/lib/form';

function content(formData: FormData): MarketingContent {
  return {
    subject: requiredString(formData, 'subject'),
    heading: requiredString(formData, 'heading'),
    body: requiredString(formData, 'body').replace(/\r\n/g, '\n'),
    buttonLabel: requiredString(formData, 'buttonLabel'),
    buttonUrl: requiredString(formData, 'buttonUrl').trim(),
  };
}

export async function sendCampaignAction(_: FormState, formData: FormData): Promise<FormState> {
  const test = formData.get('intent') !== 'send';
  if (!test && formData.get('confirm') !== 'on') {
    return {
      error: 'Tick "Yes, send this" to confirm the real send.',
      values: formValues(formData),
    };
  }
  try {
    if (test) {
      await api('/platform/marketing/test', {
        method: 'POST',
        body: { audience: requiredString(formData, 'audience'), ...content(formData) },
      });
      // Keep the edited text in the form: the real send usually follows.
      return { success: 'Test sent to your email.', values: formValues(formData) };
    }
    const { recipients } = await api<{ recipients: number }>('/platform/marketing/campaigns', {
      method: 'POST',
      body: { audience: requiredString(formData, 'audience'), ...content(formData) },
    });
    revalidatePath('/platform/marketing');
    return { success: `Sending to ${recipients} ${recipients === 1 ? 'person' : 'people'}.` };
  } catch (error) {
    return toFormState(error, formData);
  }
}

export async function stopCampaignAction(campaignId: string, _: FormState): Promise<FormState> {
  try {
    await api(`/platform/marketing/campaigns/${campaignId}/stop`, { method: 'POST' });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath('/platform/marketing');
  return { success: 'Campaign stopped.' };
}

export async function saveReminderAction(_: FormState, formData: FormData): Promise<FormState> {
  const enabled = formData.get('enabled') === 'on';
  try {
    await api('/platform/marketing/checkout-reminder', {
      method: 'PUT',
      body: { enabled, ...content(formData) },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath('/platform/marketing');
  return { success: enabled ? 'Saved. The reminder is on.' : 'Saved. The reminder is off.' };
}

// ── Leads ────────────────────────────────────────────────────────────────────

const MAX_LEADS = 20_000;
const HEADERS = {
  email: /^(e-?mail|email (address|id)|mail)$/i,
  name: /^(name|full name|customer name|contact name|first name)$/i,
  phone: /^(phone|mobile|phone number|mobile number|contact number|whatsapp)$/i,
};

type LeadRow = { email: string; name: string | null; phone: string | null };

/** Reads leads from CSV text: named columns, or (without a header row) email, name, phone. */
function readLeads(text: string): { rows: LeadRow[]; invalid: number } {
  // Excel in some regions saves "CSV" with semicolons; pasted cells arrive with tabs.
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const separator = first.includes(',') ? ',' : first.includes('\t') ? '\t' : ';';
  const table = parseCsv(separator === ',' ? text : text.replaceAll(separator, ','));
  const head = (table[0] ?? []).map((cell) => cell.trim());
  const find = (pattern: RegExp) => head.findIndex((cell) => pattern.test(cell));
  const named = find(HEADERS.email) >= 0;
  const at = named
    ? { email: find(HEADERS.email), name: find(HEADERS.name), phone: find(HEADERS.phone) }
    : { email: 0, name: 1, phone: 2 };
  const rows = new Map<string, LeadRow>();
  let invalid = 0;
  for (const cells of named ? table.slice(1) : table) {
    if (cells.every((cell) => cell.trim() === '')) continue;
    const email = emailSchema.safeParse((cells[at.email] ?? '').trim());
    if (!email.success) {
      invalid++;
      continue;
    }
    rows.set(email.data, {
      email: email.data,
      name: cells[at.name]?.trim().slice(0, 100) || null,
      phone: cells[at.phone]?.trim().slice(0, 30) || null,
    });
  }
  return { rows: [...rows.values()], invalid };
}

export async function importLeadsAction(_: FormState, formData: FormData): Promise<FormState> {
  const fail = (error: string): FormState => ({ error, values: formValues(formData) });
  const file = formData.get('file');
  const uploaded = file instanceof File && file.size > 0 ? await file.text() : '';
  const text = uploaded || (optionalString(formData, 'pasted') ?? '');
  if (!text) return fail('Choose a CSV file or paste the contacts.');
  if (text.startsWith('PK')) {
    return fail('This is an Excel file. Open it and use Save As → CSV, then upload that.');
  }
  if (formData.get('consent') !== 'on') {
    return fail('Confirm that these people agreed to get emails from you.');
  }
  let leads: ReturnType<typeof readLeads>;
  try {
    leads = readLeads(text);
  } catch {
    return fail('The file could not be read as CSV. Check for a missing quote mark.');
  }
  if (leads.rows.length === 0) return fail('No valid email addresses were found.');
  if (leads.rows.length > MAX_LEADS) {
    return fail(`Upload at most ${MAX_LEADS.toLocaleString('en-IN')} contacts at a time.`);
  }
  const total: ImportLeadsResult = { added: 0, duplicates: 0, existingUsers: 0 };
  try {
    for (let i = 0; i < leads.rows.length; i += LEAD_IMPORT_BATCH) {
      const part = await api<ImportLeadsResult>('/platform/marketing/leads', {
        method: 'POST',
        body: {
          source: requiredString(formData, 'source'),
          consent: true,
          rows: leads.rows.slice(i, i + LEAD_IMPORT_BATCH),
        },
      });
      total.added += part.added;
      total.duplicates += part.duplicates;
      total.existingUsers += part.existingUsers;
    }
  } catch (error) {
    revalidatePath('/platform/leads');
    if (error instanceof ApiError && total.added > 0) {
      return fail(
        `${total.added} contacts were added, then the upload stopped: ${error.message} Upload the file again to add the rest.`,
      );
    }
    return toFormState(error, formData);
  }
  revalidatePath('/platform/leads');
  const notes = [
    total.duplicates ? `${total.duplicates} already on the list` : '',
    total.existingUsers ? `${total.existingUsers} already MakeeShop users` : '',
    leads.invalid ? `${leads.invalid} without a valid email` : '',
  ].filter(Boolean);
  return {
    success: `${total.added} added.${notes.length ? ` Skipped: ${notes.join(', ')}.` : ''}`,
  };
}

export async function deleteLeadAction(leadId: string, _: FormState): Promise<FormState> {
  try {
    await api(`/platform/marketing/leads/${leadId}`, { method: 'DELETE' });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath('/platform/leads');
  return { success: 'Removed.' };
}
