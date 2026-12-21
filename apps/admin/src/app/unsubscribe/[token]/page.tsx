import { redirect } from 'next/navigation';
import { buttonClass } from '@/components/ui';
import { api, ApiError } from '@/lib/api';

export const metadata = { title: 'Unsubscribe', robots: { index: false } };

/** A POST (the button), so scanners that open links in emails cannot unsubscribe anyone. */
async function unsubscribe(token: string): Promise<void> {
  'use server';
  const path = `/unsubscribe/${encodeURIComponent(token)}`;
  try {
    await api(`/public/marketing/unsubscribe/${encodeURIComponent(token)}`, {
      method: 'POST',
      auth: false,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status < 500 && error.status !== 429) {
      redirect(`${path}?state=invalid`);
    }
    throw error;
  }
  redirect(`${path}?state=done`);
}

export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ state?: string }>;
}) {
  const { token } = await params;
  const { state } = await searchParams;
  const text =
    state === 'done'
      ? {
          title: 'You are unsubscribed',
          body: 'You will not get marketing emails from MakeeShop any more. Emails about your account, billing and orders still arrive as usual.',
        }
      : state === 'invalid'
        ? {
            title: 'This link is not valid',
            body: 'It may have been copied incompletely. Use the link from the email again.',
          }
        : {
            title: 'Stop marketing emails?',
            body: 'MakeeShop will stop sending you marketing emails. Emails about your account, billing and orders are not affected.',
          };
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-card">
        <h1 className="text-xl font-semibold text-slate-900">{text.title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{text.body}</p>
        {state === 'done' || state === 'invalid' ? null : (
          <form action={unsubscribe.bind(null, token.slice(0, 100))} className="mt-6">
            <button type="submit" className={buttonClass('primary')}>
              Unsubscribe
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
