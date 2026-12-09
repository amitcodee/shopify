import { describe, expect, it } from 'vitest';
import { parseStoreApps, storeAppsSchema } from './apps.js';

const parse = (seo: object, tracking: object = {}) => storeAppsSchema.safeParse({ seo, tracking });

describe('store SEO and tracking settings', () => {
  it('keeps only the code when a whole tag or snippet is pasted', () => {
    const result = parse(
      {
        googleVerification:
          '<meta name="google-site-verification" content="AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abc" />',
        bingVerification:
          '<meta name="msvalidate.01" content="0123456789ABCDEF0123456789ABCDEF" />',
      },
      {
        googleAnalyticsId:
          '<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ9"></script>',
        clarityId:
          '(function(c,l,a,r,i,t,y){ ... })(window, document, "clarity", "script", "abcd1234ef");',
      },
    );
    expect(result.success).toBe(true);
    expect(result.data?.seo.googleVerification).toBe('AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abc');
    expect(result.data?.seo.bingVerification).toBe('0123456789ABCDEF0123456789ABCDEF');
    expect(result.data?.tracking).toEqual({
      googleAnalyticsId: 'G-ABC123XYZ9',
      clarityId: 'abcd1234ef',
    });
  });

  it('accepts bare codes, upper-cases GA IDs and allows empty values', () => {
    const result = parse({}, { googleAnalyticsId: 'g-abc123xyz9', clarityId: '' });
    expect(result.data?.tracking.googleAnalyticsId).toBe('G-ABC123XYZ9');
    expect(result.data?.seo.homeTitle).toBe('');
  });

  it('refuses codes that are not what the field asks for', () => {
    expect(parse({}, { googleAnalyticsId: 'UA-1234-1' }).success).toBe(false);
    expect(parse({ bingVerification: 'not-a-code' }).success).toBe(false);
    expect(parse({ shareImageUrl: 'javascript:alert(1)' }).success).toBe(false);
  });

  it('gives old stored apps the new settings with defaults', () => {
    const apps = parseStoreApps({ whatsapp: { enabled: true, phone: '919876543210' } });
    expect(apps.whatsapp.enabled).toBe(true);
    expect(apps.tracking).toEqual({ googleAnalyticsId: '', clarityId: '' });
  });
});
