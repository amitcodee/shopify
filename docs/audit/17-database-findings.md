# Phase 8: Database review (2026-12-08)

Read-only. Queries run as `shop_app` (no BYPASSRLS) in rolled-back transactions. Dev DB is tiny,
so scale numbers come from TEMP copies with forced RLS (4 stores × 20k products, 60k variants,
50k customers, 100k orders, 200k lines). Synthetic layout differs from production.

| ID    | Sev    | Status    | Finding                                                                                                                                                                                  | Proposed fix                                                                       |
| ----- | ------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| DB-01 | Medium | Confirmed | Retention cleanup and store erasure use `setInterval` with no run at boot (`jobs.service.ts:53,65`); restarts < 24 h apart mean it never runs. Dev: 7,893 expired carts since 2026-10-19 | Run when due (persist last run), batched deletes                                   |
| DB-02 | Medium | Confirmed | Checkout's pending-order count filters `Order` on email with no index: 58.8 ms / 11,847 buffers at 100k orders vs 0.11 ms with index                                                     | `CREATE INDEX CONCURRENTLY "Order_storeId_email_idx" ON "Order"("storeId", email)` |
| DB-03 | Low    | Confirmed | Storefront price sort (52.7 ms), count, search read the whole catalogue; `Product_tags_idx` (GIN) unused under RLS                                                                       | Denormalised min price + index; cached count; drop unused GIN                      |
| DB-04 | Low    | Confirmed | Dashboard top products scans all order lines (112 ms)                                                                                                                                    | Daily rollup or short cache                                                        |
| DB-05 | Low    | Confirmed | FKs without index: Order.giftCardId, GiftCard/DraftOrder.customerId, PurchaseOrder.locationId, Refund/Dispute.paymentId, others                                                          | One `CREATE INDEX CONCURRENTLY` each                                               |
| DB-06 | Low    | Confirmed | `shop_app` has full DML on `_prisma_migrations` and platform tables                                                                                                                      | Revoke; re-run full suite                                                          |
| DB-07 | Low    | Confirmed | Admin order/customer lists order by `createdAt` only with OFFSET: rows repeat/vanish on ties; full count each page (60 ms)                                                               | Add `id` tiebreak; consider keyset                                                 |
| DB-08 | —      | Suspected | `OrderCounter` row lock held through the whole checkout transaction serialises a store's checkouts                                                                                       | Allocate number last or via sequence; load-test                                    |
| DB-09 | —      | Suspected | COD phone limit loads only the 500 latest open orders                                                                                                                                    | Indexed normalised phone column                                                    |
| DB-10 | —      | Suspected | Stock locks taken in line order, not variant id: cancel/restock vs checkout deadlock possible                                                                                            | Sort by variantId before locking                                                   |

Fine: forced RLS on every tenant table, atomic stock decrements, refunds lock the order, DB
timeouts and pool cap set, no destructive DDL in 62 migrations (none use CONCURRENTLY; new indexes
on big tables should).
