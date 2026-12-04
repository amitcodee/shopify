/**
 * The MakeeShop logo artwork (image.png cut out to public/brand/logo.png). `onDark` uses
 * logo-dark.png, the same artwork with the ink wordmark turned white, for dark panels.
 */
export function Logo({
  onDark = false,
  className = 'h-9',
}: {
  onDark?: boolean;
  className?: string;
}) {
  if (onDark) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- static brand asset.
      <img
        src="/brand/logo-dark.png"
        alt="MakeeShop"
        width={1200}
        height={286}
        className={`w-auto shrink-0 ${className}`}
      />
    );
  }
  // Light artwork by default; the dark theme (data-mode="dark" on <html>) swaps in logo-dark.png.
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset. */}
      <img
        src="/brand/logo.png"
        alt="MakeeShop"
        width={1200}
        height={286}
        className={`w-auto shrink-0 [[data-mode=dark]_&]:hidden ${className}`}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset. */}
      <img
        src="/brand/logo-dark.png"
        alt=""
        aria-hidden
        width={1200}
        height={286}
        className={`hidden w-auto shrink-0 [[data-mode=dark]_&]:block ${className}`}
      />
    </>
  );
}

/** The bag mark alone, for tight spaces. */
export function LogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static brand asset.
    <img
      src="/brand/mark.png"
      alt=""
      aria-hidden
      width={32}
      height={32}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
