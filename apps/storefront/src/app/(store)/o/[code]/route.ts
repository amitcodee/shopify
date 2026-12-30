import { sf } from '@/lib/api';

/**
 * Short order links (`/o/<code>`) from WhatsApp messages: the long signed order link does not fit
 * a chat message. Redirects to the page the code stands for; an unknown code goes to the home page.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
): Promise<Response> {
  const code = (await params).code.slice(0, 32);
  let location = '/';
  if (/^[A-Za-z0-9]{6,32}$/.test(code)) {
    try {
      const { path } = await sf<{ path: string }>(`/short-links/${code}`);
      if (path.startsWith('/orders/') || path.startsWith('/invoices/')) location = path;
    } catch {
      location = '/';
    }
  }
  return new Response(null, {
    status: 302,
    headers: { location, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}
