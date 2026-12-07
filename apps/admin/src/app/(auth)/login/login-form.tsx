'use client';

import { useActionState, useEffect, useState } from 'react';
import { Field, SubmitButton } from '@/components/form';
import { Alert, inputClass } from '@/components/ui';
import { loginAction, resendLoginCodeAction } from '../actions';

/** "Send a new code" for email 2FA; it keeps the same sign-in challenge. */
function ResendCode({
  mfaToken,
  sentTo,
  onSent,
}: {
  mfaToken: string;
  sentTo?: string;
  onSent: (sentTo: string) => void;
}) {
  const [state, resend] = useActionState(resendLoginCodeAction, {
    mfaToken,
    mfaMethod: 'email',
    sentTo,
  });
  useEffect(() => {
    if (state?.sentTo && state.success) onSent(state.sentTo);
  }, [state, onSent]);
  return (
    <form action={resend} className="text-center">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <button
        type="submit"
        className="text-[13px] font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
      >
        Didn&apos;t get it? Send a new code
      </button>
      {state?.success ? <p className="mt-1 text-xs text-emerald-700">{state.success}</p> : null}
    </form>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  const [resentTo, setResentTo] = useState<string | null>(null);
  const email = state?.mfaMethod === 'email';
  const sentTo = resentTo ?? state?.sentTo;

  if (state?.mfaToken) {
    return (
      <div className="mt-7 space-y-4">
        <form action={action} className="space-y-4">
          {state.error ? <Alert tone="error">{state.error}</Alert> : null}
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="mfaToken" value={state.mfaToken} />
          <input type="hidden" name="mfaMethod" value={state.mfaMethod ?? 'totp'} />
          {sentTo ? <input type="hidden" name="sentTo" value={sentTo} /> : null}
          <p className="text-sm text-slate-600">
            {email
              ? `We emailed a 6-digit code to ${sentTo ?? 'your inbox'}. It expires in 10 minutes.`
              : 'Enter the 6-digit code from your authenticator app.'}
          </p>
          <div className="space-y-1.5">
            <label htmlFor="code" className="block text-[13px] font-medium text-slate-800">
              {email ? 'Code from the email' : 'Authentication code'}
            </label>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              className={`${inputClass} w-full py-2 text-center text-base tracking-[0.5em]`}
            />
          </div>
          <SubmitButton fullWidth>Verify</SubmitButton>
        </form>
        {email ? (
          <ResendCode mfaToken={state.mfaToken} sentTo={sentTo} onSent={setResentTo} />
        ) : null}
      </div>
    );
  }

  return (
    <form action={action} className="mt-7 space-y-4">
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <input type="hidden" name="next" value={next} />
      <Field
        name="email"
        label="Email"
        type="email"
        icon="mail"
        placeholder="you@yourbrand.com"
        autoComplete="email"
        required
      />
      <Field
        name="password"
        label="Password"
        type="password"
        icon="lock"
        revealable
        placeholder="Your password"
        autoComplete="current-password"
        required
      />
      <SubmitButton fullWidth>Sign in</SubmitButton>
    </form>
  );
}
