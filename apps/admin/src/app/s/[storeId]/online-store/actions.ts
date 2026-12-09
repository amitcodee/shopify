'use server';

import {
  type MenuHandle,
  type MenuItem,
  type MenuLink,
  type Page,
  type PolicyKind,
  type StoreApps,
  policyKindSchema,
} from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';

function pageBody(formData: FormData) {
  return {
    title: requiredString(formData, 'title'),
    handle: optionalString(formData, 'handle'),
    body: requiredString(formData, 'body'),
    published: formData.get('published') === 'on',
  };
}

export async function savePageAction(
  storeId: string,
  pageId: string | null,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  let saved: Page;
  try {
    saved = pageId
      ? await api<Page>(`/admin/stores/${storeId}/pages/${pageId}`, {
          method: 'PUT',
          body: pageBody(formData),
        })
      : await api<Page>(`/admin/stores/${storeId}/pages`, {
          method: 'POST',
          body: pageBody(formData),
        });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/online-store/pages`);
  if (!pageId) redirect(`/s/${storeId}/online-store/pages/${saved.id}`);
  return { success: 'Page saved.' };
}

export async function deletePageAction(storeId: string, pageId: string) {
  await api(`/admin/stores/${storeId}/pages/${pageId}`, { method: 'DELETE' });
  revalidatePath(`/s/${storeId}/online-store/pages`);
  redirect(`/s/${storeId}/online-store/pages`);
}

export async function savePolicyAction(
  storeId: string,
  kind: PolicyKind,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const body = requiredString(formData, 'body');
  try {
    await api(`/admin/stores/${storeId}/policies/${policyKindSchema.parse(kind)}`, {
      method: 'PUT',
      body: { body },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/online-store/policies`);
  return { success: body.trim() ? 'Policy saved.' : 'Policy removed.' };
}

/**
 * Parses a "Link to" option value: "home", "catalog", "search", "url",
 * "collection:<handle>", "product:<handle>", "page:<handle>" or "policy:<kind>".
 */
function parseLink(target: string, url: string): MenuLink | null {
  const [type, value = ''] = target.split(':', 2);
  switch (type) {
    case 'home':
    case 'catalog':
    case 'search':
    case 'blog':
      return { type };
    case 'collection':
    case 'product':
    case 'page':
      return { type, handle: value };
    case 'policy':
      return { type, kind: value as PolicyKind };
    case 'url':
      return { type, url: url.trim() };
    case 'none':
      return { type };
    default:
      return null;
  }
}

/** A builder row as posted in the hidden "items" field. */
interface PostedNode {
  title?: unknown;
  target?: unknown;
  url?: unknown;
  children?: unknown;
}

/** The menu builder posts its rows as JSON in one hidden "items" field. */
export async function saveMenuAction(
  storeId: string,
  handle: MenuHandle,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  let posted: unknown;
  try {
    posted = JSON.parse(requiredString(formData, 'items') || '[]');
  } catch {
    return { error: 'The menu could not be read. Reload the page and try again.' };
  }
  let missing: string | null = null;
  const convert = (value: unknown, depth: number): MenuItem[] => {
    if (!Array.isArray(value)) return [];
    return value.flatMap((raw: PostedNode) => {
      const title = typeof raw.title === 'string' ? raw.title.trim() : '';
      if (!title) return [];
      const link = parseLink(
        typeof raw.target === 'string' ? raw.target : '',
        typeof raw.url === 'string' ? raw.url : '',
      );
      if (!link) {
        missing ??= title;
        return [];
      }
      // The deepest links (mega-menu column links) have no children field at all.
      return depth < 2
        ? [{ title, link, children: convert(raw.children, depth + 1) }]
        : [{ title, link } as MenuItem];
    });
  };
  const items = convert(posted, 0);
  if (missing) return { error: `Choose where “${missing}” links to.` };
  try {
    await api(`/admin/stores/${storeId}/menus/${handle}`, { method: 'PUT', body: { items } });
  } catch (error) {
    // Validation paths look like "items.3.children.1.link.url"; name the link instead.
    const state = toFormState(error, formData);
    const [path, message] = Object.entries(state?.fieldErrors ?? {})[0] ?? [];
    const indexes = [...(path ?? '').matchAll(/(?:items|children)\.(\d+)/g)].map((m) =>
      Number(m[1]),
    );
    type Named = { title: string; children?: Named[] };
    let node: Named | undefined;
    let list: Named[] = items;
    for (const i of indexes) {
      node = list[i];
      list = node?.children ?? [];
    }
    if (node && message) return { error: `“${node.title}”: ${message}` };
    if (path?.endsWith('children')) {
      return { error: 'A dropdown or column holds at most 12 links.' };
    }
    return state?.error
      ? { error: state.error }
      : { error: message ?? 'The menu could not be saved.' };
  }
  revalidatePath(`/s/${storeId}/online-store/navigation`);
  return { success: 'Menu saved. Your storefront shows it within 30 seconds.' };
}

export async function resetMenuAction(storeId: string, handle: MenuHandle) {
  await api(`/admin/stores/${storeId}/menus/${handle}`, { method: 'DELETE' });
  revalidatePath(`/s/${storeId}/online-store/navigation`);
}

export async function saveStorefrontAccessAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await api(`/admin/stores/${storeId}/storefront-access`, {
      method: 'PUT',
      body: {
        enabled: formData.get('enabled') === 'on',
        password: optionalString(formData, 'password'),
        message: requiredString(formData, 'message'),
      },
    });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/online-store/password`);
  return { success: 'Saved.' };
}

export async function deletePostAction(storeId: string, postId: string) {
  await api(`/admin/stores/${storeId}/blog-posts/${postId}`, { method: 'DELETE' });
  revalidatePath(`/s/${storeId}/online-store/blog`);
  redirect(`/s/${storeId}/online-store/blog`);
}

/** Online store → Preferences: home SEO, search-engine verification, analytics and cookie banner. */
export async function savePreferencesAction(
  storeId: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const text = (key: string) => requiredString(formData, key).trim();
  try {
    const current = await api<StoreApps>(`/admin/stores/${storeId}/apps`);
    const next: StoreApps = {
      ...current,
      seo: {
        homeTitle: text('seo.homeTitle'),
        homeDescription: text('seo.homeDescription'),
        shareImageUrl: text('seo.shareImageUrl'),
        googleVerification: text('seo.googleVerification'),
        bingVerification: text('seo.bingVerification'),
      },
      tracking: {
        googleAnalyticsId: text('tracking.googleAnalyticsId'),
        clarityId: text('tracking.clarityId'),
      },
      cookieNotice: {
        enabled: formData.get('cookieNotice.enabled') === 'on',
        message: text('cookieNotice.message') || current.cookieNotice.message,
      },
    };
    await api(`/admin/stores/${storeId}/apps`, { method: 'PUT', body: next });
  } catch (error) {
    return toFormState(error, formData);
  }
  revalidatePath(`/s/${storeId}/online-store/preferences`);
  return { success: 'Preferences saved. Your storefront shows them within 30 seconds.' };
}
