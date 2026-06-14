---
source: "The Art of PostgreSQL, Vol. 1 — Ch 6: The SQL REPL — An Interactive Setup"
topics: [psql, repl, transactions, reporting, developer-workflow]
priority: medium
added: 2026-06-14
---

## Summary

Chapter 6 argues that expert Postgres users live in **psql**, not GUI query editors. SQL is written iteratively in a REPL — start simple, refine toward the full solution. Fontaine documents a production-grade `~/.psqlrc`: prompt shows open transactions (`*`), `\x auto` for wide rows, `\pset null '¤'`, unicode borders, `ON_ERROR_STOP on`, and **`ON_ERROR_ROLLBACK interactive`** so a failed statement in a transaction rolls back to an implicit savepoint instead of aborting the whole block. For batch reports, use `--no-psqlrc`, `-Pformat=html`, connection URIs matching app strings, and `:name` / `:'name'` variable injection — without interactive rollback.

## Actionable rules

1. Default interactive `.psqlrc`: `ON_ERROR_STOP on`, `ON_ERROR_ROLLBACK interactive`, `\x auto`, visible nulls.
2. Type `begin` before mutating data; watch prompt `*` — no star means autocommit mode.
3. Interactive exploration: `\i file.sql`, `\df`, `\d+ table`, `\h select`, readline history.
4. Reporting scripts: `psql --no-psqlrc --tuples-only -Pformat=html -f report.sql` — do **not** use interactive rollback.
5. Match app connection strings in psql (`postgresql://…`) for faithful local debugging.

## Quotes / anchors

> "Most PostgreSQL advanced users and experts don't even think about it and use psql."

> "The process to follow to get to a complete and efficient SQL query is the same as when writing code: iterating from a very simple angle towards a full solution."

## Glossary additions

| Term | Definition |
|------|------------|
| ON_ERROR_ROLLBACK interactive | Implicit SAVEPOINT per statement; failed stmt rolls back alone |
| Decorated variable | `:'name'` — quoted literal injection in psql scripts |

## Cross-links

- Pattern: [patterns/migrations.md](../../patterns/migrations.md) — psql workflow, sandbox `begin/rollback`
- Related: [taop-vol1-ch07-sql-is-code.md](taop-vol1-ch07-sql-is-code.md) — SQL as maintained code
- Related: [taop-vol1-ch27-schema-design-tooling.md](taop-vol1-ch27-schema-design-tooling.md) — acceptance queries in psql
