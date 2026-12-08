import type { Metadata } from 'next';

// Not-found pages are never indexed. The title comes from the page itself (the platform 404
// sets its own), so it is not repeated here.
export const metadata: Metadata = {
  description: 'The page you are looking for does not exist or has been moved.',
  robots: { index: false, follow: true },
};

// One component covers all three cases: a page missing inside a store, a page missing on the
// platform site, and a store address that does not exist ("We couldn't find this store").
export { SiteNotFound as default } from '@/components/site-not-found';
