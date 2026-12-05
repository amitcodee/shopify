'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { getConsentChoice, subscribeToConsent } from './analytics-consent';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

const INSTALL_CLARITY = `
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  c[a]('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
  t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window,document,'clarity','script','zoefolndiv');
`;

export function MarketingAnalytics({ nonce }: { nonce?: string }) {
  const choice = useSyncExternalStore(subscribeToConsent, getConsentChoice, () => null);

  useEffect(() => {
    if (choice === null) return;

    const analyticsAllowed = choice === 'analytics';
    window.gtag?.('consent', 'update', {
      analytics_storage: analyticsAllowed ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    if (!analyticsAllowed) {
      window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
      return;
    }

    if (typeof window.clarity === 'function') {
      window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      return;
    }

    const script = document.createElement('script');
    script.nonce = nonce ?? '';
    script.textContent = INSTALL_CLARITY;
    document.head.appendChild(script);
    script.remove();
  }, [choice, nonce]);

  return null;
}
