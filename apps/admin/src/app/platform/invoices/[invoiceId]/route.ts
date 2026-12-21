import { api } from '@/lib/api';

/** Downloads one of MakeeShop's invoices as a PDF (the API checks the platform role). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ invoiceId: string }> },
): Promise<Response> {
  const { invoiceId } = await params;
  const { filename, base64 } = await api<{ filename: string; base64: string }>(
    `/platform/invoices/${encodeURIComponent(invoiceId)}/pdf`,
  );
  return new Response(Buffer.from(base64, 'base64'), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
