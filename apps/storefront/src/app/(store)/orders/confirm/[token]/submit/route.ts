import { isNotFound, sf } from '@/lib/api';

/**
 * The "Yes, confirm my order" form posts here (a plain form POST, so it works without
 * JavaScript and email link scanners, which only GET, cannot confirm). Answers with a 303 to the
 * order status page, a full page load, rather than a server action redirect.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const token = (await params).token.slice(0, 200);
  const back = `/orders/confirm/${encodeURIComponent(token)}`;
  try {
    const result = await sf<{ statusUrl: string }>(`/orders/confirm/${encodeURIComponent(token)}`, {
      method: 'POST',
    });
    const path = new URL(result.statusUrl).pathname;
    return seeOther(`${path}?from=checkout`);
  } catch (error) {
    if (isNotFound(error)) return seeOther(`${back}?expired=1`);
    return seeOther(`${back}?error=1`);
  }
}

function seeOther(location: string): Response {
  return new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store' } });
}
