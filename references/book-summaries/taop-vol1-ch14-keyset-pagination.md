---
source: "The Art of PostgreSQL, Vol. 1 — Ch 14.4: No OFFSET Pagination"
topics: [pagination, keyset, performance, nextjs]
priority: high
added: 2026-06-14
---

## Summary

`OFFSET` (and Supabase `.range(from, to)`) forces Postgres to scan and discard all skipped rows — cost grows linearly with page depth. Fontaine cites Markus Winand: never use OFFSET for production paging. Keyset (seek) pagination uses the last row's sort key from the previous page: `WHERE row(sort_col, id) > ($last_sort, $last_id) ORDER BY sort_col, id FETCH FIRST n ROWS ONLY`. Multi-column sorts use `row(col1, col2) > (v1, v2)`. Requires a stable, indexed sort order; tie-break with primary key.

## Actionable rules

1. Replace `OFFSET` / `.range(1000, 1019)` with keyset cursors on indexed columns for infinite scroll and deep lists.
2. Always include a unique tie-breaker (usually `id`) in `ORDER BY` and the cursor predicate.
3. Index the sort columns: `(created_at desc, id desc)` for `order by created_at desc, id desc`.
4. Client must pass back the last row's cursor values — not page number.
5. Keyset breaks if sort column values mutate mid-pagination — use immutable sort keys (`created_at`, `id`).
6. For multi-tenant lists, combine keyset with `org_id = $x` (indexed) before cursor predicate.

## Quotes / anchors

> "The offset clause is going to cause your SQL query plan to read all the result anyway and then discard most of it."

> "Never use offset again if you care at all about your query time!"

## Glossary additions

| Term | Definition |
|------|------------|
| Keyset pagination | Seek method using last-seen sort key instead of skipping N rows |
| Tie-breaker column | Unique column (PK) appended to sort for deterministic paging |

## Cross-links

- Related pattern: [patterns/pagination.md](../../patterns/pagination.md)
- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md)
- Anti-pattern: deep OFFSET in [anti-patterns.md](../../anti-patterns.md)
