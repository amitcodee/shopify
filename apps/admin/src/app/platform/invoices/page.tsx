import { formatMoney, type PlatformInvoicePage } from '@repo/contracts';
import Link from 'next/link';
import {
  Badge,
  EmptyState,
  formatDateTime,
  linkClass,
  PageHeader,
  Pagination,
  Table,
  Td,
  ViewTabs,
} from '@/components/ui';
import { api } from '@/lib/api';
import { queryOf, SearchBox } from '../commerce-parts';
import { moneyList, Stat, statusLabel, statusTone } from '../parts';

export const metadata = { title: 'Invoices' };

export default async function PlatformInvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ side?: string; q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const side = params.side === 'merchant' ? 'merchant' : 'platform';
  const { q } = params;
  const data = await api<PlatformInvoicePage>('/platform/invoices', {
    query: { side, q, page: Number(params.page) || 1 },
  });
  const r = data.revenue;
  const platform = side === 'platform';

  return (
    <>
      <PageHeader
        title="Invoices"
        description="MakeeShop's own revenue and your merchants' revenue, kept apart."
      />
      <div className="mb-6">
        <ViewTabs
          label="Whose revenue"
          items={[
            { label: 'MakeeShop revenue', href: '/platform/invoices', active: platform },
            {
              label: 'Merchant revenue',
              href: '/platform/invoices?side=merchant',
              active: !platform,
            },
          ]}
        />
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        {platform ? (
          <>
            <Stat
              label="MakeeShop revenue (all time)"
              value={moneyList(r.platformAllTime)}
              hint="Plans and premium templates, GST included"
            />
            <Stat label="MakeeShop revenue (30 days)" value={moneyList(r.platform30d)} />
          </>
        ) : (
          <>
            <Stat
              label="Merchant sales (all time)"
              value={moneyList(r.merchantAllTime)}
              hint="Money your merchants earned, before refunds. Test payments not counted."
            />
            <Stat label="Merchant sales (30 days)" value={moneyList(r.merchant30d)} />
          </>
        )}
      </div>

      <form action="/platform/invoices" className="mb-4">
        {platform ? null : <input type="hidden" name="side" value="merchant" />}
        <SearchBox
          defaultValue={q}
          placeholder="Store name or address"
          label="Search invoices by store"
        />
      </form>

      {data.items.length === 0 ? (
        <EmptyState
          title={q ? 'No invoices match this search' : 'No invoices yet'}
          description={
            platform
              ? 'An invoice appears here each time a store pays for its plan.'
              : 'Paid orders from every store appear here.'
          }
        />
      ) : (
        <>
          <Table
            head={[
              'Invoice',
              'Store',
              platform ? 'Plan' : 'Order',
              platform ? 'GST' : 'Tax',
              'Total',
              'Status',
              'Date',
              '',
            ]}
            numeric={[3, 4]}
          >
            {data.items.map((i) => (
              <tr key={i.id}>
                <Td className="font-medium whitespace-nowrap text-slate-900">
                  {i.number ?? <span className="font-normal text-slate-500">No GST invoice</span>}
                </Td>
                <Td>
                  {i.store ? (
                    <Link href={`/platform/stores/${i.store.id}`} className={linkClass}>
                      {i.store.name}
                    </Link>
                  ) : (
                    <span className="text-slate-500">Erased store</span>
                  )}
                </Td>
                <Td>{i.description}</Td>
                <Td className="text-right tabular-nums">{formatMoney(i.tax, i.currency)}</Td>
                <Td className="text-right font-medium tabular-nums">
                  {formatMoney(i.amount, i.currency)}
                </Td>
                <Td>
                  <Badge tone={statusTone(i.status)}>{statusLabel(i.status)}</Badge>
                  {i.test ? <span className="ml-1.5 text-xs text-slate-500">Test</span> : null}
                </Td>
                <Td className="whitespace-nowrap">{formatDateTime(i.createdAt)}</Td>
                <Td>
                  {platform ? (
                    <a href={`/platform/invoices/${i.id}`} className={linkClass}>
                      PDF
                    </a>
                  ) : (
                    <Link href={`/platform/orders/${i.id}`} className={linkClass}>
                      View
                    </Link>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            hrefFor={(n) =>
              `/platform/invoices${queryOf({ side: platform ? undefined : side, q, page: String(n) })}`
            }
          />
        </>
      )}
    </>
  );
}
