import { BRAND } from '@repo/contracts';

/**
 * The Make E Shop logo artwork (image.png, cut out to public/brand/logo.png). Dark areas (the dark
 * theme or a `.mk-dark` block such as the nav over the hero) get logo-dark.png, the same artwork
 * with the ink wordmark turned white.
 */
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const h = size === 'lg' ? 'h-12' : 'h-7 sm:h-9';
  return (
    <span className="flex items-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset. */}
      <img
        src="/brand/logo.png"
        alt={BRAND.name}
        width={1200}
        height={286}
        className={`${h} w-auto [.mk-dark_&]:hidden [[data-mode=dark]_&]:hidden`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset. */}
      <img
        src="/brand/logo-dark.png"
        alt={BRAND.name}
        width={1200}
        height={286}
        className={`${h} hidden w-auto [.mk-dark_&]:block [[data-mode=dark]_&]:block`}
      />
    </span>
  );
}
