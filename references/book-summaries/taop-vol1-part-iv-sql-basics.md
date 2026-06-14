---
source: "The Art of PostgreSQL, Vol. 1 — Ch 10–13: SQL Toolbox Basics"
topics: [declarative-sql, dml, ddl, tcl, select, projection, select-star]
priority: medium
added: 2026-06-14
---

## Summary

Part IV introduces SQL as a **declarative** language unlike imperative app code. Chapter 11–12 catalog statement classes: DML (`insert`/`update`/`delete`), DDL (`create`/`alter`/`drop`), TCL (`begin`/`commit`/`rollback`), DCL (`grant`/`revoke`), plus Postgres maintenance (`vacuum`, `analyze`) and protocol commands (`prepare`, `explain`, `listen`/`notify`). Chapter 13 focuses on query anatomy: `SELECT` is projection — only fetch columns the client needs. `SELECT *` is acceptable in interactive psql (`table races limit 1`) but harmful in application code: it hides intent, breaks silently when columns change, wastes I/O on TOAST-heavy columns, and defeats code review. Explicit column lists tie SQL diffs to application expectations; missing columns fail at parse time with clear errors.

## Actionable rules

1. Write queries interactively in psql (pieces first), then paste into version-controlled `.sql` / migrations.
2. Classify statements: DML mutates rows, DDL mutates schema, TCL wraps atomic units — know which you're running.
3. Never `select *` in production API/RPC/ORM queries — list columns explicitly.
4. `table name limit n` is fine for REPL exploration only.
5. Projection drives cost: every added column may trigger disk fetch, de-TOAST, and network transfer.

## Quotes / anchors

> "The only reason the server is executing any query is to return a result set where each row presents the list of columns specified in the select clause."

> "Using select * hides the intention of the code."

## Glossary additions

| Term | Definition |
|------|------------|
| Projection | SELECT column list — defines output shape |
| TOAST | Oversized-attribute storage — expensive to fetch unnecessarily |

## Cross-links

- Pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md) — explicit columns, smaller result sets
- Anti-pattern: [anti-patterns.md](../../anti-patterns.md) — select * in application queries
- Related: [taop-vol1-ch07-sql-is-code.md](taop-vol1-ch07-sql-is-code.md) — formatting, VCS, testing SQL
