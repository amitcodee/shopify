# Make E Shop search and answer visibility

The public brand is **Make E Shop**. `MakeeShop`, `MakeEShop` and `makeeshop.in` are alternate names for the same business, not separate organizations. The shared definition is `packages/contracts/src/brand.ts`.

## Search intent and destinations

| Visitor intent                       | Primary page                 | Supporting content                                              |
| ------------------------------------ | ---------------------------- | --------------------------------------------------------------- |
| Ecommerce website builder in India   | `/`                          | Product definition, Indian payment options, setup paths, FAQ    |
| Shopify alternative in India         | `/shopify-alternative-india` | Sourced comparison, full cost, suitability and migration limits |
| Store subscription cost              | `/pricing`                   | Live INR plans, trial and renewal terms, gateway/platform fees  |
| GST invoicing for an online store    | `/features/gst-invoicing`    | Invoices, credit notes, preparation and review workflow         |
| UPI and COD for a store              | `/features/payments`         | Supported gateways and payment setup                            |
| Move an existing catalog             | `/switch`                    | Product CSV scope, manual work and launch checklist             |
| Choose a store design                | `/templates`                 | Filterable catalog and individual template pages                |
| Product setup help                   | `/guides`                    | Individual task guides                                          |
| Ecommerce education and store growth | `/blog`                      | Launch, costs, payments, migration, SEO, AI answers and SXO     |

Do not create near-identical city or keyword pages without genuinely distinct product information. The removed `/features/domains` page stays removed.

## Implementation

### Editorial expansion: 6 December 2026

Five original articles extend the existing launch, payment and SEO library. The [Shopify India guides hub](https://www.shopify.com/in/blog/topics/guides) informed the educational format; its article copy was not reused. Topics were chosen from gaps in this site's library and the product's supported workflows, not measured keyword volume or a ranking forecast.

| Search intent / example queries                                    | New article                                     | Next useful destination                              |
| ------------------------------------------------------------------ | ----------------------------------------------- | ---------------------------------------------------- |
| What is Make E Shop, how MakeeShop works                           | `/blog/what-is-make-e-shop`                     | `/guides/create-your-store`, `/features`, `/pricing` |
| How to sell clothes online in India, clothing store size variants  | `/blog/sell-clothes-online-india`               | `/guides/add-products`, `/templates`                 |
| Domain vs hosting for an online store, connect a store domain      | `/blog/domain-vs-hosting-online-store`          | `/guides/connect-a-domain`                           |
| Product photography with a phone, product photos at home           | `/blog/product-photography-phone`               | `/guides/add-products`                               |
| Inventory management for a small online store, SKU stock checklist | `/blog/inventory-management-small-online-store` | `/features/inventory`                                |

The homepage remains the primary destination for the brand and broad ecommerce-builder intent; `/pricing` owns plan searches. The new brand article explains the product through a practical example. Brand variants refer to the same entity; do not create duplicate pages for each spelling. Add queries naturally where they answer the reader's question, not as repetitive lists or hidden text.

Content lives in `blog-selling-guides.ts` and joins the shared article registry, so the blog index, sitemap, RSS, Markdown copies and `/llms.txt` discover the same articles. Existing launch and product-page guides link into the new cluster. Article social previews use the actual hero images. Visible organizational bylines and BlogPosting authors agree, and the sitemap uses editorial article dates. Keep release dates aligned with actual publication if deployment is delayed; change modification dates only for meaningful content edits, not each build.

After deployment, inspect all five canonical URLs and the sitemap in the owner's Search Console account. Save a baseline, then review query/page impressions, clicks and relevant conversions after 28 days and again after 8–12 weeks. These are review intervals, not promised ranking timelines. Separate brand variants from nonbranded queries and investigate pages that receive impressions without useful visits. Improve actual coverage and buying guidance before producing more overlapping articles. Search Console submission and live deployment are separate from this source change.

Editorial references: [Google's people-first content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) and [Article structured data guidance](https://developers.google.com/search/docs/appearance/structured-data/article). Structured data helps describe the content; it does not guarantee rankings or enhanced search appearances. The articles' examples are illustrative, not claims of customer results, native channel synchronization or unsupported integrations.

### Shared search behavior

- `search-content.ts` owns marketing page titles, descriptions, labels and the India FAQ answers.
- `marketingMetadata()` emits each page's canonical, title, description, Open Graph, Twitter and locale data. Query strings do not become alternate canonical pages.
- The root homepage route returns successfully when the root layout renders the marketing homepage. Unknown feature routes retain not-found handling and noindex metadata.
- Organization and WebSite data use stable IDs and the actual brand. Legal identity and address come only from configured public business details. No invented reviews, ratings, office locations or awards.
- WebPage and breadcrumb entities only describe known marketing routes. Breadcrumb labels use the actual page names.
- SoftwareApplication offers are emitted on pricing, from the same public plan data used by the visible page. Prices are not hardcoded into generic descriptions or social artwork.
- FAQ JSON-LD and visible answers use the same records. This is useful semantic markup, not a promise of FAQ rich results.
- The marketing sitemap comes from the route registry and published catalogs. It omits fabricated request-time modification dates. Add `lastModified` only when a reliable page content timestamp exists.
- `/llms.txt` is a supplemental navigation summary with current plan data, canonical marketing pages, guides, articles and links to the robots file, sitemap and RSS feed. Store hosts list their public collections and articles; locked or unknown stores do not publish a sitemap, feed or Markdown copy. It is not an indexing requirement or a ranking switch. Important answers are also present in server-rendered HTML.
- The platform blog is separate from merchant-owned store blogs, even though both use `/blog` on their respective hosts. Editorial content is server-rendered, has per-article canonical/social metadata, BlogPosting and visible FAQ data, an RSS feed, sitemap entries and a clean `/blog/<slug>/index.md` copy. Keep article claims specific and verifiable; AEO/GEO/SXO terminology is not a ranking guarantee.
- `robots.txt` is generated per host: public marketing and unlocked stores allow public pages while excluding private shopper routes; locked or unknown stores disallow crawling. Named search and answer-engine agents are allowed under the same private-route exclusions. Locked stores also return an empty sitemap and no public feed/Markdown/llms article listings. Robots rules are not access control.
- Google Tag Manager loads in the platform marketing host's initial HTML so scanners can detect the container. A saved analytics choice is applied before the loader; without one, every Google consent state defaults to denied. In Advanced Consent Mode, Google tags may send cookieless signals while denied; analytics storage is granted only after opt-in. Microsoft Clarity stays strictly opt-in, and both providers receive updated denied signals when consent is withdrawn. The preference UI discloses pre-consent signals. Configure every GTM tag to respect consent; custom HTML and non-Google tags need explicit consent checks. The CSP allowlist is restricted to the marketing host, not merchant storefronts.
- Main content, comparison, internal links and native FAQ disclosures work without JavaScript. The comparison table scrolls within its own keyboard-focusable region on phones.

## Verification

Run from the repository root:

```sh
pnpm --filter @repo/contracts build
pnpm --filter @repo/storefront typecheck
pnpm --filter @repo/storefront lint
pnpm --filter @repo/storefront build
pnpm exec playwright test --config playwright.marketing.config.ts
```

The focused Playwright configuration uses an isolated public API fixture and no database. Its prices are test data only. It checks canonical/social consistency, brand entities, FAQ parity, removed URLs, sitemap/robots/llms output, mobile navigation, marketing articles and content without JavaScript. It writes desktop/mobile screenshots under `test-results/`.

## Production rollout and measurement

1. Deploy the storefront and rebuilt shared contracts. Set `STOREFRONT_ROOT_DOMAIN=makeeshop.in` and the real admin/API URLs. Confirm the canonical is HTTPS on the bare domain and `www` redirects permanently.
2. Check public business details in the platform admin. Supply the actual legal entity, address, support contact and grievance information where applicable. Add social identity links to schema only after their ownership is verified.
3. Set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` to the real verification tokens when using HTML-tag verification. Verify the domain in Search Console and Bing Webmaster Tools, then submit `https://makeeshop.in/sitemap.xml`.
4. In the Clarity project, enable its consent mode so it waits for the site's `consentv2` signal. In Google Tag Manager, verify all tags respect the initial denied defaults; analytics storage is granted only after opt-in, and ad storage, ad user data and ad personalization remain denied. Confirm custom/non-Google tags have explicit consent checks. Test initial denied state, opt-in and withdrawal in a preview or controlled test session.
5. Inspect the homepage, comparison, pricing, GST pages and representative articles with URL Inspection and Rich Results Test. Check the rendered HTML, canonical, indexability, robots rules, sitemap, RSS and Markdown responses. Confirm CDN/firewall rules do not block legitimate crawlers.
6. Record a pre-release baseline. Track branded and nonbranded impressions, clicks, queries, landing pages and trial conversions separately. Review real-user LCP, INP and CLS on mobile through Search Console/CrUX as data becomes available; local functional tests are not a field performance score.
7. Review the Shopify comparison when plans, gateways or supported workflows change. The comparison links Shopify's own sources and gives its review date. Avoid unsupported “best”, “#1” or guaranteed-ranking claims.
8. Use real customer feedback, documented case studies and useful setup guidance to strengthen evidence over time. Add only permissioned, verifiable testimonials. Do not generate fake citations or reviews.

Publishing alone does not guarantee indexing, rankings or citations in AI-generated answers. Search Console, Bing verification and submission require the owner's authenticated accounts and are not completed by changing code.

## Sources reviewed

- [Google: optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) — useful content, crawlability, internal discovery and page experience remain the foundation; no special AI schema is required.
- [Google: build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) — canonical URLs and accurate modification dates.
- [Google Tag Manager: install a web container](https://support.google.com/tagmanager/answer/14847097?hl=en-IN) — current container snippet and setup.
- [Microsoft Clarity: consent mode](https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-mode), [Consent API v2](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2) and [CSP guidance](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp) — consent signaling and required resource origins.
- [Shopify India pricing](https://www.shopify.com/in/pricing) — current plan structure and third-party provider fee information.
- [Shopify: third-party payment providers](https://help.shopify.com/en/manual/payments/third-party-providers) — provider behavior, fee conditions and location-dependent availability.

Reviewed 5 December 2026. Competitor facts on the public page are kept narrow and linked to their sources.
