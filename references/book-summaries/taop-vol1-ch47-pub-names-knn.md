---
source: "The Art of PostgreSQL, Vol. 1 — Ch 47: The Most Popular Pub Names"
topics: [point, gist, knn, osm, elt, copy]
priority: medium
added: 2026-06-14
---

## Summary

OpenStreetMap pub data loads into a simple `(id, pos point, name text)` table via streaming COPY from SAX-parsed XML (ELT: extract, load, transform in SQL). Name popularity uses SQL normalization — strip `The `, unify `And`/`&`, `array_agg(distinct name)` for variant display. k-nearest-neighbor search: `ORDER BY pos <-> point(lon, lat) LIMIT n` uses Euclidean distance on abstract `(x,y)` coordinates — **not** miles on Earth (see Ch 48 `earthdistance`). Without a GiST index, ~28k rows took ~20 ms seq scan; with `create index … using gist(pos)`, same query ~0.125 ms via kNN GiST index scan. **Axis order:** `point(longitude, latitude)` — the book's EXPLAIN example accidentally swaps lat/lon in one query but the load code uses `(lon, lat)` correctly.

## Actionable rules

1. Store geo as `point(lon, lat)` — verify axis order in every query and RPC; document in migration comments.
2. kNN pattern: `order by location <-> point($lon, $lat) limit $n` — requires GiST on the point column.
3. Create GiST index **after** bulk COPY load for faster ingest; analyze before latency-sensitive queries.
4. ELT over ETL: load raw OSM/XML to staging, normalize with SQL (`replace`, `group by`) — keeps parsers thin.
5. `array_agg(distinct name order by name)` + `array_to_string` groups spelling variants for display analytics.
6. Core `point` `<->` is planar distance — use `earthdistance` + `cube` (Ch 48) or PostGIS for miles/meters on Earth.
7. Expose `nearby_pubs(lon, lat, limit)` as RPC — PostgREST doesn't handle `point` ergonomically.
8. Correlated subquery / `LATERAL` kNN works for "nearest city to each pub" — both need GiST on the lookup table.

## Quotes / anchors

> "It would be much better for performance if we could instead evaluate our query constraints using some index search … That's exactly the kind of situation that GiST … kNN GiST support has been designed to solve."

> "The PostgreSQL point datatype … isn't bound to any specific projection of the Earth … the distance operator is the Euclidian distance."

## Glossary additions

| Term | Definition |
|------|------------|
| kNN GiST | Index-accelerated nearest-neighbor via `<->` ordering |
| ELT | Extract, Load, Transform (transform after load in SQL) |
| `<->` operator | Distance operator for point (and other GiST types) |

## Cross-links

- Related pattern: [patterns/geospatial-types.md](../../patterns/geospatial-types.md)
- Miles on Earth: Ch 48 — [patterns/geospatial-types.md](../../patterns/geospatial-types.md) earthdistance section
- Bulk load: [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md)
- Prior geo: [taop-vol1-ch29-geonames-geospatial.md](taop-vol1-ch29-geonames-geospatial.md)
