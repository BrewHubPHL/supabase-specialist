---
source: "The Art of PostgreSQL, Vol. 1 — Ch 46: Denormalizing Tags with intarray"
topics: [intarray, tags, gin, materialized-view, query_int, search]
priority: medium
added: 2026-06-14
---

## Summary

Multi-tag AND queries on junction tables get awkward; the **`intarray`** extension maps tag strings to integer IDs, stores `integer[]` per track, indexes with GIN (`gin__int_ops`), and searches via **`query_int`** (`3 & 739` = must contain both tag IDs) and `tags @@ query`. Build dynamic queries with `format('(%s)', string_agg(rowid::text, '&'))::query_int`. Cache tag arrays in materialized view refreshed after tag changes. Sub-10ms searches at ~34k tracks. Niche vs `text[]` + GIN `@>` or normalized junction + `GROUP BY HAVING count`.

## Actionable rules

1. Pin extension: `create extension if not exists intarray with schema extensions;`
2. Normalize tags to `tags(rowid, tag)` + `tid_tag(tid, tag)` → MV `array_agg(rowid)` per entity.
3. Index MV: `CREATE INDEX … USING gin(tags gin__int_ops);`
4. AND search: build `query_int` with `&`, OR with `|`, NOT with `!`.
5. Query: `FROM track_tags JOIN (SELECT …::query_int AS query) t ON tags @@ t.query`
6. Prefer simpler paths first: `text[] @> ARRAY['a','b']` or junction table — adopt intarray when AND/OR/NOT tag algebra needs index speed at scale.
7. Self-host: verify `intarray` in contrib package on Coolify image.

## Quotes / anchors

> "Using 10ms to search your tags database leaves you with enough time on the frontend."

> "The intarray extension provides a powerful query specialized language with direct index support."

## Glossary additions

| Term | Definition |
|------|------------|
| query_int | intarray query DSL: integers combined with `&`, `\|`, `!` |
| `@@` | intarray match operator against `query_int` |
| gin__int_ops | GIN operator class for intarray columns |

## Cross-links

- Related pattern: [patterns/full-text-search.md](../../patterns/full-text-search.md)
- Related pattern: [patterns/denormalization-caching.md](../../patterns/denormalization-caching.md) — MV cache
- [TAOP Ch 23 arrays](../references/book-summaries/taop-vol1-ch23-arrays-composite-enum.md)
