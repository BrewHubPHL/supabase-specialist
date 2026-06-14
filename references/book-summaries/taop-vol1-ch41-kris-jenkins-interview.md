---
source: "The Art of PostgreSQL, Vol. 1 — Ch 41: Interview with Kris Jenkins"
topics: [yesql, data-modeling, concurrency, correctness, isolation]
priority: high
added: 2026-06-14
---

## Summary

Kris Jenkins (YeSQL, Clojure/Haskell) designs for **correctness and clarity first**, performance second — transaction boundaries up front; tune hotspots under real load. Postgres has two roles: (1) **golden record** storage — every important fact lives in the DB; (2) **design tool** — model data for its own shape, not today's UI task (contrast with TDD-driven schema that outgrows features). Functional languages push concurrency control toward DB concepts (ACID, repeatable read). Default isolation level is fine for most work; rarely changed.

## Actionable rules

1. Model data primary, today's feature secondary — schema should survive feature pivots ([patterns/migrations.md](../../patterns/migrations.md)).
2. Define transaction boundaries before application code — don't bolt on concurrency fixes later.
3. Store SQL in named files (YeSQL / `.sql` in repo) — aligns with [patterns/migrations.md](../../patterns/migrations.md) SQL-as-code.
4. Correctness before performance — profile before optimizing; "performance is tail, correctness is dog."
5. Every important business fact in Postgres — not split across opaque app caches without invalidation.
6. Default `READ COMMITTED` unless a specific task needs stricter isolation (TAOP Ch 36).

## Quotes / anchors

> "Every important fact should be there. That probably makes the database the most precious part of the system."

> "If you get your data model right, every feature is easier."

> "The mindset of making data primary, and today's use-case secondary, is invaluable."

## Glossary additions

| Term | Definition |
|------|------------|
| YeSQL | SQL queries in separate files, loaded by name — precursor to supabase RPC/migrations workflow |
| Golden record | Postgres as authoritative system of record |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md)
- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)
- [patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)
