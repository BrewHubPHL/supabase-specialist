---
source: "The Art of PostgreSQL, Vol. 1 — Ch 45: Using Trigrams For Typos"
topics: [pg_trgm, search, fuzzy-match, gin, gist]
priority: high
added: 2026-06-14
---

## Summary

The `pg_trgm` contrib extension splits text into overlapping three-character sequences and compares similarity (0–1). It enables typo-tolerant search where regex/`ILIKE` fail — e.g. `peas` matching `Peace`. Key operators: `%` (similarity), `%>` (word_similarity for substring-in-phrase), `<->` (distance = 1 − similarity). Trigrams are case-insensitive. Default threshold `pg_trgm.similarity_threshold` is 0.3. For performance, index with GiST or GIN: `using gist (col gist_trgm_ops)` or `using gin (col gin_trgm_ops)` — enables index scans for `%`, `%>`, and even `~*` regex on indexed columns.

## Actionable rules

1. Enable via migration: `create extension if not exists pg_trgm with schema extensions;`
2. Use `%>` (`word_similarity`) when searching a word inside longer text (titles, names); use `%` for whole-string similarity.
3. Order autocomplete/suggest results by `<->` distance: `order by title <-> 'search' limit 5`.
4. Index searchable text columns before exposing fuzzy search in Next.js — unindexed `%` scans the table.
5. Prefer GiST `gist_trgm_ops` or GIN `gin_trgm_ops` based on workload; both support similarity and regex index scans in TAOP examples.
6. Do not confuse trigram fuzzy match with prefix search — use btree/`text_pattern_ops` or `LIKE 'foo%'` for prefix; trigrams for typos/substrings.
7. Tune threshold per use case via `set_limit()` / GUC when `%` returns too many/few rows.

## Quotes / anchors

> "Trigrams are computed in a case insensitive way."

> "Our users will not be very happy with no result, and I'm sure they would like to see suggestions of results."

## Glossary additions

| Term | Definition |
|------|------------|
| Trigram | Three-character substring used for fuzzy text comparison |
| `%>` operator | Word similarity — finds a word-like match inside a longer string |
| `<->` operator | Trigram distance (lower = closer match) |

## Cross-links

- Related pattern: [patterns/full-text-search.md](../../patterns/full-text-search.md)
- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md)
- Anti-pattern: leading-wildcard `ilike '%term%'` without pg_trgm index
