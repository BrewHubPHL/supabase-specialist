---
source: "The Art of PostgreSQL, Vol. 1 — Ch 35: Insert, Update, Delete"
topics: [dml, returning, bulk-insert, copy, update, delete, mvcc, truncate]
priority: high
added: 2026-06-14
---

## Summary

Postgres DML (`INSERT`, `UPDATE`, `DELETE`) supports `RETURNING` — returns a result set like `SELECT`, avoiding an extra round trip for generated IDs/defaults. Bulk load: multi-row `VALUES`, `INSERT … SELECT`, or `COPY` for large datasets. `UPDATE`/`DELETE` are MVCC operations (new tuple + mark old invisible); row locks block concurrent updates on same row. Optimistic concurrency: update by PK **and** expected natural key (`WHERE id = $1 AND status = 'pending'`). `DELETE … RETURNING` in CTEs for safe interactive cleanup. `TRUNCATE` is fast DDL purge; deleting most of a huge table may be faster via copy-keep-filter-rename swap (requires exclusive lock).

## Actionable rules

1. Always use `RETURNING` when the app needs inserted/updated row (id, defaults, timestamps).
2. Bulk inserts: single transaction + multi-row `VALUES` or `INSERT … SELECT`; use `COPY` at scale.
3. `INSERT … SELECT` with joins populates junction tables from existing data — prefer over app loops.
4. `ON CONFLICT` on insert — see Ch 40 / rpc-atomic-operations.md for upsert/idempotency.
5. Updates: include business-key guard alongside PK for concurrency (`WHERE id = $1 AND version = $2` or status check).
6. Wrap one-off data fixes in `BEGIN`/`COMMIT`; check `RETURNING` row count; `ROLLBACK` if zero rows.
7. Interactive deletes: `WITH deleted AS (DELETE … RETURNING *) SELECT … FROM deleted` for audit summary.
8. Prefer `DELETE` + autovacuum for concurrent traffic; table-swap trick only in maintenance windows.
9. Never `TRUNCATE` production tables without explicit migration/runbook — irreversible in practice.

## Quotes / anchors

> "RETURNING avoids a network roundtrip when your application needs to know which default value has been chosen."

> "UPDATE internally does both an insert of the new data and a delete of the old one" (MVCC).

## Glossary additions

| Term | Definition |
|------|------------|
| RETURNING | DML clause projecting affected rows to the client |
| Tuple vs row | Multiple on-disk tuple versions may exist for one logical row under MVCC |
| Table swap delete | CREATE new → INSERT filtered → DROP old → RENAME — for bulk purge |

## Cross-links

- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)
- Related pattern: [patterns/dual-client-auth.md](../../patterns/dual-client-auth.md) — `.insert().select()` / RETURNING via supabase-js
- TAOP Ch 36: isolation; Ch 40: ON CONFLICT
