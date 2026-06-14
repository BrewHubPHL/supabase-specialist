---
source: "The Art of PostgreSQL, Vol. 1 — Ch 40: Batch Update, MoMA Collection"
topics: [batch, etl, upsert, temp-table, on-conflict, locking]
priority: high
added: 2026-06-14
---

## Summary

Monthly full-file refreshes (MoMA artists CSV) use **batch upsert in one transaction**: load into `TEMP TABLE … ON COMMIT DROP`, `UPDATE … FROM batch` only when row values differ (`IS DISTINCT FROM` tuple compare), `INSERT … SELECT` with anti-join for new PKs, `RETURNING` counts for audit. Concurrent duplicate batch jobs race on insert → duplicate key; fix with `LOCK TABLE … IN SHARE ROW EXCLUSIVE MODE` (serialize batch) or `INSERT … ON CONFLICT DO NOTHING` on the insert leg. Requires stable natural/business PK (`constituentid`).

## Actionable rules

1. Pattern: `TEMP TABLE batch (LIKE target INCLUDING ALL)` → `\copy` / `COPY` → CTE update + CTE insert → summary counts.
2. Skip no-op updates: compare full row or key columns with `<>` before `SET`.
3. Insert leg: `WHERE NOT EXISTS (SELECT 1 FROM target WHERE pk = batch.pk)` or `ON CONFLICT DO NOTHING`.
4. Run entire batch in one transaction — single snapshot consistency.
5. Concurrent batch workers: advisory lock, table lock, or `ON CONFLICT` — see [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md).
6. Validate external PK stability before production cron.
7. Prefer `COPY` over row-by-row insert for staging ([patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)).

## Quotes / anchors

> "The ability for the update and insert SQL commands to use join operations are put to good use."

> "Both transactions are seeing the same target table where the new data does not exist, and both will conclude that they need to insert."

## Glossary additions

| Term | Definition |
|------|------------|
| Anti-join insert | Insert rows from batch not present in target |
| SHARE ROW EXCLUSIVE | Manual lock serializing batch refresh jobs |
| Tuple compare update | Update only when `(col1,…) IS DISTINCT FROM (…)` |

## Cross-links

- Related pattern: [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md)
- Related: [taop-vol1-ch40-batch-update-on-conflict.md](taop-vol1-ch40-batch-update-on-conflict.md) — trigger upsert races
- [patterns/migrations.md](../../patterns/migrations.md) — ELT staging
