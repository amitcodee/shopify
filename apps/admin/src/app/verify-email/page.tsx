import { redirect } from 'next/navigation';
import { ActionForm, SubmitButton } from '@/components/form';
import { TopBar } from '@/components/top-bar';
import { getCurrentUser } from '@/lib/session';
import { CodeInput } from './code-input';
import { resendVerificationAction, verifyEmailCodeAction } from './actions';

export const metadata = { title: 'Confirm your email' };

export default async function VerifyEmailNoticePage() {
  const user = await getCurrentUser();
  if (user.emailVerified) redirect('/onboarding');
  return (
    <>
      <TopBar user={user} />
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            className="size-6"
          >
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="mt-5 text-center text-2xl font-semibold tracking-tight text-slate-900">
          Check your email
        </h1>
        <p className="mt-2 text-center text-sm leading-6 text-slate-500">
          We sent a 6-digit code to <strong className="text-slate-800">{user.email}</strong>. Enter
          it below to confirm your address, then you can create your store.
        </p>
        <div className="mt-8 rounded-xl border border-slate-200/90 bg-white p-6 shadow-card">
          <ActionForm action={verifyEmailCodeAction}>
            <CodeInput />
            <SubmitButton>Confirm email</SubmitButton>
          </ActionForm>
          <p className="mt-4 text-center text-xs leading-5 text-slate-500">
            The code expires in 30 minutes. You can also use the button in the email.
          </p>
        </div>
        <div className="mt-6 text-center">
          <ActionForm
            action={resendVerificationAction}
            className="inline-flex flex-col items-center gap-2"
          >
            <p className="text-sm text-slate-600">Didn&apos;t get it? Check your spam folder, or</p>
            <SubmitButton variant="secondary" size="sm">
              Send a new code
            </SubmitButton>
          </ActionForm>
        </div>
      </main>
    </>
  );
}
