---
source: "The Art of PostgreSQL, Vol. 1 — Ch 29: Practical Use Case — Geonames"
topics: [geospatial, point, gist, lateral, bulk-load, normalization, elt]
priority: medium
added: 2026-06-14
---

## Summary

GeoNames walkthrough: bulk load raw TSV via `\copy` or pgloader, normalize CSV anti-patterns (comma lists → association tables with `regexp_split_to_table`), use `LEFT JOIN` when FK references may be missing, store coordinates as `point(longitude, latitude)`, index with GiST for kNN (`ORDER BY location <-> ref LIMIT 1`). Lateral subqueries enrich tweet/event locations with nearest admin region. ELT pattern: load raw, transform in SQL, then index.

## Actionable rules

1. Split multi-valued CSV columns into junction tables — don't store comma-separated neighbours/languages in one column.
2. Use `point(lon, lat)` (or PostGIS `geography` when extension available) instead of separate float columns.
3. `CREATE INDEX … USING gist(location)` enables distance operator `<->` and kNN lookups.
4. Nearest-neighbor pattern: `LEFT JOIN LATERAL (SELECT … ORDER BY geom <-> outer.geom LIMIT 1) AS nn ON true`.
5. Normalization inserts with `LEFT JOIN` when source data has nullable/incomplete FK codes.
6. Large imports: prefer `COPY` / pgloader over row-by-row INSERT; wrap in transaction.
7. Self-host: verify contrib/OS packages if using pgloader or extension-backed geo types.

## Quotes / anchors

> "Cleaning up a data set after you've imported it into PostgreSQL makes the difference clear between ETL and ELT."

> "The `<->` operator computes the distance… by using the limit 1 clause we select the nearest known entry."

## Glossary additions

| Term | Definition |
|------|------------|
| kNN / nearest neighbor | GiST-indexed search ordered by distance operator `<->` |
| Lateral lookup | Per-row subquery referencing outer row — common for geo enrichment |
| ELT | Extract, load raw, transform with SQL in-database |

## Cross-links

- Related pattern: [patterns/geospatial-types.md](../../patterns/geospatial-types.md)
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — bulk load, FK indexes
- Anti-pattern: CSV multi-value columns in [anti-patterns.md](../../anti-patterns.md)
