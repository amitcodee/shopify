'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { FollowRedirect } from '@/components/follow-redirect';
import { type FormResult, Notice, Submit, TextField } from '@/components/form';
import {
  completeLinkAction,
  forgotPasswordAction,
  loginAction,
  registerAction,
  verifyEmailAction,
} from './actions';

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <FollowRedirect to={state?.redirectTo} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Notice result={state} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      <Submit>Sign in</Submit>
      <p className="flex justify-between gap-4 pt-2 text-sm text-zinc-600">
        <Link
          href="/account/register"
          className="font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-current"
        >
          Create account
        </Link>
        <Link
          href="/account/forgot"
          className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900 hover:decoration-current"
        >
          Forgot password?
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, undefined);
  const err = state?.fieldErrors ?? {};
  const v = state?.values;
  if (state?.success) return <Notice result={state} />;
  return (
    <form action={action} className="space-y-5">
      <FollowRedirect to={state?.redirectTo} />
      <Notice result={state} />
      <TextField
        label="Full name"
        name="name"
        autoComplete="name"
        required
        defaultValue={v?.name}
        error={err.name}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={v?.email}
        error={err.email}
      />
      <TextField
        label="Mobile number"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        placeholder="98765 43210"
        defaultValue={v?.phone}
        hint="For order and delivery updates. Include the country code if outside India."
        error={err.phone}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        required
        hint="At least 12 characters."
        error={err.password}
      />
      <label className="flex items-center gap-2.5 text-sm text-zinc-700">
        <input
          type="checkbox"
          name="acceptsMarketing"
          className="size-4 accent-[var(--store-brand)]"
        />{' '}
        Email me about news and offers
      </label>
      <Submit>Create account</Submit>
      <p className="pt-1 text-center text-sm text-zinc-600">
        Already have an account?{' '}
        <Link
          href="/account/login"
          className="font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-current"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action} className="space-y-5">
      <FollowRedirect to={state?.redirectTo} />
      <Notice result={state} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <Submit>Send reset link</Submit>
    </form>
  );
}

/**
 * The emailed sign-up link. In the browser that signed up it confirms the address by itself
 * (the password was chosen on the sign-up form); anywhere else it asks for a password.
 */
export function ConfirmEmail({ token, signedUpHere }: { token: string; signedUpHere: boolean }) {
  const [state, setState] = useState<Awaited<ReturnType<typeof verifyEmailAction>>>(
    signedUpHere ? {} : { needsPassword: true },
  );
  const started = useRef(false);
  useEffect(() => {
    if (!signedUpHere || started.current) return;
    started.current = true;
    verifyEmailAction(token).then(setState, () =>
      setState({ error: 'Something went wrong. Reload the page to try again.' }),
    );
  }, [signedUpHere, token]);

  if (state.needsPassword) {
    return (
      <div className="space-y-5">
        <p className="text-center text-sm text-zinc-600">
          Choose a password to finish setting up your account.
        </p>
        <SetPasswordForm purpose="activate" token={token} />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="space-y-5">
        <Notice result={{ error: state.error }} />
        <p className="text-center text-sm text-zinc-600">
          <Link
            href="/account/register"
            className="font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-current"
          >
            Sign up again
          </Link>{' '}
          to get a new link.
        </p>
      </div>
    );
  }
  return (
    <p role="status" className="text-center text-sm text-zinc-600">
      <FollowRedirect to={state.redirectTo} />
      {state.redirectTo ? 'Email confirmed. Signing you in…' : 'Confirming your email…'}
    </p>
  );
}

export function SetPasswordForm({
  purpose,
  token,
}: {
  purpose: 'activate' | 'reset';
  token: string;
}) {
  const [state, action] = useActionState(
    completeLinkAction.bind(null, purpose, token) as (
      s: FormResult,
      f: FormData,
    ) => Promise<FormResult>,
    undefined,
  );
  return (
    <form action={action} className="space-y-5">
      <FollowRedirect to={state?.redirectTo} />
      <Notice result={state} />
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        required
        error={state?.fieldErrors?.password}
      />
      <Submit>{purpose === 'activate' ? 'Activate account' : 'Reset password'}</Submit>
    </form>
  );
}
