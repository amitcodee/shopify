/** Square product photo for an order line, or a neutral box when there is none. */
export function LineThumb({
  src,
  quantity,
  size = 'size-16',
}: {
  src?: string | null;
  quantity?: number;
  size?: string;
}) {
  return (
    <span
      className={`relative block ${size} shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
          className="absolute inset-0 m-auto size-6 text-zinc-400"
        >
          <path d="M4 16l4.5-4.5 3 3L15 11l5 5M4 5h16v14H4zM9 9.5a1 1 0 1 0 0-.01" />
        </svg>
      )}
      {quantity && quantity > 1 ? (
        <span className="absolute top-0.5 right-0.5 rounded-full bg-zinc-900/85 px-1.5 text-[0.6875rem] leading-5 font-semibold text-white tabular-nums">
          {quantity}
        </span>
      ) : null}
    </span>
  );
}
