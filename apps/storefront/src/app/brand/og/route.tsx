import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BRAND } from '@repo/contracts';
import { ImageResponse } from 'next/og';

/** public/ sits next to the app in dev and under apps/storefront in the standalone Docker image. */
async function logoDataUrl(): Promise<string | null> {
  for (const base of [process.cwd(), join(process.cwd(), 'apps/storefront')]) {
    try {
      const png = await readFile(join(base, 'public/brand/logo-dark.png'));
      return `data:image/png;base64,${png.toString('base64')}`;
    } catch {
      // Try the next location.
    }
  }
  return null;
}

/** 1200×630 share image for the marketing site (Open Graph, X/Twitter, WhatsApp previews). */
export async function GET(): Promise<ImageResponse> {
  const logo = await logoDataUrl();
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background:
          'radial-gradient(circle at 85% 110%, rgba(10,188,38,0.45) 0%, rgba(10,188,38,0) 55%), linear-gradient(135deg, #031720 0%, #04241a 60%, #063a1c 100%)',
        color: '#fff',
        fontFamily: 'sans-serif',
      }}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>.
        <img
          src={logo}
          width={560}
          height={134}
          alt={BRAND.name}
          style={{ objectFit: 'contain' }}
        />
      ) : (
        <div style={{ fontSize: 56, fontWeight: 700 }}>{BRAND.name}</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ fontSize: 74, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          {BRAND.tagline}
        </div>
        <div style={{ fontSize: 32, color: '#b6f0c2' }}>
          Free templates · UPI, cards and COD · GST invoices · 7-day free trial
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
    },
  );
}
