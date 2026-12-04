import type { MetadataRoute } from 'next';

/** The admin is private; only the marketing site is meant for search engines. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: '/' } };
}
