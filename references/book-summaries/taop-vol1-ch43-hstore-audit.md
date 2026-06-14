---
source: "The Art of PostgreSQL, Vol. 1 — Ch 43: Auditing Changes with hstore"
topics: [hstore, triggers, audit, migrations]
priority: medium
added: 2026-06-14
---

## Summary

The `hstore` extension stores key/value pairs as text. For change auditing, an `AFTER UPDATE` trigger inserts `hstore(OLD)` and `hstore(NEW)` into a generic audit table. The `-` operator yields only changed keys (`after - before`), making diffs readable without per-column trigger code. A reusable audit table adds `schema_name` / `table_name` from `TG_TABLE_SCHEMA` / `TG_TABLE_NAME`. `populate_record(NULL::target_row, before_hstore)` casts hstore back to typed columns for reporting (e.g. name changes). hstore remains useful alongside jsonb because record round-trip and the difference operator have no jsonb equivalent.

## Actionable rules

1. Enable `hstore` in migrations (`create extension if not exists hstore with schema extensions`) — not dashboard-only.
2. Generic audit schema: `change_date timestamptz`, optional `schema_name`/`table_name`, `before hstore`, `after hstore`.
3. Diff query: `select (before->'id')::uuid as id, after - before as diff from audit …`.
4. Reporting on old values: `populate_record(null::public.artists, before) as before_row` — join on PK extracted from hstore.
5. Same trigger function can attach to multiple tables when audit columns are generic — add table identity columns.
6. Pair with MoMA-style batch updates (Ch 40) to audit catalog refreshes — test with `begin`/`rollback` first.
7. hstore values are text — cast when comparing to typed columns; consider jsonb audit if you need nested structures.
8. Audit tables grow unbounded — plan retention, partitioning, or async export; don't fire audit triggers on hot high-write paths without strategy.

## Quotes / anchors

> "The representation of the row is recorded using the hstore format, which is very flexible and could be used to track more than one table definition."

> "The ability to cast from and to a record is unique to this extension, and its difference operator has no equivalent in the JSON feature set."

## Glossary additions

| Term | Definition |
|------|------------|
| hstore `-` operator | Removes matching pairs from left operand; changed keys remain |
| `populate_record` | Reconstructs a composite/row type from hstore keys |
| Generic audit trigger | Single trigger function writing OLD/NEW hstore for any table |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — hstore audit migration
- Prior chapter: [taop-vol1-ch40-batch-update-moma.md](taop-vol1-ch40-batch-update-moma.md)
- Triggers caution: [taop-vol1-ch38-triggers.md](taop-vol1-ch38-triggers.md)
- Anti-pattern: [anti-patterns.md](../../anti-patterns.md) — unbounded audit without retention
