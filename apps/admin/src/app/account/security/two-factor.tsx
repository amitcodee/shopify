'use client';

import { useActionState, useState } from 'react';
import { SubmitButton } from '@/components/form';
import { Icon, type IconName } from '@/components/icons';
import { Alert, buttonClass, inputClass } from '@/components/ui';
import {
  disableTwoFactorAction,
  enableEmailTwoFactorAction,
  enableTwoFactorAction,
  sendEmailCodeAction,
  startTwoFactorAction,
} from './actions';

type Method = 'totp' | 'email';

function CodeInput({ id, label = '6-digit code' }: { id: string; label?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium text-slate-800">
        {label}
      </label>
      <input
        id={id}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        required
        placeholder="000000"
        className={`${inputClass} w-44 py-2 text-center font-mono text-base tracking-[0.4em]`}
      />
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-4 pb-6 before:absolute before:top-8 before:bottom-1 before:left-[13px] before:w-px before:bg-slate-200 last:pb-0 last:before:hidden">
      <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-3 pt-0.5">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        {children}
      </div>
    </li>
  );
}

function MethodCard({
  icon,
  title,
  body,
  badge,
  onClick,
}: {
  icon: IconName;
  title: string;
  body: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-slate-900 group-hover:text-white">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
          {title}
          {badge ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
              {badge}
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-[13px] leading-5 text-slate-500">{body}</span>
      </span>
      <Icon name="external" className="mt-1 h-4 w-4 text-slate-300 group-hover:text-slate-500" />
    </button>
  );
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-[13px] font-medium text-slate-500 hover:text-slate-900"
    >
      ← Choose another method
    </button>
  );
}

function CopyKey({ secret }: { secret: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="rounded-md bg-slate-100 px-2.5 py-1.5 font-mono text-[13px] tracking-wider break-all text-slate-800">
        {secret.replace(/(.{4})/g, '$1 ').trim()}
      </code>
      <button
        type="button"
        className={buttonClass('secondary', 'sm')}
        onClick={() => {
          void navigator.clipboard.writeText(secret).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          });
        }}
      >
        {copied ? 'Copied' : 'Copy key'}
      </button>
    </div>
  );
}

/** Authenticator app: scan the QR code (or type the key), then confirm with a code. */
function AppSetup({ onBack }: { onBack: () => void }) {
  const [setupState, startSetup] = useActionState(startTwoFactorAction, undefined);
  const [enableState, enable] = useActionState(enableTwoFactorAction, undefined);
  const setup = setupState?.totpSetup;

  if (!setup) {
    return (
      <form action={startSetup} className="space-y-4">
        {setupState?.error ? <Alert tone="error">{setupState.error}</Alert> : null}
        <p className="text-sm leading-6 text-slate-600">
          Use Google Authenticator, Microsoft Authenticator, 1Password or any app that shows 6-digit
          codes. Have your phone ready.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton>Show QR code</SubmitButton>
          <BackLink onClick={onBack} />
        </div>
      </form>
    );
  }

  return (
    <form action={enable} className="space-y-5">
      {enableState?.error ? <Alert tone="error">{enableState.error}</Alert> : null}
      <ol>
        <Step n={1} title="Scan this QR code with your authenticator app">
          <div className="flex flex-wrap items-start gap-5">
            <div
              className="h-44 w-44 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-sm [&>svg]:h-full [&>svg]:w-full"
              role="img"
              aria-label="QR code for your authenticator app"
              // Drawn server-side by the qrcode library from the setup URL, not user input.
              dangerouslySetInnerHTML={{ __html: setup.qrSvg ?? '' }}
            />
            <div className="min-w-0 flex-1 space-y-2 text-[13px] leading-5 text-slate-600">
              <p>
                In the app, tap <span className="font-medium text-slate-800">+</span> then{' '}
                <span className="font-medium text-slate-800">Scan a QR code</span>.
              </p>
              <p>Can&apos;t scan? Choose “Enter a setup key” and type this key:</p>
              <CopyKey secret={setup.secret} />
              <a
                href={setup.otpauthUrl}
                className="inline-block font-medium text-slate-900 underline"
              >
                On this phone? Open in the authenticator app
              </a>
            </div>
          </div>
        </Step>
        <Step n={2} title="Enter the 6-digit code the app shows">
          <CodeInput id="enable-code" />
        </Step>
      </ol>
      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
        <SubmitButton>Turn on two-factor authentication</SubmitButton>
        <BackLink onClick={onBack} />
      </div>
    </form>
  );
}

/** Email: send a code to the account's inbox, then confirm with it. */
function EmailSetup({ email, onBack }: { email: string; onBack: () => void }) {
  const [sendState, send] = useActionState(sendEmailCodeAction, undefined);
  const [enableState, enable] = useActionState(enableEmailTwoFactorAction, undefined);
  const sentTo = sendState?.sentTo;

  return (
    <div className="space-y-5">
      {sendState?.error ? <Alert tone="error">{sendState.error}</Alert> : null}
      {enableState?.error ? <Alert tone="error">{enableState.error}</Alert> : null}
      <ol>
        <Step n={1} title="Get a code by email">
          <p className="text-[13px] leading-5 text-slate-600">
            We send a 6-digit code to <span className="font-medium text-slate-800">{email}</span>.
            You will get a new one each time you sign in.
          </p>
          <form action={send}>
            <SubmitButton variant={sentTo ? 'secondary' : 'primary'} size="sm">
              {sentTo ? 'Send a new code' : 'Send code'}
            </SubmitButton>
          </form>
          {sentTo ? (
            <p className="text-[13px] text-emerald-700">
              Sent to {sentTo}. It expires in 10 minutes; check spam if it is not there.
            </p>
          ) : null}
        </Step>
        <Step n={2} title="Enter the code from the email">
          <form action={enable} id="email-enable" className="space-y-4">
            <CodeInput id="email-enable-code" />
          </form>
        </Step>
      </ol>
      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
        <SubmitButton form="email-enable" disabled={!sentTo}>
          Turn on two-factor authentication
        </SubmitButton>
        <BackLink onClick={onBack} />
      </div>
    </div>
  );
}

function TurnOff({ method }: { method: Method }) {
  const [sendState, send] = useActionState(sendEmailCodeAction, undefined);
  const [disableState, disable] = useActionState(disableTwoFactorAction, undefined);
  const needsEmail = method === 'email';
  return (
    <details className="group rounded-xl border border-slate-200">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-slate-700">
        Turn off two-factor authentication
        <span className="text-slate-400 group-open:rotate-180">⌄</span>
      </summary>
      <div className="space-y-4 border-t border-slate-100 px-4 py-4">
        {sendState?.error ? <Alert tone="error">{sendState.error}</Alert> : null}
        {disableState?.error ? <Alert tone="error">{disableState.error}</Alert> : null}
        <p className="text-[13px] leading-5 text-slate-600">
          {needsEmail
            ? 'We email you a code to confirm it is you.'
            : 'Enter a current code from your authenticator app.'}{' '}
          Your other devices will be signed out.
        </p>
        {needsEmail ? (
          <form action={send} className="flex flex-wrap items-center gap-3">
            <SubmitButton variant="secondary" size="sm">
              {sendState?.sentTo ? 'Send a new code' : 'Email me a code'}
            </SubmitButton>
            {sendState?.sentTo ? (
              <span className="text-[13px] text-emerald-700">Sent to {sendState.sentTo}</span>
            ) : null}
          </form>
        ) : null}
        <form action={disable} className="flex flex-wrap items-end gap-3">
          <CodeInput id="disable-code" />
          <SubmitButton variant="danger" disabled={needsEmail && !sendState?.sentTo}>
            Turn off
          </SubmitButton>
        </form>
      </div>
    </details>
  );
}

export function TwoFactor({ method, email }: { method: Method | null; email: string }) {
  const [choice, setChoice] = useState<Method | null>(null);

  if (method) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-200">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-emerald-600 ring-1 ring-emerald-200">
            <Icon name={method === 'totp' ? 'shield' : 'mail'} className="h-[18px] w-[18px]" />
          </span>
          <div className="text-sm">
            <p className="font-semibold text-emerald-900">Two-factor authentication is on</p>
            <p className="text-[13px] text-emerald-800">
              {method === 'totp'
                ? 'Each sign-in asks for a code from your authenticator app.'
                : `Each sign-in emails a code to ${email}.`}
            </p>
          </div>
        </div>
        <TurnOff method={method} />
      </div>
    );
  }

  if (choice === 'totp') return <AppSetup onBack={() => setChoice(null)} />;
  if (choice === 'email') return <EmailSetup email={email} onBack={() => setChoice(null)} />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Choose how you get your sign-in code:</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <MethodCard
          icon="shield"
          title="Authenticator app"
          badge="Most secure"
          body="Scan a QR code once; your phone shows a new code every 30 seconds, even offline."
          onClick={() => setChoice('totp')}
        />
        <MethodCard
          icon="mail"
          title="Email code"
          body="We email a 6-digit code at each sign-in. Nothing to install."
          onClick={() => setChoice('email')}
        />
      </div>
    </div>
  );
}
