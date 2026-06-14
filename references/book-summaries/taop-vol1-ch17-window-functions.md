---
source: "The Art of PostgreSQL, Vol. 1 — Ch 17: Understanding Window Functions"
topics: [window-functions, analytics, ranking, dedup, sql]
priority: high
added: 2026-06-14
---

## Summary

Window functions compute per-row values from a **frame** of peer rows without collapsing the result set like `GROUP BY`. Default frame with `ORDER BY` is `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`; without `ORDER BY`, the frame is the entire partition. `PARTITION BY` scopes peers (e.g. rank within each constructor). Window clauses run **after** `WHERE` — you only see rows already selected. Use named `WINDOW w AS (...)` clauses to reuse definitions. Built-ins include `row_number`, `rank`, `lag`/`lead`, `ntile`, and any aggregate over a frame.

## Actionable rules

1. Prefer window functions over self-joins or correlated subqueries when each output row needs context from siblings (running totals, rank within group, prev/next row).
2. Understand the frame: `array_agg(x) OVER (ORDER BY x)` accumulates; `sum(x) OVER ()` sees all rows in the partition.
3. Use `PARTITION BY org_id` (or tenant key) before ranking or running sums in multi-tenant dashboards.
4. Reuse window definitions: `WINDOW w AS (PARTITION BY org_id ORDER BY created_at)` then `row_number() OVER w`.
5. Remember windows cannot see rows filtered out by `WHERE` — wrap in a subquery/CTE if you need pre-filtered and post-filtered analytics in one pass.
6. Index columns in `PARTITION BY` and `ORDER BY` when window queries scan large tables (same as sort/group paths).
7. Expose heavy window analytics via RPC or view — keeps supabase-js callers from reimplementing ranking in app loops.

## Quotes / anchors

> "There was SQL before window functions and there is SQL after window functions: that's how powerful this tool is!"

> "The windowing clauses are always considered last in the query, meaning after the where clause."

## Glossary additions

| Term | Definition |
|------|------------|
| Frame | Subset of rows visible to the window function for the current row |
| Partition | Rows sharing the same `PARTITION BY` key — peers for ranking/aggregates |
| `ROWS BETWEEN …` | Explicit frame bounds (preceding/following/current row) |

## Cross-links

- Related pattern: [patterns/window-functions.md](../../patterns/window-functions.md)
- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md)
- Related pattern: [patterns/pagination.md](../../patterns/pagination.md) — different problem than OFFSET; windows for analytics not paging
