'use server';

import type { BlogPost, BlogPostInput, Paginated, ProductListItem } from '@repo/contracts';
import { revalidatePath } from 'next/cache';
import { api, ApiError } from '@/lib/api';

/** Result of an editor action: data on success, or a message (and field errors) to show. */
export type BlogResult<T> =
  { ok: true; data: T } | { ok: false; error: string; fields?: Record<string, string> };

async function attempt<T>(run: () => Promise<T>): Promise<BlogResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const fields: Record<string, string> = {};
    for (const issue of error.problem.errors ?? []) {
      if (issue.path && !fields[issue.path]) fields[issue.path] = issue.message;
    }
    return {
      ok: false,
      error: Object.keys(fields).length ? 'Please fix the highlighted fields.' : error.message,
      fields,
    };
  }
}

const base = (storeId: string) => `/admin/stores/${encodeURIComponent(storeId)}/blog-posts`;

/** Creates or updates a post from the editor's state (sent as JSON, not form fields). */
export async function saveBlogPostAction(
  storeId: string,
  postId: string | null,
  input: BlogPostInput,
): Promise<BlogResult<BlogPost>> {
  const result = await attempt(() =>
    postId
      ? api<BlogPost>(`${base(storeId)}/${encodeURIComponent(postId)}`, {
          method: 'PUT',
          body: input,
        })
      : api<BlogPost>(base(storeId), { method: 'POST', body: input }),
  );
  if (result.ok) revalidatePath(`/s/${storeId}/online-store/blog`);
  return result;
}

/** Uploads a cover or in-article image; the editor puts the returned link into the post. */
export async function uploadBlogImageAction(storeId: string, form: FormData) {
  return attempt(() =>
    api<{ url: string; width: number; height: number }>(`${base(storeId)}/assets`, {
      method: 'POST',
      body: form,
    }),
  );
}

export type ProductPick = { handle: string; title: string; image: string | null };

/** Products for the "product" block's picker. */
export async function searchBlogProductsAction(
  storeId: string,
  q: string,
): Promise<BlogResult<ProductPick[]>> {
  return attempt(async () => {
    const page = await api<Paginated<ProductListItem>>(
      `/admin/stores/${encodeURIComponent(storeId)}/products`,
      { query: { q: q.slice(0, 100), status: 'ACTIVE' } },
    );
    return page.items.slice(0, 8).map((p) => ({
      handle: p.handle,
      title: p.title,
      image: p.thumbnailUrl ?? p.imageUrl,
    }));
  });
}
