'use client';

import type { WhatsappLinkState } from '@repo/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui';
import {
  connectWhatsappAction,
  refreshWhatsappAction,
  whatsappPairingAction,
  whatsappQrAction,
} from './actions';

const POLL_MS = 3000;
/** The QR is offered for a few minutes; after that the merchant starts again. */
const GIVE_UP_AFTER_MS = 4 * 60_000;

/**
 * Links the store's WhatsApp number: scan the QR from another screen, or type a pairing code on
 * the phone (for merchants who run the store from that same phone).
 */
export function ConnectPanel({
  storeId,
  initialState,
  problem,
}: {
  storeId: string;
  initialState: WhatsappLinkState;
  problem: string | null;
}) {
  const waitingAtLoad = initialState === 'scan' || initialState === 'connecting';
  const [state, setState] = useState<WhatsappLinkState>(initialState);
  const [waiting, setWaiting] = useState(waitingAtLoad);
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState<string | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const startedAt = useRef(0);

  const start = useCallback(async () => {
    setBusy(true);
    setError(null);
    setCode(null);
    const result = await connectWhatsappAction(storeId);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.data.state === 'ready') {
      await refreshWhatsappAction(storeId);
      return;
    }
    setState(result.data.state);
    startedAt.current = Date.now();
    setWaiting(true);
  }, [storeId]);

  useEffect(() => {
    if (!waiting) return;
    if (startedAt.current === 0) startedAt.current = Date.now();
    let stopped = false;
    const tick = async () => {
      const result = await whatsappQrAction(storeId);
      if (stopped) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      setState(result.data.state);
      setQr(result.data.qr);
      if (result.data.state === 'ready') {
        setWaiting(false);
        await refreshWhatsappAction(storeId);
      } else if (result.data.state === 'failed' || result.data.state === 'disconnected') {
        setWaiting(false);
        setError('WhatsApp could not start the link. Try again.');
      } else if (Date.now() - startedAt.current > GIVE_UP_AFTER_MS) {
        setWaiting(false);
        setError('The code expired before it was scanned. Start again when your phone is ready.');
      }
    };
    void tick();
    const timer = setInterval(() => void tick(), POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [waiting, storeId]);

  async function askCode() {
    setCodeBusy(true);
    setError(null);
    const result = await whatsappPairingAction(storeId, phone);
    setCodeBusy(false);
    if (result.ok) setCode(result.data.code);
    else setError(result.error);
  }

  if (!waiting) {
    return (
      <div className="space-y-3">
        {problem && !error ? <p className="text-sm text-amber-700">{problem}</p> : null}
        <button
          type="button"
          className={buttonClass('primary')}
          disabled={busy}
          onClick={() => void start()}
        >
          {busy ? 'Starting…' : state === 'not_connected' ? 'Connect WhatsApp' : 'Connect again'}
        </button>
        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Scan the QR code</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
          <li>Open WhatsApp on the phone with your business number.</li>
          <li>
            Tap <span className="font-medium">Settings → Linked devices → Link a device</span>.
          </li>
          <li>Point the phone at this code.</li>
        </ol>
        <div
          className="mt-4 flex h-64 w-64 items-center justify-center rounded-xl border border-slate-200 bg-white p-3"
          aria-live="polite"
        >
          {qr ? (
            // A data URL from our own API; next/image has nothing to optimise here.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="WhatsApp QR code to scan" className="h-full w-full" />
          ) : (
            <p className="text-center text-sm text-slate-500">
              {state === 'connecting' ? 'Starting WhatsApp…' : 'Getting the code…'}
            </p>
          )}
        </div>
        <p className="mt-2 text-xs text-slate-500">The code refreshes on its own.</p>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-900">On the same phone? Use a code</h3>
        <p className="mt-2 text-sm text-slate-600">
          Enter your WhatsApp number. In WhatsApp, choose{' '}
          <span className="font-medium">Link a device → Link with phone number instead</span> and
          type the code shown here.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-sm text-slate-800">
            WhatsApp number
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              className="mt-1 block h-10 w-48 rounded-lg border border-slate-300 px-3 text-sm"
            />
          </label>
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={codeBusy || phone.trim().length < 8 || state !== 'scan'}
            onClick={() => void askCode()}
          >
            {codeBusy ? 'Getting code…' : 'Get code'}
          </button>
        </div>
        {code ? (
          <p className="mt-4 text-sm text-slate-600" aria-live="polite">
            Your code:{' '}
            <span className="font-mono text-2xl font-semibold tracking-widest text-slate-900">
              {code.slice(0, 4)}-{code.slice(4)}
            </span>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
