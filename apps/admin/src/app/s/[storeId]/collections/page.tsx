import type { Collection } from '@repo/contracts';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import { Badge, ButtonLink, EmptyState, PageHeader, Table, Td } from '@/components/ui';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';

export default async function CollectionsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const store = await getStore(storeId);
  const collections = await api<Collection[]>(`/admin/stores/${storeId}/collections`);
  const base = `/s/${storeId}/collections`;
  const canWrite = store.permissions.includes('products:write');

  return (
    <>
      <PageHeader
        title="Collections"
        description="Groups of products, like “New arrivals” or “Under ₹999”. Add them to your menus so shoppers can browse by category."
        actions={
          canWrite ? (
            <ButtonLink href={`${base}/new`} size="sm" icon="plus">
              Create collection
            </ButtonLink>
          ) : null
        }
      />
      {collections.length === 0 ? (
        <EmptyState
          icon="collections"
          title="No collections yet"
          description="Create manual collections or automated ones based on a product tag."
        />
      ) : (
        <Table
          head={[
            <span key="img" className="sr-only">
              Image
            </span>,
            'Title',
            'Type',
            'Products',
            'Visibility',
          ]}
          numeric={[3]}
        >
          {collections.map((c) => (
            <tr key={c.id}>
              <Td>
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image.renditions.find((r) => r.width >= 200)?.url ?? c.image.url}
                    alt=""
                    className="h-10 w-10 rounded-md border border-slate-200 object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-md border border-dashed border-slate-200 text-slate-300">
                    <Icon name="image" className="h-4 w-4" />
                  </span>
                )}
              </Td>
              <Td>
                <Link
                  href={`${base}/${c.id}`}
                  className="font-medium text-slate-900 hover:text-indigo-600"
                >
                  {c.title}
                </Link>
                <p className="text-xs text-slate-500">/{c.handle}</p>
              </Td>
              <Td>
                {c.ruleTag ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Badge tone="indigo">Automated</Badge>
                    <span className="text-xs text-slate-500">Tag: {c.ruleTag}</span>
                  </span>
                ) : (
                  <span className="text-slate-500">Manual</span>
                )}
              </Td>
              <Td numeric>{c.productCount}</Td>
              <Td>
                <Badge tone={c.published ? 'green' : 'gray'}>
                  {c.published ? 'Visible' : 'Hidden'}
                </Badge>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
