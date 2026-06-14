---
source: "The Art of PostgreSQL, Vol. 1 — Ch 15: Group By, Having, With, Union All"
topics: [group-by, having, cte, grouping-sets, filter-aggregate, except, union]
priority: high
added: 2026-06-14
---

## Summary

Chapter 15 covers aggregation pipelines beyond simple `GROUP BY`. **`FILTER (WHERE …)`** on aggregates (e.g. `count(*) filter (where status = 'Accident')`) avoids conditional expressions inside `CASE`. **`HAVING`** filters grouped rows after aggregation. **CTEs (`WITH`)** name intermediate relations — essential when you cannot nest aggregates (`aggregate function calls cannot be nested`) or when chaining steps (F1 championship query: sum points → max per season → filter champions → format output). **`GROUPING SETS`**, **`ROLLUP`**, and **`CUBE`** compute multiple groupings in one scan (driver + constructor points in one query). **`UNION ALL`** concatenates compatible result sets; **`EXCEPT`** / **`INTERSECT`** compare sets — Fontaine uses `EXCEPT` for query regression testing against fixture `.out` files.

## Actionable rules

1. Conditional counts: `count(*) filter (where …)` instead of `sum(case when … then 1 end)`.
2. Multi-stage aggregates: CTE pipeline (compute sum, then max of sums, then join back) — never nest aggregate over aggregate.
3. Multiple grouping granularities: `group by grouping sets ((a,b), (a))` in one pass.
4. Regression tests: `(select … expected) except (select … actual)` → zero rows means match.
5. Prefer `UNION ALL` when duplicates are impossible; `UNION` only when dedup is required.

## Quotes / anchors

> "In SQL it's not possible to compute an aggregate over an aggregate: ERROR: aggregate function calls cannot be nested."

> "You can implement some regression testing pretty easily thanks to the except operator!"

## Glossary additions

| Term | Definition |
|------|------------|
| FILTER clause | Per-aggregate conditional — SQL:2003 |
| Grouping sets | Multiple GROUP BY resolutions in one query scan |

## Cross-links

- Pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md) — grouping sets, FILTER, EXCEPT tests
- Pattern: [patterns/window-functions.md](../../patterns/window-functions.md) — CTE + window pipelines (Ch 17)
- Related: [taop-vol1-ch17-window-functions.md](taop-vol1-ch17-window-functions.md)
- Pattern: [patterns/migrations.md](../../patterns/migrations.md) — pgTAP / RegreSQL regression
