import { BRAND } from '@repo/contracts';
import Link from 'next/link';
import { requestHost } from '@/lib/api';
import { isRootHost } from '@/lib/shop';

export const metadata = {
  title: 'Page not found',
  description: 'The page you are looking for does not exist or has been moved.',
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  const platform = isRootHost(await requestHost());
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center sm:py-32">
      <p className="text-6xl font-bold tracking-tight text-zinc-300">404</p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-zinc-600">
        Sorry, the page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-8 flex gap-4">
        {platform ? (
          <>
            <Link href="/" className="btn px-6 py-2.5 text-sm">
              Go to {BRAND.name}
            </Link>
            <Link href="/blog" className="btn btn-outline px-6 py-2.5 text-sm">
              Read the blog
            </Link>
          </>
        ) : (
          <>
            <Link href="/" className="btn px-6 py-2.5 text-sm">
              Go to homepage
            </Link>
            <Link href="/collections/all" className="btn btn-outline px-6 py-2.5 text-sm">
              Browse products
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
