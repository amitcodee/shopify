import { MarkSeen } from '@/components/notifications-bell';
import { type AdminCustomer, formatMoney, type Paginated } from '@repo/contracts';
import Link from 'next/link';
import {
  ButtonLink,
  Badge,
  EmptyState,
  formatDateTime,
  PageHeader,
  Pagination,
  SearchInput,
  Table,
  Td,
} from '@/components/ui';
import { SheetButton } from '@/components/sheet';
import { api } from '@/lib/api';
import { getStore } from '@/lib/session';
import { CustomerForm } from './customer-form';

export default async function CustomersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ q?: string; page?: string; tag?: string }>;
}) {
  const { storeId } = await params;
  const { q, page, tag } = await searchParams;
  const store = await getStore(storeId);
  const customers = await api<Paginated<AdminCustomer>>(`/admin/stores/${storeId}/customers`, {
    query: { q, tag, page: Number(page) || 1 },
  });
  const canManage = store.permissions.includes('customers:write');
  const base = `/s/${storeId}/customers`;

  return (
    <>
      <MarkSeen scope={storeId} list="customers" />
      <PageHeader
        title="Customers"
        description="People who ordered from you or created an account on your store. Open one to see their orders, addresses and email preferences."
        actions={
          <>
            <ButtonLink href={`/s/${storeId}/customers/segments`} variant="secondary" size="sm">
              Segments
            </ButtonLink>
            {canManage ? (
              <SheetButton
                label="Add customer"
                icon="plus"
                size="sm"
                title="Add a customer"
                description="For phone or offline buyers. They can create an account later with the same email."
              >
                <CustomerForm storeId={storeId} />
              </SheetButton>
            ) : null}
          </>
        }
      />
      <form action={base} className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          id="customer-search"
          label="Search customers"
          defaultValue={q}
          placeholder="Name, email, mobile or tag"
          className="w-full sm:w-72"
        />
        {tag ? (
          <p className="flex items-center gap-2 text-sm text-slate-600">
            Tagged <Badge tone="indigo">{tag}</Badge>
            <Link href={base} className="text-indigo-600 hover:underline">
              Clear
            </Link>
          </p>
        ) : null}
        <p className="text-[13px] text-slate-500 tabular-nums">
          {customers.total} {customers.total === 1 ? 'customer' : 'customers'}
        </p>
      </form>
      {customers.items.length === 0 ? (
        <EmptyState
          icon="customers"
          title="No customers yet"
          description="Customers are added automatically when they check out or create an account on your store."
        />
      ) : (
        <>
          <Table
            head={['Customer', 'Account', 'Orders', 'Spent', 'Since']}
            numeric={[2, 3]}
            phoneHidden={[1, 2, 4]}
          >
            {customers.items.map((c) => (
              <tr key={c.id}>
                <Td className="max-sm:max-w-[13rem]">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600"
                    >
                      {(c.name ?? c.email).trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`${base}/${c.id}`}
                        className="block truncate font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {c.name ?? c.email}
                      </Link>
                      <p className="truncate text-xs text-slate-500">
                        {c.email}
                        {c.phone ? ` · ${c.phone}` : ''}
                      </p>
                      {c.tags.length > 0 ? (
                        <p className="mt-1 flex flex-wrap gap-1">
                          {c.tags.slice(0, 4).map((t) => (
                            <Badge key={t} tone="indigo">
                              {t}
                            </Badge>
                          ))}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </Td>
                <Td phoneHidden>
                  {c.hasAccount ? <Badge tone="green">Account</Badge> : <Badge>Guest</Badge>}
                </Td>
                <Td numeric phoneHidden>
                  {c.ordersCount}
                </Td>
                <Td numeric className="font-medium text-slate-900">
                  {formatMoney(c.totalSpent, store.currency)}
                </Td>
                <Td phoneHidden className="whitespace-nowrap text-slate-500">
                  {formatDateTime(c.createdAt)}
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={customers.page}
            pageSize={customers.pageSize}
            total={customers.total}
            hrefFor={(n) =>
              `${base}?${new URLSearchParams({ ...(q ? { q } : {}), ...(tag ? { tag } : {}), page: String(n) })}`
            }
          />
        </>
      )}
    </>
  );
}
