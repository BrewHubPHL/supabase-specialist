---
source: "The Art of PostgreSQL, Vol. 1 — Ch 19: Interview with Markus Winand"
topics: [sql, declarative, indexing, portable-sql, window-functions, performance]
priority: high
added: 2026-06-14
---

## Summary

Markus Winand (*SQL Performance Explained*, use-the-index-luke.com) argues SQL feels hard because developers think imperatively — SQL declares the **result**, not the algorithm. Don't guess join algorithms or index nested-loop behavior; write clear queries first, tune with `EXPLAIN` after understanding internals. Architects should know SQL capabilities (window functions, running totals without self-joins) even if syntax is googled later. Prefer standard SQL for queries; portability helps people more than engines — but **DDL is per-engine** (maintain separate schema per database).

## Actionable rules

1. Stop imperative mental models for joins — the planner chooses algorithms; verify with `EXPLAIN`.
2. Clarity first: define each output column and which rows belong; optimize second.
3. Know the SQL feature catalog: windows, `FILTER`, lateral, CTEs — recognize when SQL beats app loops.
4. Default to standard SQL in queries; use Postgres extensions (`jsonb`, `RETURNING`, GiST) when standard SQL can't express the problem elegantly.
5. Don't aim for portable DDL — ship Postgres-specific migrations in git ([patterns/migrations.md](../../patterns/migrations.md)).
6. PostgreSQL's feature set (recursive CTE, `OVER`, `LATERAL`, arrays) is closer to commercial RDBMS than MySQL — use it fully once committed to Postgres.

## Quotes / anchors

> "The author of an SQL statement does not instruct the database how to run the query."

> "Watch out or I'll replace a day's worth of your imperative programming with a very small SQL statement."

> "For DDL, I don't even aim for portability in the first place."

## Glossary additions

| Term | Definition |
|------|------------|
| Declarative SQL | Describes result shape; executor/planner decides procedure |
| Portable SQL (queries) | Standard syntax readable across teams/engines |
| Portable DDL | Usually pointless — schema is engine-specific |

## Cross-links

- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md)
- Related pattern: [patterns/window-functions.md](../../patterns/window-functions.md)
- Related pattern: [patterns/joins-relations.md](../../patterns/joins-relations.md)
