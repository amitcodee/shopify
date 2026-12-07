import type { Collection } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { FlashToast } from '@/components/flash-toast';
import { Badge, Card, PageHeader } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { getStore } from '@/lib/session';
import { storefrontUrlFor } from '@/lib/storefront';
import { ConfirmButton } from '../../confirm-button';
import {
  deleteCollectionAction,
  removeCollectionImageAction,
  saveCollectionAction,
  searchProductsAction,
  setCollectionImageAction,
} from '../actions';
import { CollectionEditor } from '../collection-editor';

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string; collectionId: string }>;
  searchParams: Promise<{ created?: string; image_failed?: string }>;
}) {
  const { storeId, collectionId } = await params;
  const { created, image_failed: imageFailed } = await searchParams;
  const store = await getStore(storeId);
  let collection: Collection;
  try {
    collection = await api<Collection>(`/admin/stores/${storeId}/collections/${collectionId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const canWrite = store.permissions.includes('products:write');
  const facets = await api<{ tags: string[] }>(`/admin/stores/${storeId}/products/facets`).catch(
    () => ({ tags: [] as string[] }),
  );

  return (
    <>
      <PageHeader
        title={collection.title}
        back={{ href: `/s/${storeId}/collections`, label: 'Collections' }}
        meta={
          <>
            <Badge tone={collection.published ? 'green' : 'gray'}>
              {collection.published ? 'Visible' : 'Hidden'}
            </Badge>
            <Badge tone={collection.ruleTag ? 'indigo' : 'gray'}>
              {collection.ruleTag ? 'Automated' : 'Manual'}
            </Badge>
          </>
        }
      />
      {created ? <FlashToast param="created" message="Collection created." /> : null}
      {imageFailed ? (
        <FlashToast
          param="image_failed"
          message="Collection created, but the cover image could not be uploaded. Try again below."
        />
      ) : null}
      <CollectionEditor
        key={collection.updatedAt}
        collection={collection}
        canWrite={canWrite}
        storeUrl={storefrontUrlFor(store.subdomain)}
        action={saveCollectionAction.bind(null, storeId, collectionId)}
        setImage={setCollectionImageAction.bind(null, storeId, collectionId)}
        removeImage={removeCollectionImageAction.bind(null, storeId, collectionId)}
        searchProducts={searchProductsAction.bind(null, storeId)}
        tagSuggestions={facets.tags}
      />
      {canWrite ? (
        <div className="mt-6 lg:max-w-[calc(100%-324px)] xl:max-w-[calc(100%-344px)]">
          <Card title="Danger zone">
            <p className="mb-3 text-sm text-slate-600">
              Deleting a collection keeps its products. Menu links to it stop working.
            </p>
            <ConfirmButton
              action={deleteCollectionAction.bind(null, storeId, collectionId)}
              label="Delete collection"
              confirmLabel="Yes, delete collection"
            />
          </Card>
        </div>
      ) : null}
    </>
  );
}
