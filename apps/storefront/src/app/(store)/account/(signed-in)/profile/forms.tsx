'use client';

import type { CustomerAccount } from '@repo/contracts';
import { useActionState } from 'react';
import { type FormResult, Notice, TextField } from '@/components/form';
import { changePasswordAction, saveProfileAction } from '../actions';
import { useFormStatus } from 'react-dom';

function Save({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn btn-strong min-h-12 px-6 text-sm">
      {pending ? 'Saving…' : children}
    </button>
  );
}

export function ProfileForm({ account }: { account: CustomerAccount }) {
  const [state, action] = useActionState<FormResult, FormData>(saveProfileAction, undefined);
  const err = state?.fieldErrors ?? {};
  const v = state?.values;
  return (
    <form action={action} className="space-y-5">
      <Notice result={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          required
          defaultValue={v?.name ?? account.name ?? ''}
          error={err.name}
        />
        <TextField
          label="Email address"
          name="email"
          type="email"
          value={account.email}
          readOnly
          disabled
          hint="Your email is your sign-in. To change it, contact the store."
        />
      </div>
      <TextField
        label="Mobile number"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        placeholder="98765 43210"
        defaultValue={v?.phone ?? account.phone ?? ''}
        hint="10-digit Indian mobile, or include the country code (+44 …)."
        error={err.phone}
      />
      <label className="flex items-center gap-2.5 text-sm text-zinc-700">
        <input
          type="checkbox"
          name="acceptsMarketing"
          defaultChecked={v ? v.acceptsMarketing === 'on' : account.acceptsMarketing}
          className="size-4 accent-[var(--store-brand)]"
        />
        Send me offers and new arrivals by email
      </label>
      <Save>Save changes</Save>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState<FormResult, FormData>(changePasswordAction, undefined);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" key={state?.success ? 'done' : 'form'}>
      <Notice result={state} />
      <TextField
        label="Current password"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        error={err.currentPassword}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="New password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          hint="At least 12 characters."
          error={err.newPassword}
        />
        <TextField
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          error={err.confirmPassword}
        />
      </div>
      <Save>Change password</Save>
    </form>
  );
}
