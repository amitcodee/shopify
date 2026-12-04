import type { Paginated, PlatformStore } from '@repo/contracts';
import { api } from '@/lib/api';

const MAX_PAGES = 200; // 20,000 stores at 100 a page.

/** One CSV cell: quoted, and defused when a spreadsheet would read it as a formula. */
function cell(value: string | number | null): string {
  let text = value === null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

/** Downloads the stores matching the current filters as CSV (platform staff only: the API
 * checks the platform role on every page it serves). */
export async function GET(request: Request): Promise<Response> {
  const search = new URL(request.url).searchParams;
  const filters = {
    q: search.get('q') || undefined,
    status: search.get('status') || undefined,
    billing: search.get('billing') || undefined,
    planId: search.get('planId') || undefined,
  };
  const rows: PlatformStore[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const batch = await api<Paginated<PlatformStore>>('/platform/stores', {
      query: { ...filters, page, pageSize: 100 },
    });
    rows.push(...batch.items);
    if (page * batch.pageSize >= batch.total) break;
  }
  const head = [
    'Store',
    'Address',
    'Owner email',
    'Status',
    'Plan',
    'Subscription',
    'Payments',
    'Products',
    'Staff',
    'Orders this month',
    'Created',
  ];
  const lines = rows.map((s) =>
    [
      s.name,
      s.subdomain,
      s.ownerEmail,
      s.status,
      s.plan,
      s.subscriptionStatus,
      s.paymentsStatus,
      s.usage.products,
      s.usage.staff,
      s.usage.ordersThisMonth,
      s.createdAt,
    ]
      .map(cell)
      .join(','),
  );
  const csv = `﻿${[head.map(cell).join(','), ...lines].join('\r\n')}\r\n`;
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="stores-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
