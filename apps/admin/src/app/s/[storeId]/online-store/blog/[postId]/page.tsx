import type { BlogPost } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { Card } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { getCurrentUser, getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { ConfirmButton } from '../../../confirm-button';
import { deletePostAction } from '../../actions';
import { PostEditor } from '../post-editor';

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ storeId: string; postId: string }>;
}) {
  const { storeId, postId } = await params;
  const [store, user] = await Promise.all([getStore(storeId), getCurrentUser()]);
  let post: BlogPost;
  try {
    post = await api<BlogPost>(
      `/admin/stores/${encodeURIComponent(storeId)}/blog-posts/${encodeURIComponent(postId)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
  const canWrite = store.permissions.includes('themes:write');
  return (
    <>
      <PostEditor
        key={post.id}
        storeId={storeId}
        post={post}
        canWrite={canWrite}
        storeUrl={storefrontUrlFor(store.subdomain)}
        defaultAuthor={user.name}
      />
      {canWrite ? (
        <div className="mx-auto max-w-3xl">
          <Card title="Danger zone">
            <ConfirmButton
              action={deletePostAction.bind(null, storeId, postId)}
              label="Delete post"
              confirmLabel="Yes, delete post"
            />
          </Card>
        </div>
      ) : null}
    </>
  );
}
