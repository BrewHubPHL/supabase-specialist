---
source: "The Art of PostgreSQL, Vol. 1 — Ch 28: Normalization"
topics: [normalization, schema, constraints, foreign-keys]
priority: high
added: 2026-06-14
---

## Summary

Normalization enforces Unix-style modeling discipline: modularity, clarity, separation of policy from mechanism, and folding knowledge into data structures. Normal forms (1NF–3NF and beyond) prevent update anomalies by ensuring each fact lives in one place with proper keys and dependencies. PostgreSQL expresses normalization through PRIMARY KEY, UNIQUE, NOT NULL, FOREIGN KEY, CHECK, DOMAIN, and EXCLUDE constraints. Surrogate keys (`bigserial`) ease referencing but do not replace natural-key uniqueness — combine `id` PK with `UNIQUE (natural columns)` when both ergonomics and integrity matter. PostgreSQL does not auto-index the referencing side of foreign keys; add indexes on FK columns used in joins.

## Actionable rules

1. Split entities so each attribute depends on the key of exactly one table (progress through 1NF → 2NF → 3NF deliberately).
2. Use surrogate PK + UNIQUE on natural business keys when you need easy joins and strong duplicate prevention.
3. Always index foreign key columns that appear in JOIN or ON DELETE/UPDATE paths — Postgres won't create these for you.
4. Prefer CHECK constraints and DOMAIN types to encode business rules at the schema layer, not in application validation alone.
5. Use EXCLUDE constraints (often with GiST) for non-overlapping ranges — e.g. rate validity periods.
6. A schema is good when simple use cases need simple SQL; complexity should remain possible, not default.

## Quotes / anchors

> "Show me your tables, and I won't usually need your flowcharts; they'll be obvious." — Fred Brooks (cited)

> "Simple things should be simple, complex things should be possible." — Alan Kay (cited)

## Glossary additions

| Term | Definition |
|------|------------|
| Surrogate key | Generated identifier (e.g. serial) with no business meaning |
| Exclusion constraint | Generalized uniqueness using custom operators (e.g. range overlap `&&`) |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md)
- Anti-pattern: denormalizing before measurement — see Ch 31 (not yet summarized)
