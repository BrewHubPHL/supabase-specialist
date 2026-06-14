---
source: "The Art of PostgreSQL, Vol. 1 — Ch 25: Interview with Grégoire Hubert"
topics: [orm, pomm, sql-layering, jsonb, normalization]
priority: medium
added: 2026-06-14
---

## Summary

Grégoire Hubert (POMM, PHP) separates layers: **PHP for control flow**, **SQL for set-oriented data computation** — business workflow vs data shaping. Normal forms guarantee consistency over time; tables are **type definitions**, not spreadsheets. JSON/XML in Postgres handles extensible application-oriented blobs (translations, addresses) the DB shouldn't fully constrain — hybrid with relational core. Anti–Active Record: entities should be **database-ignorant** flexible objects; queries live in model classes returning iterators from efficient SQL projections, not nested loops from entities. SQL files with field-list placeholders integrate cleanly with Pomm — same spirit as YeSQL/migrations.

## Actionable rules

1. Put **data computation** in SQL; put **control flow** (if/loop, HTTP, UI) in application code — don't duplicate aggregations in app loops.
2. Relational constraints (FK, checks, normal forms) beat schemaless for business-critical consistency.
3. Use jsonb for **application-shaped optional structures** — not as a substitute for entities users query/filter on every request.
4. Avoid Active Record pattern for Postgres-heavy apps — fat entities that hide SQL lead to N+1 and wrong abstractions.
5. Custom query methods per use case + shared projection — mirrors Supabase RPC per workflow + typed selects.
6. Reluctance toward stored procedures for business workflow — prefer SQL functions/RPC for data, app for orchestration (aligns with the RPC-for-data pattern).

## Quotes / anchors

> "SQL is a set-oriented declarative programming language and is perfect for data computing."

> "Tables are type definitions. With that approach in mind, interactions between tuples can easily be addressed."

> "This is the complete opposite of the Active Record design pattern."

## Glossary additions

| Term | Definition |
|------|------------|
| Impedance mismatch | OO object graphs vs relational tuples — ORM tries to bridge, often poorly |
| POMM | PHP Object Model Manager — SQL-first Postgres integration |
| Application-oriented structure | Complex nested data (i18n labels) suited to jsonb, not 30 nullable columns |

## Cross-links

- Related pattern: [patterns/data-types.md](../../patterns/data-types.md) — hybrid jsonb
- ORM vs DB: [taop-vol1-ch26-orm-data-modeling.md](taop-vol1-ch26-orm-data-modeling.md)
- [patterns/query-optimization.md](../../patterns/query-optimization.md) — SQL in repo
