import { paragraphs, type ResolvedLeaf } from '@repo/contracts';
import type { ReactNode } from 'react';
import Link from 'next/link';

/** Renders merchant plain text as paragraphs (line breaks kept). Never interpreted as HTML. */
export function PlainText({ body }: { body: string }) {
  return (
    <div className="max-w-3xl space-y-4 leading-relaxed text-zinc-700">
      {paragraphs(body).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

/**
 * A resolved menu link; external links open without passing the opener or referrer. A heading
 * without a link renders as plain text. `children` go after the title (e.g. an arrow).
 */
export function MenuLink({
  link,
  className,
  children,
}: {
  link: ResolvedLeaf;
  className?: string;
  children?: ReactNode;
}) {
  if (link.href === null) {
    return (
      <span className={className}>
        {link.title}
        {children}
      </span>
    );
  }
  return link.external ? (
    <a href={link.href} className={className} rel="noopener noreferrer">
      {link.title}
      {children}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {link.title}
      {children}
    </Link>
  );
}
