import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { saveCollectionAction, searchProductsAction } from '../actions';
import { CollectionEditor } from '../collection-editor';

export const metadata = { title: 'Create collection' };

export default async function NewCollectionPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  if (!store.permissions.includes('products:write')) notFound();
  const facets = await api<{ tags: string[] }>(`/admin/stores/${storeId}/products/facets`).catch(
    () => ({ tags: [] as string[] }),
  );
  return (
    <>
      <PageHeader
        title="Create collection"
        description="Group products into a category or curated edit shoppers can browse."
        back={{ href: `/s/${storeId}/collections`, label: 'Collections' }}
      />
      <CollectionEditor
        collection={null}
        canWrite
        storeUrl={storefrontUrlFor(store.subdomain)}
        action={saveCollectionAction.bind(null, storeId, null)}
        searchProducts={searchProductsAction.bind(null, storeId)}
        tagSuggestions={facets.tags}
      />
    </>
  );
}
