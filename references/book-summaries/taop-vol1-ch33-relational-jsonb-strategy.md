---
source: "The Art of PostgreSQL, Vol. 1 — Ch 33: Interview with Álvaro Hernández Tortosa"
topics: [jsonb, relational-model, schema-design, torodb, hybrid-schema]
priority: high
added: 2026-06-14
---

## Summary

Álvaro Hernández (ToroDB) argues relational constraints still win for most business data: "schema-less" stores still require schema design (embed vs reference vs app-level joins), with fewer options than SQL. Analytics on unstructured documents is 1–2 orders of magnitude slower than relational structure. PostgreSQL hybrid: normalized core tables + `jsonb` for evolving/dynamic fields until shape stabilizes, then promote columns via migration. JSONB combines with structured data in one query — "best of both worlds."

## Actionable rules

1. Default to normalized relational schema with FKs and constraints — not document-first modeling.
2. Use `jsonb` for genuinely dynamic/evolving attributes, not as a substitute for known structure.
3. Plan promotion path: jsonb field → typed column + index when queries stabilize (see migrations.md).
4. Don't choose MongoDB/noSQL for analytics performance — relational + SQL window functions/joins outperform.
5. "Dynamic schema" suits flat or temporary staging data; normalize into Postgres when relations appear (carriers, airports, orgs).
6. Arrays/composite types/jsonb are Postgres-native denormalization options — still require invalidation discipline (Ch 31).

## Quotes / anchors

> "The benefits of a normalized, relational schema design for the core parts… and add as needed jsonb columns for less structured, more dynamic, changing data, until you can understand its shape and finally migrate to a relational schema."

> "Queries that take hours in NoSQL may take just a few seconds in relational."

## Glossary additions

| Term | Definition |
|------|------------|
| Dynamic schema | Evolving document shape — still needs design at scale |
| Hybrid schema | Typed relational core + jsonb extension fields |
| Schema promotion | Migrating hot jsonb keys to first-class columns |

## Cross-links

- Related pattern: [patterns/data-types.md](../../patterns/data-types.md)
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — hybrid jsonb, promotion
- Anti-pattern: schemaless jsonb table in [anti-patterns.md](../../anti-patterns.md)
