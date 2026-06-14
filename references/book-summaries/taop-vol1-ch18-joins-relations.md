---
source: "The Art of PostgreSQL, Vol. 1 — Ch 18: Understanding Relations and Joins"
topics: [joins, relations, lateral, sql, query-planning]
priority: high
added: 2026-06-14
---

## Summary

SQL relations are typed bags of rows — from tables, views, subqueries, or CTEs — combined by joins into new relations. The planner may reorder work; write declarative SQL and verify with `EXPLAIN`. Join types: inner (keep matching rows), outer (preserve one side, null-fill misses), cross (Cartesian product), lateral (right side can reference left row — enables top-N per group). Use meaningful aliases when joining the same table twice; avoid `NATURAL JOIN`.

## Actionable rules

1. Treat `FROM` output as a relation flowing through `WHERE` → aggregates → windows → `SELECT` projection (planner may reorder).
2. Prefer explicit `JOIN … ON` / `USING` over comma-FROM with join predicates in `WHERE`.
3. `LEFT JOIN` keeps all rows from the preserved side; unmatched columns are `NULL`.
4. Use `LATERAL` subqueries for per-row lookups (nearest neighbor, top-N per partition) — right side can reference left row.
5. Self-joins need descriptive aliases (`follower`, `following`), not `r1`/`r2`.
6. Non-equality join conditions are valid (`position < behind.position`) — not limited to `=`.
7. Don't assume imperative join order; use `EXPLAIN` when tuning — indexes matter more than imagined nested-loop steps.

## Quotes / anchors

> "The result of a join in between two relations is a relation, of course, and that relation can in-turn participates into other join operations."

> "Lateral joins introduce the capability for the join condition to be pushed down into the relation on the right."

## Glossary additions

| Term | Definition |
|------|------------|
| Relation (SQL) | Typed set/bag of rows sharing a composite row type |
| Lateral join | Subquery in FROM that can reference preceding tables |
| Outer join preserve side | Side named in `LEFT`/`RIGHT`/`FULL` — all its rows kept |

## Cross-links

- Related pattern: [patterns/joins-relations.md](../../patterns/joins-relations.md)
- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md)
- TAOP Ch 7: explicit join syntax, avoid NATURAL JOIN
