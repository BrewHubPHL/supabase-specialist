---
source: "The Art of PostgreSQL, Vol. 1 — Ch 22: Date/Time & Ranges (§22.9, §22.13)"
topics: [timestamptz, ranges, exclusion-constraints, schema]
priority: high
added: 2026-06-14
---

## Summary

Always use **`timestamptz`**, not `timestamp without time zone` — same 8-byte storage; values stored in UTC and rendered in session `TimeZone`. Never rely on implicit session timezone in application logic; set explicitly in migrations/tests. **Range types** (`daterange`, `tstzrange`, `numrange`) encode lower/upper bounds in one column. **Exclusion constraints** with GiST (`exclude using gist (col with =, range with &&)`) prevent overlapping ranges per key — e.g. non-overlapping rate validity periods. Requires `btree_gist` extension for scalar + range exclusion combos.

## Actionable rules

1. Default all event timestamps to `timestamptz not null default now()` — never bare `timestamp`.
2. Store business validity windows as `daterange`/`tstzrange` with `'[)'` bounds (inclusive start, exclusive end) when appropriate.
3. Prevent overlapping bookings/rates with `EXCLUDE USING gist` — needs `create extension btree_gist` (pin in migration).
4. Application displays local time; database stores UTC — convert at UI layer, not by stripping timezone.
5. Range overlap test: `where validity && daterange($1, $2, '[)')` — index with GiST on range column.
6. Self-host: ensure `btree_gist` in extension migration alongside exclusion DDL.

## Quotes / anchors

> "The answer is simple: always use timestamps WITH time zones."

> "Exclude any tuple where the currency is = to an existing currency AND where the validity is overlapping."

## Glossary additions

| Term | Definition |
|------|------------|
| `timestamptz` | Timestamp with time zone — stored as UTC internally |
| Exclusion constraint | Generalized UNIQUE preventing overlapping ranges per key |
| `&&` on ranges | Overlap operator for range types |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — timestamptz defaults, exclusion DDL
- Prior chapter: [taop-vol1-ch28-normalization.md](taop-vol1-ch28-normalization.md) — exclusion constraints intro
