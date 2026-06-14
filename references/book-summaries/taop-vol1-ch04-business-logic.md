---
source: "The Art of PostgreSQL, Vol. 1 — Ch 4: Business Logic"
topics: [rpc, sql, business-logic, stored-procedures]
priority: high
added: 2026-06-14
---

## Summary

Every SQL query embeds business logic: projection (`SELECT` columns), source choice (`FROM`), filters (`WHERE`), and ordering all reflect a use case, not generic data access. Fontaine argues the N+1 application pattern (fetch parent rows, loop, fetch children per row) is both incorrect and wasteful compared to a single join/aggregate query — especially under concurrency where round-trip multiplication hurts scalability. Stored procedures (SQL functions/RPCs) form a **data access API** co-versioned with schema via transactional DDL; prefer `LANGUAGE sql` over PL/pgSQL loops unless procedural control is truly required.

## Actionable rules

1. Define the use case first, then write SQL — you cannot judge whether a query implements business logic without the story it serves.
2. Replace N+1 app loops with one SQL statement when the result set is known upfront → aligns with Supabase RPC patterns for atomic reads.
3. Default stored procedures to `LANGUAGE sql`; use PL/pgSQL only when SQL alone cannot express the workflow.
4. Pass stable keys (`artistid`) into RPCs, not display names — avoids redundant lookups and enables index use.
5. Avoid implementing business logic as row-by-row PL/pgSQL when set-based SQL exists; loops on the server still replicate the app anti-pattern.
6. Treat PostgreSQL as the place for joins, aggregates, and correctness; the app interprets and presents results.

## Quotes / anchors

> "The first solution is both incorrect and inefficient, so it should be avoided. It’s preferable to exercise PostgreSQL’s ability to execute joins rather than play with your network latency."

> "Using them allows the developers to build a data access API in the database server and to maintain it in a transactional way with the database schema."

## Glossary additions

| Term | Definition |
|------|------------|
| Data access API | Server-side functions exposing controlled query surfaces to application code |
| Use case / business case | The user story that determines what belongs in SQL vs application code |

## Cross-links

- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)
- Anti-pattern: N+1 queries and row-by-row PL/pgSQL loops (see [anti-patterns.md](../../anti-patterns.md))
