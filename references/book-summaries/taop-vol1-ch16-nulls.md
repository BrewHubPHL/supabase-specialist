---
source: "The Art of PostgreSQL, Vol. 1 — Ch 16: Understanding Nulls"
topics: [null, three-valued-logic, is-distinct-from, coalesce]
priority: high
added: 2026-06-14
---

## Summary

SQL NULL is not Python `None` semantics in comparisons — it introduces **three-valued logic** (true / false / unknown). `NULL = NULL` is unknown, not true; `WHERE col = NULL` matches nothing. Fontaine builds a truth table with `CROSS JOIN` over `(true, false, null)` pairs. Think of NULL as "unknown" rather than "empty slot." **`IS DISTINCT FROM`** / **`IS NOT DISTINCT FROM`** provide equality tests that treat two NULLs as equal — essential for change detection and upsert skip logic. **`COALESCE`** returns the first non-null argument (same-type restriction). **`IS NULL` / `IS NOT NULL`** are the correct filters; avoid `= NULL`. Nullable booleans: `WHERE flag IS TRUE` differs from `WHERE flag = true` (excludes unknown).

## Actionable rules

1. Never `where col = null` — use `col is null` or `col is not null`.
2. Compare nullable values for equality/changes: `(a, b) is distinct from (c, d)`.
3. Default display values: `coalesce(col, 0)` — all args same type.
4. Nullable booleans: `where is_active is true`, not `where is_active = true`.
5. Expect unknown in WHERE: rows where predicate evaluates to NULL are filtered out.

## Quotes / anchors

> "We can think of null as meaning I don't know what this is rather than no value here."

> "Remember to use the is distinct from and is not distinct from operators."

## Glossary additions

| Term | Definition |
|------|------------|
| Three-valued logic | TRUE / FALSE / UNKNOWN — NULL poisons boolean comparisons |
| IS DISTINCT FROM | NULL-safe equality — NULL IS DISTINCT FROM NULL → false |

## Cross-links

- Pattern: [patterns/data-types.md](../../patterns/data-types.md) — booleans and NULL
- Pattern: [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md) — `IS DISTINCT FROM` skip unchanged rows
- Related: [taop-vol1-ch01-factbook-analytics.md](taop-vol1-ch01-factbook-analytics.md) — COALESCE after LEFT JOIN
