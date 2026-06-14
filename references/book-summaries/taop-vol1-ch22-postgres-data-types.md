---
source: "The Art of PostgreSQL, Vol. 1 — Ch 22: PostgreSQL Data Types (catalog)"
topics: [boolean, text, numeric, serial, uuid, encoding, money, types]
priority: high
added: 2026-06-14
---

## Summary

Postgres ships 70+ catalog types; application work concentrates on booleans (three-valued logic — use `IS TRUE`, `IS NOT DISTINCT FROM`), text (`text` = `varchar` storage; prefer UTF8, never `SQL_ASCII`), integers/`numeric` (never float for money), `serial`/`bigserial` pitfalls (`serial` wraps at 2³¹), UUID (128-bit, extension or `gen_random_uuid()`). Static typing at parse time affects literal coercion. ELT: load messy data, transform with SQL (`regexp_split_to_table`), then normalize. Timestamptz/ranges covered in [taop-vol1-ch22-timestamptz-ranges.md](taop-vol1-ch22-timestamptz-ranges.md).

## Actionable rules

1. Booleans: `WHERE flag IS TRUE` — not `= true` on nullable columns; use `IS NOT DISTINCT FROM` for NULL-safe equality.
2. Aggregates: `bool_and()`, `bool_or()`, `count(*) filter (where …)`.
3. Text: use `text`; `varchar(n)` is length-check only — same on-disk as `text`.
4. Encoding: **UTF8** only; `SQL_ASCII` loses data on migration.
5. Money: `integer` cents or `numeric` — never `real`/`double precision`.
6. PKs: prefer `uuid` + `gen_random_uuid()` over `serial` — `serial` is `integer` and exhausts at ~2.1B; use `bigserial` if sequences required.
7. Sequences are non-transactional by design — gaps after rollback are normal.
8. Type literals: planner picks coercion from context — be explicit (`$1::bigint`) when ambiguous in RPCs.

## Quotes / anchors

> "Being fast and wrong is not an option" — on Unicode text despite sort cost.

> "Never use them to deal with money" — on floating point types.

## Glossary additions

| Term | Definition |
|------|------------|
| Three-valued logic | `true`, `false`, `NULL` — `NULL = false` → `NULL` |
| Pseudo-type serial | Parser expands to sequence + integer/bigint column |
| ELT | Extract, load raw, transform in SQL |

## Cross-links

- Related pattern: [patterns/data-types.md](../../patterns/data-types.md)
- Related: [taop-vol1-ch22-timestamptz-ranges.md](taop-vol1-ch22-timestamptz-ranges.md)
- Related: [taop-vol1-ch23-jsonb.md](taop-vol1-ch23-jsonb.md)
