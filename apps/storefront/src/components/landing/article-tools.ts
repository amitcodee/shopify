import { findTemplateIndustry } from './template-industries';
import { findTool, type ToolSlug } from './tools-data';

/**
 * Which free tools and template hub an article links to, chosen from the words in its slug and
 * category. Rule-based so every article gets relevant links without editing each one. Words
 * match whole (`art` does not match "start"); a trailing `*` matches a prefix (`ship*` matches
 * "shipping"). At most three tools are shown.
 */

type Words = string[];

const TOOL_RULES: [Words, ToolSlug[]][] = [
  [
    ['invoice*', 'gst', 'hsn', 'tax', 'taxes', 'accounting', 'tcs'],
    ['gst-invoice-generator', 'gst-calculator'],
  ],
  [['return*', 'refund*'], ['return-policy-generator']],
  [
    ['privacy', 'terms', 'legal', 'consumer', 'compliance'],
    ['privacy-policy-generator', 'return-policy-generator'],
  ],
  [['rto', 'cod', 'cash'], ['rto-cost-calculator']],
  [
    ['ship*', 'deliver*', 'courier*', 'packag*', 'fulfil*', 'fulfill*', 'rto', 'cod', 'warehouse'],
    ['volumetric-weight-calculator', 'shipping-label-generator', 'shipping-policy-generator'],
  ],
  [
    ['margin*', 'pricing', 'profit*', 'costs', 'cost', 'finance'],
    ['profit-margin-calculator', 'discount-calculator'],
  ],
  [['discount*', 'sale', 'sales', 'festive', 'festival*', 'coupon*'], ['discount-calculator']],
  [['upi', 'payment*', 'reconciliation', 'gateway*', 'whatsapp'], ['upi-qr-code-generator']],
  [
    ['marketplace', 'meesho', 'amazon', 'flipkart', 'etsy', 'ondc', 'multi'],
    ['marketplace-fee-calculator', 'profit-margin-calculator'],
  ],
  [
    ['start', 'create', 'launch'],
    ['return-policy-generator', 'shipping-policy-generator', 'gst-calculator'],
  ],
];

/** Industry article words → template hub id (first match wins, so sarees beat clothes). */
const INDUSTRY_RULES: [Words, string][] = [
  [['saree*', 'ethnic', 'kurti*', 'lehenga*'], 'ethnic'],
  [['clothes', 'clothing', 'fashion', 'apparel'], 'fashion'],
  [['beauty', 'cosmetic*', 'skincare'], 'beauty'],
  [['electronics', 'gadget*'], 'electronics'],
  [['decor', 'furniture', 'furnishing*'], 'home'],
  [['books', 'stationery'], 'books'],
  [['fitness', 'supplement*', 'sports'], 'sports'],
  [['handicraft*', 'handmade', 'art'], 'art'],
  [['pet', 'pets'], 'pets'],
  [['organic', 'ayurved*', 'wellness', 'herbal'], 'wellness'],
  [['gift', 'gifts'], 'gifts'],
  [['jewelry', 'jewellery'], 'jewelry'],
  [['shoes', 'footwear'], 'footwear'],
  [['toys', 'kids', 'baby'], 'kids'],
  [['food', 'bakery', 'tea', 'coffee', 'groceries', 'grocery', 'kirana', 'homemade'], 'food'],
];

function matches(words: Set<string>, rule: Words): boolean {
  return rule.some((r) =>
    r.endsWith('*') ? [...words].some((w) => w.startsWith(r.slice(0, -1))) : words.has(r),
  );
}

const wordsOf = (text: string) =>
  new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  );

export interface ArticleToolLinks {
  tools: { label: string; href: string; description: string }[];
  templates: { label: string; href: string } | null;
}

function toolsFor(words: Set<string>): ToolSlug[] {
  const slugs: ToolSlug[] = [];
  for (const [rule, tools] of TOOL_RULES) {
    if (matches(words, rule)) for (const t of tools) if (!slugs.includes(t)) slugs.push(t);
  }
  return slugs;
}

export function articleToolLinks(article: { slug: string; category: string }): ArticleToolLinks {
  // The slug says what the article is about; the category is only a fallback (a "Legal & tax"
  // article about GST should not get the privacy policy generator).
  const fromSlug = toolsFor(wordsOf(article.slug));
  const slugs = fromSlug.length ? fromSlug : toolsFor(wordsOf(article.category));
  const tools = slugs
    .slice(0, 3)
    .map(findTool)
    .filter((t) => !!t)
    .map((t) => ({ label: t.name, href: `/tools/${t.slug}`, description: t.description }));
  const slugWords = wordsOf(article.slug);
  const industry = INDUSTRY_RULES.find(([rule]) => matches(slugWords, rule))?.[1];
  const hub = industry ? findTemplateIndustry(industry) : undefined;
  return {
    tools,
    templates: hub ? { label: hub.heading, href: `/templates/${hub.id}` } : null,
  };
}
