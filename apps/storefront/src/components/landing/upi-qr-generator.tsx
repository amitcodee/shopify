'use client';

import QRCode from 'qrcode';
import { useEffect, useId, useState } from 'react';

/**
 * Free UPI QR code generator (`/tools/upi-qr-code-generator`). Builds a standard `upi://pay` link
 * and draws it as a QR code in the browser; nothing is sent anywhere.
 */

const VPA = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

const inputClass =
  'h-11 w-full rounded-lg border border-mk-line bg-mk-surface px-3 text-base text-mk-fg placeholder:text-mk-dim focus:border-mk-accent focus:outline-none focus:ring-2 focus:ring-mk-accent/30';

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string | null;
  inputMode?: 'decimal' | 'text' | 'email';
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-mk-fg">
        {label}
      </label>
      <input
        id={id}
        value={value}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} mt-1.5 ${error ? 'border-red-500' : ''}`}
      />
      {error ? (
        <p className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-mk-dim">{hint}</p>
      ) : null}
    </div>
  );
}

/** The `upi://pay` link for these details, or null when the UPI ID is missing or invalid. */
export function upiLink(input: { vpa: string; name: string; amount: string; note: string }) {
  const vpa = input.vpa.trim();
  if (!VPA.test(vpa)) return null;
  const params = new URLSearchParams({ pa: vpa });
  if (input.name.trim()) params.set('pn', input.name.trim().slice(0, 50));
  const amount = Number(input.amount.replace(/[,₹\s]/g, ''));
  if (input.amount.trim() && Number.isFinite(amount) && amount > 0) {
    params.set('am', amount.toFixed(2));
  }
  params.set('cu', 'INR');
  if (input.note.trim()) params.set('tn', input.note.trim().slice(0, 50));
  // UPI apps expect %20 for spaces, not "+".
  return `upi://pay?${params.toString().replace(/\+/g, '%20')}`;
}

export function UpiQrGenerator() {
  const [vpa, setVpa] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [qr, setQr] = useState<{ link: string; svg: string; png: string } | null>(null);

  const link = upiLink({ vpa, name, amount, note });
  const amountValue = Number(amount.replace(/[,₹\s]/g, ''));
  const amountError =
    amount.trim() && !(Number.isFinite(amountValue) && amountValue > 0)
      ? 'Enter an amount in rupees, or leave it blank.'
      : null;
  const vpaError =
    vpa.trim() && !link ? 'A UPI ID looks like name@bank, e.g. asha@okhdfcbank.' : null;

  useEffect(() => {
    if (!link) return;
    let cancelled = false;
    const options = { errorCorrectionLevel: 'M' as const, margin: 2 };
    void Promise.all([
      QRCode.toString(link, { ...options, type: 'svg' }),
      QRCode.toDataURL(link, { ...options, width: 1024 }),
    ]).then(([svg, png]) => {
      if (!cancelled) setQr({ link, svg, png });
    });
    return () => {
      cancelled = true;
    };
  }, [link]);

  const current = link && qr?.link === link ? qr : null;
  const download = (href: string, file: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = file;
    a.click();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid content-start gap-4 sm:grid-cols-2">
        <Field
          label="UPI ID"
          value={vpa}
          onChange={setVpa}
          placeholder="yourname@okhdfcbank"
          error={vpaError}
          inputMode="email"
        />
        <Field
          label="Name shown to the payer"
          value={name}
          onChange={setName}
          placeholder="Asha Handlooms"
        />
        <Field
          label="Amount (₹, optional)"
          value={amount}
          onChange={setAmount}
          placeholder="Leave blank to let the payer enter it"
          error={amountError}
          inputMode="decimal"
        />
        <Field label="Note (optional)" value={note} onChange={setNote} placeholder="Order 1042" />
        <p className="text-xs leading-5 text-mk-dim sm:col-span-2">
          Find your UPI ID in your UPI app under your profile. Scan the code with your own phone and
          check the name before you share it. Nothing you type leaves your browser.
        </p>
      </div>
      <div className="flex flex-col items-center rounded-xl bg-mk-subtle p-6 ring-1 ring-mk-line">
        {current ? (
          <>
            <div
              role="img"
              aria-label={`UPI QR code for ${vpa.trim()}`}
              className="w-full max-w-[16rem] rounded-lg bg-white p-2 [&_svg]:h-auto [&_svg]:w-full"
              dangerouslySetInnerHTML={{ __html: current.svg }}
            />
            <p className="mt-3 text-center text-sm font-semibold text-mk-fg">
              {name.trim() || vpa.trim()}
            </p>
            {amount.trim() && !amountError ? (
              <p className="text-center text-sm text-mk-muted">₹{amountValue.toFixed(2)}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => download(current.png, 'upi-qr.png')}
                className="h-10 rounded-lg bg-mk-action px-4 text-sm font-semibold text-mk-on-action hover:bg-mk-action-hover"
              >
                Download PNG
              </button>
              <button
                type="button"
                onClick={() =>
                  download(
                    URL.createObjectURL(new Blob([current.svg], { type: 'image/svg+xml' })),
                    'upi-qr.svg',
                  )
                }
                className="h-10 rounded-lg px-4 text-sm font-semibold text-mk-fg ring-1 ring-mk-line hover:bg-mk-surface"
              >
                SVG for print
              </button>
            </div>
          </>
        ) : (
          <p className="my-16 text-center text-sm text-mk-muted">
            Enter your UPI ID to see the QR code.
          </p>
        )}
      </div>
    </div>
  );
}
