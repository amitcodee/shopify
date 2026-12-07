'use server';

import type { Collection, Paginated, ProductListItem } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { type FormState, optionalString, requiredString, toFormState } from '@/lib/form';

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

/** A product as the collection editor lists it. */
export interface CollectionProductPick {
  id: string;
  title: string;
  status: string;
  thumbnailUrl: string | null;
}

export type CollectionActionResult = { ok: true; message?: string } | { ok: false; error: string };

function collectionBody(formData: FormData) {
  const automated = formData.get('type') === 'automated';
  return {
    title: requiredString(formData, 'title'),
    handle: optionalString(formData, 'handle'),
    description: String(formData.get('description') ?? ''),
    ruleTag: automated ? (optionalString(formData, 'ruleTag') ?? null) : null,
    published: formData.get('published') === 'on',
    seoTitle: String(formData.get('seoTitle') ?? '').trim() || null,
    seoDescription: String(formData.get('seoDescription') ?? '').trim() || null,
    imageAlt: String(formData.get('imageAlt') ?? '').trim(),
  };
}

function imageFailure(error: unknown): string {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 413) return 'That image is too large. Use files up to 20 MB.';
  if (error.status === 415)
    return 'That file type is not supported. Use JPEG, PNG, WebP, GIF or AVIF.';
  if (error.status === 422) return 'The image could not be read. It may be damaged.';
  return error.problem.detail ?? 'The image could not be uploaded.';
}

/**
 * Saves the details and, for manual collections, the chosen products (in order). A new
 * collection also takes its cover image from the same form.
 */
export async function saveCollectionAction(
  storeId: string,
  collectionId: string | null,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const body = collectionBody(formData);
  if (formData.get('type') === 'automated' && !body.ruleTag) {
    return {
      error: 'Enter the tag that puts products in this automated collection.',
      fieldErrors: { ruleTag: 'Enter a tag' },
    };
  }
  const image = formData.get('image');
  if (image instanceof File && image.size > MAX_IMAGE_BYTES) {
    return { error: 'The cover image must be 20 MB or smaller.' };
  }
  const base = `/admin/stores/${storeId}/collections`;
  let saved: Collection;
  try {
    saved = collectionId
      ? await api<Collection>(`${base}/${collectionId}`, { method: 'PUT', body })
      : await api<Collection>(base, { method: 'POST', body });
    if (!body.ruleTag && formData.get('productsTouched') === '1') {
      await api(`${base}/${saved.id}/products`, {
        method: 'PUT',
        body: { productIds: formData.getAll('productIds').map(String) },
      });
    }
  } catch (error) {
    return toFormState(error, formData);
  }
  let imageError: string | null = null;
  if (image instanceof File && image.size > 0) {
    const upload = new FormData();
    upload.append('file', image, image.name);
    if (body.imageAlt) upload.set('alt', body.imageAlt);
    try {
      await api(`${base}/${saved.id}/image`, { method: 'POST', body: upload });
    } catch (error) {
      imageError = imageFailure(error);
    }
  }
  revalidatePath(`/s/${storeId}/collections`);
  revalidatePath(`/s/${storeId}/collections/${saved.id}`);
  if (!collectionId) {
    redirect(
      `/s/${storeId}/collections/${saved.id}?created=1${imageError ? '&image_failed=1' : ''}`,
    );
  }
  if (imageError) return { error: `Collection saved, but the image failed: ${imageError}` };
  return { success: 'Collection saved.' };
}

export async function setCollectionImageAction(
  storeId: string,
  collectionId: string,
  formData: FormData,
): Promise<CollectionActionResult> {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: 'Choose an image.' };
  if (file.size > MAX_IMAGE_BYTES) return { ok: false, error: 'Images must be 20 MB or smaller.' };
  const body = new FormData();
  body.append('file', file, file.name);
  const alt = String(formData.get('alt') ?? '').trim();
  if (alt) body.set('alt', alt);
  try {
    await api(`/admin/stores/${storeId}/collections/${collectionId}/image`, {
      method: 'POST',
      body,
    });
  } catch (error) {
    return { ok: false, error: imageFailure(error) };
  }
  revalidatePath(`/s/${storeId}/collections/${collectionId}`);
  revalidatePath(`/s/${storeId}/collections`);
  return { ok: true, message: 'Image saved.' };
}

export async function removeCollectionImageAction(
  storeId: string,
  collectionId: string,
): Promise<CollectionActionResult> {
  try {
    await api(`/admin/stores/${storeId}/collections/${collectionId}/image`, { method: 'DELETE' });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { ok: false, error: error.problem.detail ?? 'The image could not be removed.' };
  }
  revalidatePath(`/s/${storeId}/collections/${collectionId}`);
  revalidatePath(`/s/${storeId}/collections`);
  return { ok: true, message: 'Image removed.' };
}

/** Products matching a search (title, vendor, SKU or tag), for the product picker. */
export async function searchProductsAction(
  storeId: string,
  query: string,
): Promise<CollectionProductPick[]> {
  const page = await api<Paginated<ProductListItem>>(`/admin/stores/${storeId}/products`, {
    query: { pageSize: 30, ...(query.trim() ? { q: query.trim().slice(0, 100) } : {}) },
  });
  return page.items.map((p) => ({
    id: p.id,
    title: p.title,
    status: p.status,
    thumbnailUrl: p.thumbnailUrl,
  }));
}

export async function deleteCollectionAction(storeId: string, collectionId: string) {
  await api(`/admin/stores/${storeId}/collections/${collectionId}`, { method: 'DELETE' });
  revalidatePath(`/s/${storeId}/collections`);
  redirect(`/s/${storeId}/collections`);
}
