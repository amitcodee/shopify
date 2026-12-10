'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { FollowRedirect } from '@/components/follow-redirect';
import { type FormResult, Notice, Submit, TextField } from '@/components/form';
import { completeLinkAction, forgotPasswordAction, loginAction, registerAction } from './actions';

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
