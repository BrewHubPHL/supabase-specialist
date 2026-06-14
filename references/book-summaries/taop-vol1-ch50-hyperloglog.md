---
source: "The Art of PostgreSQL, Vol. 1 — Ch 50: Counting Distinct Users with HyperLogLog"
topics: [hll, analytics, skip-locked, aggregation, extensions]
priority: high
added: 2026-06-14
---

## Summary

The **postgresql-hll** extension (`create extension hll`) adds type `hll` for lossy distinct counting (~1280 bytes holds tens of billions with few-% error). Daily `hll` sketches **union** into weekly/monthly counts via `hll_union_agg` — avoid re-scanning raw logs or summing daily uniques (double-counts). Production pattern: append-only `visitor` buffer (INSERT per visit) + background batch that DELETE…RETURNING with `FOR UPDATE SKIP LOCKED`, aggregate `hll_add_agg(hll_hash_text(ipaddr::text))`, upsert summary with `ON CONFLICT … hll_union`. Avoid hot-row UPDATE per visit (Ch 36/38 concurrency lesson). Wrap batch in SQL function for cron/API; iterate with `begin`/`rollback` during development. `# hll` unary operator returns estimated cardinality; prefer `hll_hash_text` over integer hash for IPv6.

## Actionable rules

1. Use HLL when approximate uniques are acceptable (marketing/analytics) — not invoicing or billing.
2. **Never** UPDATE one summary `hll` row per visit — INSERT to buffer, batch merge on schedule.
3. Buffer drain pattern: writable CTE `delete … returning` + `skip locked` + `limit N` — parallel workers safe.
4. Upsert: `on conflict (messageid, date) do update set visitors = hll_union(existing, excluded)` — pre-aggregate in CTE so each target row updated once per command.
5. Monthly rollups: `select to_char(date,'YYYY/MM'), round(# hll_union_agg(visitors)) from uniques group by 1` — don't `sum(# visitors)`.
6. `grouping sets` for week + month subtotals in one query.
7. Package as SQL function (`returns setof record`) — callable from pg_cron, Edge cron, or psql interactively.
8. Develop with `begin; … rollback;` on DML batches before production run.
9. Extension `postgresql-hll` (Citus) — verify availability on Supabase/cloud; document self-host install.
10. After batch drain, buffer table empty — raw visits discarded; only `hll` sketches retained.

## Quotes / anchors

> "By keeping only a small amount of data per day, typically 1280 bytes, it is then possible to compute monthly unique counts from that, without having to scan a whole month of records again."

> "Concurrency is a deal breaker for UPDATE heavy scenarios where the same row is solicited over and over again."

## Glossary additions

| Term | Definition |
|------|------------|
| `hll` | HyperLogLog sketch type — fixed-size approximate distinct counter |
| `#` (unary on hll) | Estimated distinct count from sketch |
| `hll_union` / `hll_union_agg` | Merge sketches without double-counting overlap |
| `hll_hash_text` | Hash input for `hll_add_agg` — use for IP as text (IPv6-safe) |

## Cross-links

- Related pattern: [patterns/denormalization-caching.md](../../patterns/denormalization-caching.md), [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)
- Concurrency: [taop-vol1-ch36-isolation-locking.md](taop-vol1-ch36-isolation-locking.md), [taop-vol1-ch38-triggers.md](taop-vol1-ch38-triggers.md)
- Extensions: [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md)
