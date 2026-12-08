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
