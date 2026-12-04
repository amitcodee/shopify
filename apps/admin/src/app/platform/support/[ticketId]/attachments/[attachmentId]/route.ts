import { apiDownload } from '@/lib/api';

/** Downloads a support ticket attachment (the API checks the platform role). */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ ticketId: string; attachmentId: string }> },
): Promise<Response> {
  const { ticketId, attachmentId } = await params;
  return apiDownload(`/platform/support/tickets/${ticketId}/attachments/${attachmentId}`);
}
