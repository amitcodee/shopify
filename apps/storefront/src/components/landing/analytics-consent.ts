'use client';

export type ConsentChoice = 'essential' | 'analytics' | null;

const CONSENT_KEY = 'cp-cookie-consent';
const CONSENT_EVENT = 'cp-cookie-consent-change';
export const OPEN_COOKIE_SETTINGS_EVENT = 'cp-open-cookie-settings';

export function getConsentChoice(): ConsentChoice {
  try {
    if (typeof window === 'undefined') return null;
    const choice = window.localStorage.getItem(CONSENT_KEY);
    return choice === 'essential' || choice === 'analytics' ? choice : null;
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return getConsentChoice() === 'analytics';
}

export function subscribeToConsent(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onChange);
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CONSENT_EVENT, onChange);
  };
}

export function saveConsent(choice: Exclude<ConsentChoice, null>): boolean {
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
    window.dispatchEvent(new Event(CONSENT_EVENT));
    return true;
  } catch {
    return false;
  }
}
