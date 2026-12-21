import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';

type Context = { params: Promise<{ token: string }> };

/** The List-Unsubscribe header's address: Gmail and Yahoo POST here (RFC 8058). */
export async function POST(_request: Request, { params }: Context): Promise<Response> {
  const { token } = await params;
  try {
    await api(`/public/marketing/unsubscribe/${encodeURIComponent(token)}`, {
      method: 'POST',
      auth: false,
    });
  } catch (error) {
    if (error instanceof ApiError) return new Response(null, { status: error.status });
    throw error;
  }
  return new Response(null, { status: 200 });
}

/** Mail apps without one-click support open the address instead: show the button. */
export async function GET(_request: Request, { params }: Context): Promise<Response> {
  redirect(`/unsubscribe/${encodeURIComponent((await params).token)}`);
}
