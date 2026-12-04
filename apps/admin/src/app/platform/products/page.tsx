import { formatMoney, type PlatformProductPage } from '@repo/contracts';
import {
  Badge,
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  Table,
  Td,
  Thumbnail,
} from '@/components/ui';
import { api } from '@/lib/api';
import { storefrontUrlFor } from '@/lib/storefront';
import {
  FilterBar,
  FilterSelect,
  queryOf,
  SearchBox,
  StoreCell,
  storeOptions,
} from '../commerce-parts';

const STATUS = {
  ACTIVE: { label: 'Active', tone: 'green' },
  DRAFT: { label: 'Draft', tone: 'gray' },
  ARCHIVED: { label: 'Archived', tone: 'yellow' },
} as const;

export default async function PlatformProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    storeId?: string;
    status?: string;
    productType?: string;
    page?: string;
  }>;
}) {
  const { q, storeId, status, productType, page } = await searchParams;
  const filters = { q, storeId, status, productType };
  const [products, stores] = await Promise.all([
    api<PlatformProductPage>('/platform/products', {
      query: { ...filters, page: Number(page) || 1 },
    }),
    storeOptions(storeId),
  ]);
  const filtered = Boolean(q || storeId || status || productType);

  return (
    <>
      <PageHeader
        title="Products"
        description="Every store's catalog, read-only. Merchants manage their own products in their store admin."
      />
      <FilterBar action="/platform/products" active={filtered}>
        <SearchBox defaultValue={q} placeholder="Title, vendor or SKU" label="Search products" />
        <FilterSelect
          name="storeId"
          label="All stores"
          defaultValue={storeId}
          options={stores.map((s) => ({ value: s.id, label: s.name }))}
        />
        <FilterSelect
          name="status"
          label="Any status"
          defaultValue={status}
          options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))}
        />
        <FilterSelect
          name="productType"
          label="All categories"
          defaultValue={productType}
          options={products.productTypes.map((t) => ({ value: t, label: t }))}
        />
      </FilterBar>
      <p className="mb-3 text-sm text-slate-500">
        {products.total.toLocaleString('en-IN')} {products.total === 1 ? 'product' : 'products'}
      </p>
      {products.items.length === 0 ? (
        <EmptyState
          title={filtered ? 'No products match these filters' : 'No products yet'}
          description={
            filtered
              ? 'Try a different search or clear the filters.'
              : 'Products appear here as merchants add them.'
          }
        />
      ) : (
        <>
          <Table
            head={['Product', 'Store', 'SKU', 'Category', 'Price', 'Stock', 'Status', 'Created']}
            numeric={[4, 5]}
          >
            {products.items.map((p) => {
              const s = STATUS[p.status];
              const price =
                p.priceMin === p.priceMax
                  ? formatMoney(p.priceMin, p.currency)
                  : `${formatMoney(p.priceMin, p.currency)} – ${formatMoney(p.priceMax, p.currency)}`;
              return (
                <tr key={p.id}>
                  <Td>
                    <div className="flex min-w-56 items-center gap-3">
                      <Thumbnail src={p.imageUrl} />
                      <div className="min-w-0">
                        {p.status === 'ACTIVE' && p.store.subdomain ? (
                          <a
                            href={`${storefrontUrlFor(p.store.subdomain)}/products/${p.handle}`}
                            target="_blank"
                            rel="noreferrer"
                            className="block truncate font-medium text-slate-900 hover:underline"
                          >
                            {p.title}
                            <span className="sr-only"> (opens the storefront in a new tab)</span>
                          </a>
                        ) : (
                          <span className="block truncate font-medium text-slate-900">
                            {p.title}
                          </span>
                        )}
                        <span className="block truncate text-xs text-slate-500">
                          {p.variantCount} {p.variantCount === 1 ? 'variant' : 'variants'}
                          {p.vendor ? ` · ${p.vendor}` : ''}
                        </span>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <StoreCell store={p.store} />
                  </Td>
                  <Td className="font-mono text-xs">{p.sku ?? '—'}</Td>
                  <Td>{p.productType ?? '—'}</Td>
                  <Td numeric>{price}</Td>
                  <Td numeric>
                    {p.inventory === null ? (
                      <span className="text-slate-400">Not tracked</span>
                    ) : p.inventory <= 0 ? (
                      <span className="text-red-700">{p.inventory}</span>
                    ) : (
                      p.inventory
                    )}
                  </Td>
                  <Td>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </Td>
                  <Td className="text-xs whitespace-nowrap text-slate-500">
                    {formatDateTime(p.createdAt)}
                  </Td>
                </tr>
              );
            })}
          </Table>
          <Pagination
            page={products.page}
            pageSize={products.pageSize}
            total={products.total}
            hrefFor={(n) => `/platform/products${queryOf({ ...filters, page: String(n) })}`}
          />
        </>
      )}
    </>
  );
}
