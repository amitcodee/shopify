'use client';

import Script from 'next/script';
import { useEffect, useSyncExternalStore } from 'react';
import { hasAnalyticsConsent, subscribeToConsent } from './analytics-consent';

const INSTALL_ANALYTICS = `
(function(w,d,s,l,i){
  w[l]=w[l]||[];
  function gtag(){w[l].push(arguments);}
  w.gtag=gtag;
  gtag('consent','default',{
    analytics_storage:'granted',
    ad_storage:'denied',
    ad_user_data:'denied',
    ad_personalization:'denied'
  });
  gtag('js',new Date());
  var f=d.getElementsByTagName(s)[0],j=d.createElement(s);
  j.async=true;
  j.src='https://www.googletagmanager.com/gtm.js?id='+i;
  if(f&&f.parentNode)f.parentNode.insertBefore(j,f);
  else d.head.appendChild(j);
})(window,document,'script','dataLayer','GTM-K4D2K2TN');
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  c[a]('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
  t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window,document,'clarity','script','zoefolndiv');
`;

const REVOKE_ANALYTICS = `
if(typeof window.clarity==='function'){
  window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
}
if(typeof window.gtag==='function'){
  window.gtag('consent','update',{
    analytics_storage:'denied',
    ad_storage:'denied',
    ad_user_data:'denied',
    ad_personalization:'denied'
  });
}
`;

export function MarketingAnalytics({ nonce }: { nonce?: string }) {
  const allowed = useSyncExternalStore(subscribeToConsent, hasAnalyticsConsent, () => false);

  useEffect(() => {
    if (
      allowed ||
      (!('clarity' in window) && !('gtag' in window))
    ) return;
    const script = document.createElement('script');
    script.nonce = nonce ?? '';
    script.textContent = REVOKE_ANALYTICS;
    document.head.appendChild(script);
    script.remove();
  }, [allowed, nonce]);

  if (!allowed) return null;

  return (
    <Script
      id="consented-marketing-analytics"
      strategy="afterInteractive"
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: INSTALL_ANALYTICS }}
    />
  );
}
