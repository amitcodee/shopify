'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

const KEY = 'store-cookie-consent';
const CHANGE_EVENT = 'store-cookie-consent-change';
export const OPEN_COOKIE_SETTINGS_EVENT = 'store-open-cookie-settings';
/** A year, like most consent tools; the shopper can change it from the footer at any time. */
const MAX_AGE = 365 * 24 * 60 * 60;

/** "accepted" / "rejected" analytics; "seen" means the essential-only notice was dismissed. */
type Choice = 'accepted' | 'rejected' | 'seen' | null;

function readChoice(): Choice {
  try {
    const value = localStorage.getItem(KEY);
    if (value === 'accepted' || value === 'rejected' || value === 'seen') return value;
    if (value === '1') return 'seen'; // The earlier notice stored "1".
  } catch {
    // Storage blocked: fall back to the cookie below.
  }
  const cookie = document.cookie.match(/(?:^|;\s*)store_cookie_consent=(accepted|rejected)/);
  return cookie ? (cookie[1] as Choice) : null;
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function saveChoice(choice: Exclude<Choice, null>) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // The cookie below still keeps it.
  }
  if (choice !== 'seen') {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `store_cookie_consent=${choice}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Runs a snippet as a script element carrying the page's CSP nonce. */
function runScript(code: string, nonce?: string) {
  const script = document.createElement('script');
  if (nonce) script.nonce = nonce;
  script.textContent = code;
  document.head.appendChild(script);
  script.remove();
}

function loadGoogleAnalytics(id: string, nonce?: string) {
  if (window.gtag) {
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  runScript(
    `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;` +
      `gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});` +
      `gtag('js',new Date());gtag('config',${JSON.stringify(id)});`,
    nonce,
  );
  const script = document.createElement('script');
  if (nonce) script.nonce = nonce;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

function loadClarity(id: string, nonce?: string) {
  if (window.clarity) {
    window.clarity('consent');
    return;
  }
  runScript(
    `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};` +
      `t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;` +
      (nonce ? `t.nonce=${JSON.stringify(nonce)};` : '') +
      `y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(id)});` +
      `window.clarity("consent");`,
    nonce,
  );
}

/** Turns analytics off for the rest of the visit and clears their cookies. */
function stopAnalytics() {
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  window.clarity?.('consent', false);
  for (const name of document.cookie.split(';').map((c) => c.split('=')[0]!.trim())) {
    if (/^(_ga|_gid|_gat|_clck|_clsk)/.test(name)) {
      const domain = location.hostname.split('.').slice(-2).join('.');
      document.cookie = `${name}=; Max-Age=0; Path=/`;
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${domain}`;
    }
  }
}

/**
 * The store's cookie banner. With analytics added (Online store → Preferences), shoppers accept
 * or reject analytics cookies, the tags load only after "Accept", and the choice is saved for a
 * year (local storage plus a first-party cookie). Without analytics it is an optional notice.
 */
export function StoreCookieNotice({
  message,
  showNotice,
  googleAnalyticsId,
  clarityId,
  policyHref,
  nonce,
}: {
  message: string;
  showNotice: boolean;
  googleAnalyticsId: string;
  clarityId: string;
  policyHref: string | null;
  nonce?: string;
}) {
  const choice = useSyncExternalStore(subscribe, readChoice, () => 'seen' as Choice);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const tracked = Boolean(googleAnalyticsId || clarityId);

  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
  }, []);

  useEffect(() => {
    if (!tracked) return;
    if (choice === 'accepted') {
      if (googleAnalyticsId) loadGoogleAnalytics(googleAnalyticsId, nonce);
      if (clarityId) loadClarity(clarityId, nonce);
    } else if (choice === 'rejected') {
      stopAnalytics();
    }
  }, [tracked, choice, googleAnalyticsId, clarityId, nonce]);

  const decided = tracked ? choice === 'accepted' || choice === 'rejected' : choice !== null;
  if (!tracked && !showNotice) return null;
  if (decided && !settingsOpen) return null;

  const choose = (next: Exclude<Choice, null>) => {
    saveChoice(next);
    setSettingsOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-lg rounded-lg bg-page p-4 text-sm text-zinc-700 shadow-xl ring-1 ring-zinc-900/10 sm:right-auto sm:left-4"
    >
      <p className="leading-6">
        {message}
        {tracked
          ? ' With your permission we also use analytics cookies to see how the store is used and improve it.'
          : ''}{' '}
        {policyHref ? (
          <a href={policyHref} className="font-medium text-zinc-900 underline">
            {tracked ? 'Cookie policy' : 'Privacy policy'}
          </a>
        ) : null}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {tracked ? (
          <>
            <button
              type="button"
              onClick={() => choose('rejected')}
              className="btn px-4 py-2 text-sm"
            >
              Reject
            </button>
            <button
              type="button"
              onClick={() => choose('accepted')}
              className="btn px-4 py-2 text-sm"
            >
              Accept
            </button>
          </>
        ) : (
          <button type="button" onClick={() => choose('seen')} className="btn px-4 py-2 text-sm">
            OK
          </button>
        )}
      </div>
    </div>
  );
}

/** Footer link that reopens the banner so shoppers can change their choice. */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT))}
      className={className}
    >
      Cookie settings
    </button>
  );
}
