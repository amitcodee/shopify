import { findThemeTemplate } from '@repo/contracts';
import Link from 'next/link';
import { EmailFromLink } from '@/components/email-from-link';
import { ActionForm, Field, SubmitButton } from '@/components/form';
import { linkClass } from '@/components/ui';
import { marketingUrl } from '@/lib/storefront';
import { signupAction } from '../actions';

export const metadata = { title: 'Create account' };

/** `#email=` (or `?email=` without JavaScript) and `?template=` come from the marketing site. */
export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; template?: string }>;
}) {
  const { email, template: templateId } = await searchParams;
  const template = templateId ? findThemeTemplate(templateId) : undefined;
  return (
    <>
      <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-slate-900">
        Create your store
      </h1>
      <p className="mt-2 text-[15px] text-slate-500">Start your free trial. No card needed.</p>
      {template ? (
        <p className="mt-4 rounded-lg bg-indigo-50 px-3.5 py-2.5 text-sm text-indigo-900 ring-1 ring-indigo-600/10 ring-inset">
          Your store will start with the “{template.name}” template ({template.industryLabel} ·{' '}
          {template.styleLabel}).
        </p>
      ) : null}
      <ActionForm action={signupAction} className="mt-6 space-y-4">
        <Field
          name="name"
          label="Your name"
          icon="user"
          placeholder="Priya Sharma"
          autoComplete="name"
          required
          maxLength={100}
        />
        <Field
          name="email"
          label="Work email"
          type="email"
          icon="mail"
          placeholder="you@yourbrand.com"
          autoComplete="email"
          required
          defaultValue={email?.slice(0, 254)}
        />
        <EmailFromLink />
        {template ? <input type="hidden" name="template" value={template.id} /> : null}
        <Field
          name="password"
          label="Password"
          type="password"
          icon="lock"
          revealable
          placeholder="At least 12 characters"
          autoComplete="new-password"
          required
          minLength={12}
          hint="Use 12 or more characters. A short phrase is easy to remember."
        />
        <SubmitButton fullWidth>Create account</SubmitButton>
        <p className="text-center text-xs leading-5 text-slate-500">
          By creating an account you agree to our{' '}
          <a href={marketingUrl('/legal/terms')} className={linkClass}>
            Terms of Service
          </a>{' '}
          and{' '}
          <a href={marketingUrl('/legal/privacy')} className={linkClass}>
            Privacy Policy
          </a>
          .
        </p>
      </ActionForm>
      <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link href="/login" className={linkClass}>
          Sign in
        </Link>
      </p>
    </>
  );
}
