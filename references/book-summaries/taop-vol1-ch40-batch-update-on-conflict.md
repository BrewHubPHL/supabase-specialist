---
source: "The Art of PostgreSQL, Vol. 1 — Ch 40: Batch Update, MoMA Collection"
topics: [upsert, on-conflict, concurrency, batch]
priority: high
added: 2026-06-14
---

## Summary

Using the MoMA art collection dataset, Fontaine walks through batch upsert patterns: staging data in a temp table, UPDATE existing rows, INSERT new ones. A race appears when concurrent sessions both decide a row is missing and attempt INSERT — classic check-then-act failure. Two remedies: explicit table-level locking (`LOCK TABLE ... IN SHARE ROW EXCLUSIVE MODE`) to serialize batch jobs, or `INSERT ... ON CONFLICT DO NOTHING` / `DO UPDATE` (PostgreSQL 9.5+) to handle duplicate-key races idempotently. The ON CONFLICT variant skips or merges rows that lost the insert race without failing the batch.

## Actionable rules

1. Staged batch upsert (temp table → UPDATE → INSERT) is correct only if concurrency is controlled or conflicts are handled.
2. Use `ON CONFLICT (unique_col) DO NOTHING` when concurrent inserters may duplicate the same key between lookup and insert.
3. Use `ON CONFLICT ... DO UPDATE` for true upsert semantics — essential for Supabase webhook/idempotency and sync jobs.
4. Table-level `LOCK` serializes entire batch pipelines — acceptable for offline ETL, rarely for online API paths.
5. Wrap batch upserts in RPCs exposed via Supabase so conflict handling stays server-side and RLS-governed.

## Quotes / anchors

> "If inserting a new row causes a conflict, then the operation for this row is skipped."

> "This may only happen because a concurrent query just inserted that row while our query is in flight."

## Glossary additions

| Term | Definition |
|------|------------|
| Upsert | INSERT with ON CONFLICT resolution (DO NOTHING or DO UPDATE) |
| Staging table | Temporary or UNLOGGED table holding batch import rows before merge |

## Cross-links

- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — UNIQUE constraints required for ON CONFLICT targets
