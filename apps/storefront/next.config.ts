import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Container builds set NEXT_OUTPUT=standalone (self-contained server, see Dockerfile).
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
  reactStrictMode: true,
  poweredByHeader: false,
  // Shipped as TypeScript source, not a build (see packages/template-preview).
  transpilePackages: ['@repo/template-preview', '@repo/invoice-view'],
  // Review photos are shrunk in the browser (about 0.5 MB each, 3 at most) before upload.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  // Photos in public/media keep their names, so cache for a week rather than forever.
  async headers() {
    return [
      {
        // The proxy adds the security headers to pages but skips static files (scripts, styles,
        // fonts, public files): stop browsers guessing their type there too (ZAP 10021).
        source: '/:path*',
        headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }],
      },
      {
        source: '/media/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' },
        ],
      },
    ];
  },
};

export default nextConfig;
