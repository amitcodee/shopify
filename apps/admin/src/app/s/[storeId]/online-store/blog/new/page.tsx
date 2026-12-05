import { getCurrentUser, getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { PostEditor } from '../post-editor';

export default async function NewPostPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const [store, user] = await Promise.all([getStore(storeId), getCurrentUser()]);
  return (
    <PostEditor
      storeId={storeId}
      post={null}
      canWrite={store.permissions.includes('themes:write')}
      storeUrl={storefrontUrlFor(store.subdomain)}
      defaultAuthor={user.name}
    />
  );
}
