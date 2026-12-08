import { api } from '@/lib/api';

/** Downloads one MakeeShop invoice as a PDF (the API checks the invoice belongs to the store). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ storeId: string; invoiceId: string }> },
): Promise<Response> {
  const { storeId, invoiceId } = await params;
  const { filename, base64 } = await api<{ filename: string; base64: string }>(
    `/admin/stores/${storeId}/billing/invoices/${invoiceId}/pdf`,
  );
  return new Response(Buffer.from(base64, 'base64'), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
