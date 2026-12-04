import 'server-only';
import type { ProblemDetails } from '@repo/contracts';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';
export const SESSION_COOKIE = 'admin_session';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: ProblemDetails,
  ) {
    super(problem.detail ?? problem.title);
  }
}

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Send the staff session token (default true). */
  auth?: boolean;
  query?: Record<string, string | number | undefined>;
}

/**
 * Server-side API client (backend-for-frontend). The browser never talks to the API directly:
 * the session token lives in an HttpOnly cookie on the admin origin and is forwarded here.
 */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, query } = options;
  const requestHeaders = new Headers({ accept: 'application/json' });
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set('content-type', 'application/json');
  }
  if (auth) {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (token) requestHeaders.set('authorization', `Bearer ${token}`);
  }
  const forwardedFor = (await headers()).get('x-forwarded-for');
  if (forwardedFor) requestHeaders.set('x-forwarded-for', forwardedFor);

  const url = new URL(`${API_URL}/api/v1${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  const res = await fetch(url, {
    method,
    headers: requestHeaders,
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });

  if (res.status === 401 && auth) redirect('/login?expired=1');
  if (!res.ok) {
    const problem = (await res.json().catch(() => null)) as ProblemDetails | null;
    // Trial over or subscription lapsed: everything but billing is locked, so go there.
    const storeId = /^\/admin\/stores\/([0-9a-f-]{36})\//.exec(path)?.[1];
    if (res.status === 402 && problem?.code === 'billing_required' && storeId) {
      redirect(`/s/${storeId}/settings/billing?locked=1`);
    }
    throw new ApiError(
      res.status,
      problem ?? { type: 'about:blank', title: res.statusText, status: res.status },
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Proxies a file download from the API (with the session) to the browser, keeping only safe
 * headers: the file is always a download, never rendered on the admin origin.
 */
export async function apiDownload(path: string): Promise<Response> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
    cache: 'no-store',
  });
  if (!res.ok || !res.body) {
    return new Response('Not found', { status: res.status === 401 ? 401 : 404 });
  }
  return new Response(res.body, {
    headers: {
      'Content-Type': res.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': res.headers.get('content-disposition') ?? 'attachment',
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
