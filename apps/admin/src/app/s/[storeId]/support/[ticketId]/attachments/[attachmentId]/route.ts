import { apiDownload } from '@/lib/api';

/** Downloads a support ticket attachment (the API checks store membership). */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ storeId: string; ticketId: string; attachmentId: string }> },
): Promise<Response> {
  const { storeId, ticketId, attachmentId } = await params;
  return apiDownload(
    `/admin/stores/${storeId}/support/tickets/${ticketId}/attachments/${attachmentId}`,
  );
}
