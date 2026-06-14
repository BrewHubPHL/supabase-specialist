---
source: "The Art of PostgreSQL, Vol. 1 — Ch 30: Modelization Anti-Patterns"
topics: [schema, eav, anti-patterns, uuid]
priority: high
added: 2026-06-14
---

## Summary

Fontaine catalogs schema designs that look flexible but destroy queryability and integrity. The Entity-Attribute-Value (EAV) pattern — `(entity, parameter, value)` rows — makes typos in parameter names undetectable, forces text-typed values, requires one join per parameter in SQL, and pushes parameter names into data instead of columns. Multiple values crammed into one column and UUID misuse (when sequential or natural keys suffice) are similarly called out. These patterns trade short-term schema flexibility for long-term SQL complexity — the opposite of what a Postgres-first Supabase app needs.

## Actionable rules

1. Reject EAV for configuration that has a known, finite parameter set — use typed columns or JSONB with CHECK/validation, not free-text `(entity, parameter, value)` rows.
2. Never store multiple scalar values in one column (CSV in text) — violates 1NF and blocks constraint enforcement.
3. Use UUIDs when global uniqueness or opaque IDs are required; do not default to UUID PKs when integer/BIGSERIAL or natural keys perform better.
4. If a query needs N joins to the same params table for N settings, the model is wrong — redesign columns or use structured JSONB with schema validation.
5. Typos in EAV parameter names create silent new rows — constraints cannot catch free-text entity/parameter fields.

## Quotes / anchors

> "The model makes it very easy to add things to it, and very difficult to make sense of the accumulated data, or to use them effectively in SQL, making it an anti-pattern."

## Glossary additions

| Term | Definition |
|------|------------|
| EAV (Entity-Attribute-Value) | Generic key-value-per-row schema anti-pattern for structured config |
| Multiple values per column | 1NF violation storing lists in scalar columns |

## Cross-links

- Anti-pattern: [anti-patterns.md](../../anti-patterns.md) — promote EAV and UUID-overuse entries when adopted
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md)
