/**
 * Security headers shared by the Next.js apps. Script execution is limited to Next's own
 * bundles via a per-request nonce + 'strict-dynamic'; inline style *attributes* are allowed
 * (React style props), but not inline scripts.
 */
export function contentSecurityPolicy(options: {
  nonce: string;
  dev: boolean;
  imageOrigins: string[];
  /** Script hosts needed by explicitly enabled integrations. */
  scriptOrigins?: string[];
  /** Default sources for resource types without a dedicated directive. */
  defaultOrigins?: string[];
  /** Other origins forms may submit to (e.g. the storefront's sign-up form to the admin). */
  formActionOrigins?: string[];
  /** Who may frame this page: nobody (default), same origin, or listed origins. */
  frameAncestors?: "'none'" | "'self'" | string[];
  /** Origins this page may frame (e.g. the theme editor's storefront preview). */
  frameOrigins?: string[];
  /** Origins scripts may call (e.g. a payment provider's checkout). */
  connectOrigins?: string[];
  /** Where audio/video may load from (defaults to the image origins: media is served together). */
  mediaOrigins?: string[];
}): string {
  const ancestors = Array.isArray(options.frameAncestors)
    ? options.frameAncestors.join(' ') || "'none'"
    : (options.frameAncestors ?? "'none'");
  const directives = [
    `default-src 'self' ${(options.defaultOrigins ?? []).join(' ')}`.trim(),
    `script-src 'self' 'nonce-${options.nonce}' 'strict-dynamic' ${(options.scriptOrigins ?? []).join(' ')}${options.dev ? " 'unsafe-eval'" : ''}`
      .replace(/\s+/g, ' ')
      .trim(),
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: ${options.imageOrigins.join(' ')}`.trim(),
    `media-src 'self' blob: ${(options.mediaOrigins ?? options.imageOrigins).join(' ')}`.trim(),
    `font-src 'self' data:`,
    `connect-src 'self' ${(options.connectOrigins ?? []).join(' ')}${options.dev ? ' ws: wss:' : ''}`
      .replace(/\s+/g, ' ')
      .trim(),
    `frame-src 'self' ${(options.frameOrigins ?? []).join(' ')}`.trim(),
    `frame-ancestors ${ancestors}`,
    `form-action 'self' ${(options.formActionOrigins ?? []).join(' ')}`.trim(),
    `base-uri 'self'`,
    `object-src 'none'`,
  ];
  if (!options.dev) directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}

export const STATIC_SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export const HSTS_HEADER = 'max-age=63072000; includeSubDomains';
