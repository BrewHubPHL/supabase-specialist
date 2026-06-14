---
source: "The Art of PostgreSQL, Vol. 1 — Ch 23: Denormalized Data Types (Arrays, Composite, Enum)"
topics: [arrays, gin, unnest, composite-types, enum, tags]
priority: high
added: 2026-06-14
---

## Summary

Postgres arrays, composite types, and enums extend SQL without leaving the relational model — but each bypasses normal forms when misused. **Arrays** suit user tags when you mostly use the array as a whole: extract with `regexp_matches` + `array_agg`, index with GIN, query with `@>` containment, explode with `unnest()`. Avoid looping array elements in PL/pgSQL — quadratic cost; use `unnest` + SQL joins instead. **Composite types** (`CREATE TYPE … AS`, `CREATE TABLE … OF`) bundle row shape for advanced APIs. **ENUM** eases MySQL migration; prefer reference table + FK when catalog evolves. JSON/jsonb section overlaps [taop-vol1-ch23-jsonb.md](taop-vol1-ch23-jsonb.md).

## Actionable rules

1. Tags on messages: `hashtags text[]` + `CREATE INDEX … USING gin(hashtags)` + `WHERE hashtags @> ARRAY['#job']`.
2. Discover tag frequency: `SELECT tag, count(*) FROM t, unnest(hashtags) AS tag GROUP BY tag`.
3. Don't replace junction tables with arrays when you filter/join individual elements heavily — use lookup table.
4. Combine array filters with lateral geo join when enriching tagged events ([patterns/geospatial-types.md](../../patterns/geospatial-types.md)).
5. Composite types: use for reusable tuple shapes (e.g. `rate_t` with exclusion on table `OF rate_t`) — rare in app schemas.
6. ENUM vs reference table: ENUM when values are tiny and frozen; reference table when labels/metadata change.

## Quotes / anchors

> "If you see yourself doing that a lot, it might be a good sign that you really needed a lookup table!"

> "PostgreSQL arrays are very powerful, and GIN indexing support makes them efficient to work with."

## Glossary additions

| Term | Definition |
|------|------------|
| `@>` on arrays | Containment — left array contains all elements of right |
| `unnest()` | Expand array to one row per element |
| `CREATE TABLE … OF type` | Table inheriting composite type column layout |

## Cross-links

- Related pattern: [patterns/data-types.md](../../patterns/data-types.md)
- Related: [taop-vol1-ch23-jsonb.md](taop-vol1-ch23-jsonb.md)
- TAOP Ch 46: `intarray` for advanced multi-tag AND queries
