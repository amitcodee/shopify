import { BRAND } from '@repo/contracts';
import { ImageResponse } from 'next/og';

/** 1200×630 share image for the marketing site (Open Graph, X/Twitter, WhatsApp previews). */
export function GET(): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: 'linear-gradient(135deg, #0a2236 0%, #10233f 55%, #305eff 140%)',
        color: '#fff',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 16,
            background: '#305eff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
            fontWeight: 700,
          }}
        >
          M
        </div>
        <div style={{ fontSize: 44, fontWeight: 700 }}>{BRAND.name}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
          {BRAND.tagline}
        </div>
        <div style={{ fontSize: 32, color: '#c9d6ff' }}>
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
