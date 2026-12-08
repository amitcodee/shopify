# 18 — Tool scans and accessibility (2026-12-08)

Local only. Tools installed for this round: Gitleaks, OSV-Scanner, Trivy, k6 (winget), Semgrep
(pip, `--metrics=off`), `@axe-core/playwright` (dev dependency).

## Secret scanning — Gitleaks

| Scan                            | Result                                                                                                                                                                                                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `gitleaks git .` (182 commits)  | 10 findings, all test fixtures: `test-…` keys in `apps/api/vitest.config.ts` and CI, `e2e-…` key in `playwright.config.ts`, sample CCAvenue credentials (`0123456789…`, `AVAB…`) in `adapters.test.ts`. Fingerprints recorded in `.gitleaksignore`; re-scan: no leaks. |
| `gitleaks dir .` (working tree) | The same fixtures, plus files git ignores: `.env` files and `.next` build output (Next's preview keys, server-action ids). The production client bundles (`.next/static`) have none.                                                                                   |

No real secret was found in the repository or its history.

## Dependencies — OSV-Scanner

`osv-scanner scan source --lockfile pnpm-lock.yaml`: 949 packages, **0 known vulnerabilities**.

## Containers and config — Trivy

`trivy fs . --scanners vuln,misconfig`: 0 vulnerabilities. Two flags on
`deploy/postgres.Dockerfile`, both reviewed and recorded in `.trivyignore`:

- DS-0002 (runs as root): the official postgres image starts as root to fix the data volume's
  ownership, then drops to the `postgres` user; forcing `USER` breaks first start.
- DS-0026 (no HEALTHCHECK): the compose files define `pg_isready` for this service.

## Static analysis — Semgrep

Rulesets `p/typescript`, `p/nodejs`, `p/secrets`, `p/owasp-top-ten` over `apps` and `packages`
(788 files, tests excluded): 2 findings.

- **SAST-01 (Medium, fixed):** `decryptSecret` (AES-256-GCM, used for 2FA seeds and gateway keys
  at rest) accepted an authentication tag of any length; a 4-byte tag decrypted successfully,
  so a forged value would need to match 32 bits instead of 128. Now `authTagLength: 16` on both
  sides and a length check. Test first (`src/common/crypto.test.ts`): the shortened-tag case
  failed ("expected to throw"), passes after. Existing values use 16-byte tags and still decrypt.
- X-Frame-Options "user input" (`apps/admin/src/proxy.ts`): false positive, the value is the
  constant `DENY`.
- Not changed: Paytm and CCAvenue adapters use AES-CBC with a fixed IV because those gateways'
  protocols require it.

## Accessibility — axe-core (WCAG 2.2 A/AA)

`e2e/accessibility.spec.ts` (main config) scans 19 pages: admin sign-in, sign-up, store
overview, add product, products, orders, customers, settings, theme; store home, catalogue,
product, cart, checkout, not found, account sign-in. `marketing-seo.spec.ts` scans 8 marketing
pages with reduced motion. Both fail on any violation.

Found and fixed:

- **A11Y-01 (critical):** the store header search input pointed `aria-controls` at a
  suggestions list that only exists while open (every store page). Set only while shown.
- **A11Y-02 (serious):** platform 404 page had no `<title>`. Added "Page not found | Make E Shop".
- **A11Y-03 (serious):** low-contrast text: `slate-400` on white in the product mock-ups
  (2.63:1 → `slate-500`), the blog call-to-action link (green on the dark panel, 2.73:1 → panel
  foreground colour), the `mk-leaf` green (4.07:1 on light panels → `#0e8049`, 4.6:1).
- Decorative text-pictures (template thumbnails, the big "404") are marked `data-decorative` and
  excluded; WCAG 1.4.3 exempts purely decorative text. Everything else is scanned.
- Scroll-reveal sections were transparent until scrolled to, which tripped contrast checks; with
  reduced motion they show at once (the marketing scan uses reduced motion).

Result: 0 violations on all 27 pages scanned.

Not covered by automation: manual screen-reader passes, keyboard-only walkthroughs of every
flow, and pages behind 2FA/staff permissions.

## Performance — Lighthouse and k6 (phase 10)

`playwright test -c playwright.perf.config.ts` (production builds, local). Lighthouse 12, mobile
profile with simulated slow 4G and 4× CPU slowdown; results in `perf-results/` (git-ignored).

| Page            | Perf | A11y | Best pr. | SEO | LCP ms | CLS | TBT ms | TTFB ms |
| --------------- | ---- | ---- | -------- | --- | ------ | --- | ------ | ------- |
| landing         | 76   | 97   | 93       | 100 | 6205   | 0   | 71     | 47      |
| store home      | 94   | 100  | 96       | 100 | 3159   | 0   | 46     | 161     |
| store catalogue | 93   | 98   | 96       | 92  | 3129   | 0   | 64     | 17      |
| store product   | 93   | 100  | 96       | 92  | 3131   | 0   | 32     | 27      |
| admin sign-in   | 95   | 100  | 100      | 66  | 2884   | 0   | 25     | 9       |
| admin overview  | 96   | 100  | 100      | 63  | 2819   | 0   | 51     | 140     |
| admin products  | 95   | 100  | 100      | 63  | 2779   | 0   | 95     | 18      |

- Admin SEO: the only failing audit is "page is blocked from indexing"; the admin is `noindex`
  on purpose.
- **PERF-01 (Low, owner decision):** landing LCP is 0.63 s observed but 6.2 s simulated: on slow
  4G the 181 KiB Google Tag Manager script competes with the hero photo. Loading GTM after the
  `load` event would lift the score, but analytics would miss visitors who leave very quickly.
- k6 (`e2e/perf/k6-storefront.js`): ramp to 20 shoppers for ~55 s over home, catalogue, product
  and search: 1,168 requests, 0 failed, about 21 requests/s; p95 79–90 ms, max 362 ms. One
  machine with the API in test mode, so this is a smoke-level load check, not capacity planning.

## Dynamic scan — OWASP ZAP 2.17 (local only)

`-quickurl` (spider + active scan) against the local admin, landing site and API, from
`e2e/perf/zap.spec.ts`. **No High alerts.**

- **ZAP-01 (Low, fixed):** `X-Content-Type-Options: nosniff` was missing on static files
  (`/_next/static/*`, fonts, public files): the proxy adds security headers to pages only. Both
  Next configs now send it for every path; `security-headers.spec.ts` checks a real chunk.
- **ZAP-02 (Low, fixed):** the landing email box put `?email=…` in the sign-up URL (server logs,
  history). It now goes in the URL fragment (never sent to servers) and the sign-up page removes
  it from the address bar; tested in `security-headers.spec.ts` and `templates.spec.ts`.
- Accepted: anti-CSRF tokens (forms are Next server actions, which check the Origin); SRI on the
  GTM script (GTM changes its script, so a fixed hash cannot work); `style-src 'unsafe-inline'`
  (React style attributes); API 404s for `/robots.txt` and `/sitemap.xml` carry
  `default-src 'none'` without `frame-ancestors` (JSON only, nothing to frame).
