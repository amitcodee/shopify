# Make E Shop ranking plan (from 22 December 2026)

Goal: more sign-ups from Google search without paid ads or social media. This plan follows
[marketing-search.md](marketing-search.md): no near-identical keyword or city pages, no
unsourced competitor claims, plan numbers only from the live plans API.

## Baseline (Search Console, 28 days to 19 Dec 2026)

| Measure          | Value                                                                   |
| ---------------- | ----------------------------------------------------------------------- |
| Clicks           | 33 (25 of them on brand searches such as "makeeshop")                   |
| Impressions      | 4,530                                                                   |
| Average position | 27.3                                                                    |
| Indexed pages    | 827 (all `*.makeeshop.in` hosts)                                        |
| Not indexed      | 237, mostly `/…/index.md` copies (expected; they send a canonical link) |
| Site crawl       | 231 sitemap URLs, all 200, average 172 ms, no thin pages                |

What it shows:

1. **Indexing is fine; position is the problem.** Money searches sit at 45–90: "create online
   store" (62), "payment gateway" (61), "best payment gateway india" (70), "upi" (32–60),
   "create free online store india" (78), "shopify alternatives india" (92).
2. **Pages already near page 1 get no clicks.** `returns-refunds-policy-ecommerce` (663
   impressions, position 9), `glossary/refund` (289, 11.5), `tools/return-policy-generator`
   (216, 8), `glossary/draft-order` (5.6), `glossary/abandoned-checkout` (7.2), several "sell X
   online" articles at 7–8. Part of this is shopper intent ("product return"), but titles and
   descriptions can win the seller searches.
3. **The domain is new** (first impressions in September 2026). Without links from other sites,
   content alone moves slowly. That part needs the owner (below).

## Work, in order

### 1. Technical clean-up (done in this round)

- Titles over ~60 characters lose the " | Make E Shop" suffix instead of being cut off by Google
  (161 of 231 pages were longer than 65).
- Descriptions outside 110–160 characters rewritten (29 pages).
- One H1 per page (the GST invoice generator had two: the page and the invoice preview).
- Removed template pages that Google still crawls (`/templates/kids-mono` and three others)
  redirect permanently to `/templates`.

- Round 2 (23 Dec): 26 descriptions brought within 110–158 characters, a sitewide footer
  "Learn" column linking the target pages, and the CI format failure fixed. The 404s for
  `/year`, `/month`, `/$` and `/&` are Google reading price text, not real links: no action.

### 2. Win clicks on pages already ranking 5–15 (done in this round)

Rewrite the title and description of the pages listed in point 2 above so they match what sellers
search ("return policy for online store", "draft order meaning", "abandoned checkout meaning",
"how to sell tea online"), answer first, and promise something specific.

### 3. Make the money pages the best answer (started in this round)

Deepen and interlink the pages Google already tests for buyer searches:

| Search                                        | Page                                         | Now |
| --------------------------------------------- | -------------------------------------------- | --- |
| create online store / free online store india | `/blog/create-online-store-free-india`       | 48  |
| payment gateway meaning / what is             | `/glossary/payment-gateway`                  | 62  |
| best payment gateway india                    | `/blog/best-payment-gateway-ecommerce-india` | 71  |
| upi / upi meaning                             | `/glossary/upi`                              | 45  |
| upi qr code generator                         | `/tools/upi-qr-code-generator`               | 52  |
| how to sell jewellery online                  | `/blog/sell-jewelry-online-india`            | 40  |

For each: a direct answer in the first 50 words, a comparison table or worked example where it
helps, FAQs from the real queries above, and links from the homepage, related articles and tools.

### 4. New pages only where a real gap exists

- Done: marketplace vs website calculator, shipping label and packing slip maker.
- Next candidates (only with verifiable facts): "Shopify pricing in India" (the comparison exists
  at `/shopify-alternative-india`; strengthen it rather than duplicate it), GSTR-1/GSTR-3B help
  for online sellers (glossary pages exist; queries show interest at position 11–50).

### 5. Authority: owner actions (cannot be done from the code)

These matter most for a new domain:

1. Google Business Profile for the business, with the website link.
2. Listings with a link back: Product Hunt launch, G2, Capterra, SaaSworthy, Startup India,
   Indian startup directories, and the Razorpay partner directory if eligible.
3. Every merchant store's footer already links to makeeshop.in ("Powered by Make E Shop"; always
   on during the free trial). More live stores mean more links.
4. Write for others: guest articles on Indian small-business and ecommerce blogs, answers on
   Quora and Reddit (r/IndianStartups, r/ecommerceindia) that link to a tool when it actually
   helps.
5. Bing Webmaster Tools: import the site from Search Console (also feeds ChatGPT search).

### 6. Measure

Re-check Search Console 28 days after each release, then at 8–12 weeks: clicks and position for
the searches in point 3, CTR for the pages in point 2, sign-ups from organic visits. Rankings are
not promised; these are review points.
