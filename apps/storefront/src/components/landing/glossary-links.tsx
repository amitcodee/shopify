import Link from 'next/link';
import type { ReactNode } from 'react';
import { GLOSSARY } from './glossary-data';

/**
 * Links the first mention of a glossary term in an article to its /glossary page, so readers
 * get the definition and search engines see which page explains each term. One link per term,
 * at most MAX_LINKS per article; acronyms (UPI, COD, SKU…) match only in capitals.
 */
const MAX_LINKS = 6;

/** Names too generic to link from running text (they also mean other things). */
const SKIP = new Set(['collection', 'product category', 'payout', 'delivery check', 'geo', 'tls']);

function phrasesFor(term: string, aka: string[] = []): string[] {
  const out: string[] = [];
  const m = term.match(/^(.*?)\s*\((.*)\)$/);
  if (m) {
    out.push(m[1]!);
    // "(COD)" or "(Return to Origin)": the bracket is either the acronym or the long form.
    out.push(m[2]!);
  } else {
    out.push(term);
  }
  out.push(...aka);
  return out.map((p) => p.trim()).filter((p) => p.length > 1 && !SKIP.has(p.toLowerCase()));
}

const isAcronym = (p: string) => /^[A-Z0-9-]+$/.test(p);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PHRASES: { phrase: string; slug: string }[] = GLOSSARY.flatMap((t) =>
  phrasesFor(t.term, t.aka).map((phrase) => ({ phrase, slug: t.slug })),
).sort((a, b) => b.phrase.length - a.phrase.length);

const BY_LOWER = new Map(PHRASES.map((p) => [p.phrase.toLowerCase(), p]));
const PATTERN = new RegExp(
  `(?<![\\w-])(${PHRASES.map((p) => escape(p.phrase)).join('|')})(?![\\w-])`,
  'gi',
);

export type GlossaryLinker = (text: string) => ReactNode;

/** A linker for one article: it remembers which terms it already linked. */
export function createGlossaryLinker(): GlossaryLinker {
  const used = new Set<string>();
  return (text) => {
    if (used.size >= MAX_LINKS) return text;
    const parts: ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(PATTERN)) {
      const found = match[0];
      const entry = BY_LOWER.get(found.toLowerCase());
      if (!entry || used.has(entry.slug) || used.size >= MAX_LINKS) continue;
      if (isAcronym(entry.phrase) && found !== entry.phrase) continue;
      used.add(entry.slug);
      parts.push(text.slice(last, match.index));
      parts.push(
        <Link
          key={`${entry.slug}-${match.index}`}
          href={`/glossary/${entry.slug}`}
          className="text-mk-fg underline decoration-mk-line underline-offset-4 hover:decoration-current"
        >
          {found}
        </Link>,
      );
      last = match.index + found.length;
    }
    if (parts.length === 0) return text;
    parts.push(text.slice(last));
    return parts;
  };
}
