---
source: "The Art of PostgreSQL, Vol. 1 — Ch 1.1–1.4, 1.7–1.8: Factbook Discovery"
topics: [sql, copy, generate-series, left-join, coalesce, window-functions, lag, analytics]
priority: high
added: 2026-06-14
---

## Summary

Chapter 1 opens with the NYSE factbook CSV use case: load messy text columns with `\copy`, cast to typed columns with `ALTER … USING`, then query with decorated date literals and `interval '1 month'` for month bounds. Fontaine contrasts ~60 lines of Python (fetch rows into a dict, loop a calendar, fill zeros) with a single SQL query using `generate_series` + `LEFT JOIN` + `COALESCE` — fewer round trips, less code, and PostgreSQL picks a merge join over ordered relations. Section 1.8 adds week-over-week `%` change via a CTE that extends the calendar one week back, `lag(dollars) over (partition by extract(isodow from date) order by date)`, and a guarded percentage formula. The chapter's thesis: declarative SQL should produce the exact result set the application needs.

## Actionable rules

1. Prototype ingest: `begin` → staging table → `\copy` → `alter column … type … using …` → `commit`.
2. Sparse time series: generate the calendar in SQL (`generate_series`), `LEFT JOIN` facts, `coalesce(..., 0)` for gaps — don't loop in app code.
3. Month bounds: `date >= $start and date < $start + interval '1 month'` (half-open interval).
4. WoW analytics: extend the calendar for lag context in a CTE; partition `lag()` by ISO day-of-week; filter output to the display window in the outer query.
5. Prefer SQL when the transformation is set-oriented; keep app code for orchestration, not calendar/hash-join emulation.

## Quotes / anchors

> "We replaced 60 lines of Python code with a simple enough SQL query."

> "The Python is doing a Hash Join Nested Loop where PostgreSQL picks a Merge Left Join over two ordered relations."

## Glossary additions

| Term | Definition |
|------|------------|
| Decorated literal | `date :'start'` — typed literal via psql variable |
| Set-returning function | e.g. `generate_series` — produces rows used in FROM |
| Half-open interval | `>= start AND < end` — standard for date ranges |

## Cross-links

- Related: [taop-vol1-ch01-sql-injection-prepared.md](taop-vol1-ch01-sql-injection-prepared.md) — Ch 1.5–1.6
- Pattern: [patterns/window-functions.md](../../patterns/window-functions.md) — `lag()`, CTE pipelines
- Pattern: [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md) — `\copy` / COPY ingest
- Pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md) — fewer round trips, smaller result sets
