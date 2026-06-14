---
source: "The Art of PostgreSQL, Vol. 1 — Ch 23: Denormalized Data Types (JSON)"
topics: [jsonb, indexing, schema, gin]
priority: high
added: 2026-06-14
---

## Summary

PostgreSQL offers two JSON types: legacy `json` (text with validation, no `@>` operator) and `jsonb` (binary, pre-processed, full operators and indexing). Always use `jsonb` for new work. Two common use cases: document storage and schema-flexible fields. Pure schemaless-in-one-column designs hide structure from SQL and make queries fragile; the recommended trade-off is static relational columns plus an `extra jsonb` column for unknown or rare fields — promote frequently queried keys into proper columns when they become hot paths. Index with GIN and `jsonb_path_ops` for general `@>` containment queries.

## Actionable rules

1. Use `jsonb`, not `json` — `json` lacks containment operators and indexing support needed for search/filter.
2. Prefer hybrid schemas: typed columns for known fields + `jsonb` for extension/debug/rare data — not a single jsonb document column for the whole entity.
3. When application code queries `extra` on every request, promote those keys to real columns with constraints and indexes.
4. Index jsonb with `CREATE INDEX ... USING gin (col jsonb_path_ops)` when filtering with `@>`.
5. Document jsonb key contracts in migrations/comments — agents and developers cannot infer shape from `jsonb` alone.
6. For Supabase RLS: jsonb paths used in policies need expression indexes if queried at scale (`(preferences->>'org_id')`).

## Quotes / anchors

> "You never really know what you're going to find out in the jsonb columns, so you need to be very careful about your SQL statements."

> "At this point, it's worth promoting parts of the extra field content into proper PostgreSQL attributes in your relational schema."

## Glossary additions

| Term | Definition |
|------|------------|
| `jsonb_path_ops` | GIN operator class optimized for `@>` containment on jsonb |
| Hybrid jsonb schema | Relational columns for stable fields + jsonb for extensibility |

## Cross-links

- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md) — GIN/jsonb indexing
- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md) — `||` merge RPCs
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — promoting jsonb keys to columns
