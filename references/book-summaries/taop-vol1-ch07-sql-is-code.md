---
source: "The Art of PostgreSQL, Vol. 1 — Ch 7: SQL is Code"
topics: [sql, style, testing, pgTAP, application_name, rpc]
priority: high
added: 2026-06-14
---

## Summary

Every SQL statement embeds business logic — projections, filters, ordering — and belongs in the application source tree with the same quality bar as application code. Fontaine covers indentation style (lowercase keywords, one clause per line, meaningful aliases), comments for non-obvious intent, and unit/regression testing via pgTAP, RegreSQL, or `supabase test db`. Set granular `application_name` on connections so production queries trace back to the calling module in `pg_stat_activity` and logs.

## Actionable rules

1. Store RPC and complex query SQL in versioned `.sql` files or migrations — not ad hoc dashboard edits.
2. Avoid `ORDER BY 2` (ordinal positions); name columns explicitly so refactors don't silently change sort order.
3. Never put inner join conditions in `WHERE` (pre-1992 style); use explicit `JOIN … ON` / `USING`.
4. Avoid `NATURAL JOIN` — adding/removing a column with the same name changes join semantics.
5. Use descriptive relation aliases (`inspired`, `parent_order`), not `a1` / `a2`.
6. Test SQL like code: given fixed fixture data, query output must match expected results (pgTAP `results_eq`, RegreSQL, or Postgres regression `.sql`/`.out` pairs).
7. Include setup/teardown in SQL test files; use `pg_prove` or `supabase test db` in CI.
8. Set `application_name` per route/module in connection strings — aids correlating slow queries to code paths.

## Quotes / anchors

> "Any SQL statement you write, even the simplest possible, does embed some logic… Application code is written in SQL."

> "SQL is code, so it needs to be tested."

## Glossary additions

| Term | Definition |
|------|------------|
| pgTAP | TAP-emitting Postgres test functions (`results_eq`, etc.) runnable via `pg_prove` |
| RegreSQL | Tool that registers expected query output and diffs on change |
| application_name | Session GUC identifying the client module in logs and `pg_stat_activity` |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — SQL tests in CI, local workflow
- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md) — RPCs as tested SQL surface
- Anti-pattern: dashboard-only schema in [anti-patterns.md](../../anti-patterns.md)
