---
source: "The Art of PostgreSQL, Vol. 1 — Ch 31: Denormalization"
topics: [denormalization, materialized-views, cache, normalization, partitioning]
priority: high
added: 2026-06-14
---

## Summary

Normalize first (3NF/BCNF), write CRUD and reporting queries, benchmark against realistic data — only then consider denormalization when measured latency blocks the business. Denormalization repeats data to avoid joins; it introduces **divergence** and requires a documented single source of truth plus cache invalidation. PostgreSQL tools include materialized views (snapshot cache), pre-computed columns/triggers, ENUM vs reference tables, arrays for multi-valued attributes, jsonb spare-matrix columns, history/archive tables, and validity ranges with exclusion constraints. Partitioning is related but not denormalization — PG10+ partitioning sacrifices cross-partition PK/FK/ON CONFLICT.

## Actionable rules

1. **No premature denormalization** — benchmark p50/p95/p99 on production-like data after query rewrite and indexing.
2. Document one **source of truth** per datum; denormalized copies must name their invalidation path.
3. Materialized views: define authoritative `VIEW`, then `CREATE MATERIALIZED VIEW … AS SELECT * FROM view` — compare drift with `EXCEPT`.
4. Refresh policy: `REFRESH MATERIALIZED VIEW` (blocks reads) vs `REFRESH MATERIALIZED VIEW CONCURRENTLY` (needs unique index).
5. Schedule refresh (nightly cron, post-race event, pg_cron) or trigger NOTIFY + worker — match business freshness SLA.
6. History/audit: separate archive schema; jsonb snapshots tolerate schema evolution better than mirrored FK history.
7. Validity periods: `daterange`/`tstzrange` + `EXCLUDE USING gist` for non-overlapping rate windows (see migrations.md).
8. ENUM vs reference table: ENUM reduces joins when catalog is tiny and stable; reference table when values evolve with metadata.
9. Before partitioning: confirm normalized model + indexes cannot meet SLA — partitioning drops global PK/FK/unique on parent.

## Quotes / anchors

> "Only use denormalization techniques when you've made a strong case for needing them."

> "When done The Right Way™, the application code has an integrated cache invalidation mechanism."

## Glossary additions

| Term | Definition |
|------|------------|
| Functional dependency break | Repeating derived columns to avoid join — a form of DB-resident cache |
| Spare matrix | Optional attributes packed into one `jsonb` column when rarely used |
| Drift | Difference between materialized snapshot and live authoritative query |

## Cross-links

- Related pattern: [patterns/denormalization-caching.md](../../patterns/denormalization-caching.md)
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — ranges, exclusion, timestamptz
- Anti-pattern: counter triggers in [anti-patterns.md](../../anti-patterns.md)
- TAOP Ch 37: deeper materialized view / cache invalidation narrative
