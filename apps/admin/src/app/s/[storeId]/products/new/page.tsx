import type { Collection, Supplier } from '@repo/contracts';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui';
import type { AiStatus } from '@repo/contracts';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { storeGst } from '@/lib/store-gst';
import {
  addExternalVideoAction,
  importImageAction,
  saveProductAction,
  searchVariantsAction,
  uploadImagesAction,
  uploadVideoAction,
} from '../actions';
import { ProductEditor } from '../product-editor';
import { guide } from '@/lib/storefront';

export const metadata = { title: 'Add product' };

export default async function NewProductPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  if (!store.permissions.includes('products:write')) notFound();
  const [facets, suppliers, collections, aiStatus, gst] = await Promise.all([
    api<{ vendors: string[]; productTypes: string[]; tags: string[] }>(
      `/admin/stores/${storeId}/products/facets`,
    ).catch(() => ({ vendors: [], productTypes: [], tags: [] })),
    api<Supplier[]>(`/admin/stores/${storeId}/suppliers`).catch(() => [] as Supplier[]),
    api<Collection[]>(`/admin/stores/${storeId}/collections`).catch(() => [] as Collection[]),
    api<AiStatus>(`/admin/stores/${storeId}/ai`).catch(() => null),
    storeGst(storeId),
  ]);
  return (
    <>
      <PageHeader
        title="Add product"
        description="Start with a title and price. You can add photos, variants and stock now or after saving."
        help={guide('add-products')}
        back={{ href: `/s/${storeId}/products`, label: 'Products' }}
      />
      <ProductEditor
        product={null}
        currency={store.currency}
        gst={gst}
        canWrite
        suggestions={facets}
        action={saveProductAction.bind(null, storeId, null)}
        suppliers={suppliers}
        searchVariants={searchVariantsAction.bind(null, storeId)}
        collections={collections.map((c) => ({ id: c.id, title: c.title, ruleTag: c.ruleTag }))}
        productsPath={`/s/${storeId}/products`}
        ai={aiStatus?.productTools ? { storeId } : undefined}
        uploaders={{
          upload: uploadImagesAction.bind(null, storeId),
          uploadVideo: uploadVideoAction.bind(null, storeId),
          addExternalVideo: addExternalVideoAction.bind(null, storeId),
          importImage: importImageAction.bind(null, storeId),
        }}
      />
    </>
  );
}
