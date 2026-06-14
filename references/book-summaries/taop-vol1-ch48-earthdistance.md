---
source: "The Art of PostgreSQL, Vol. 1 — Ch 48: How far is the nearest pub?"
topics: [earthdistance, cube, point, gist, knn, lateral]
priority: medium
added: 2026-06-14
---

## Summary

Chapter 48 extends Ch 47's kNN pub search with **real miles on Earth** via contrib extensions `cube` (dependency) and `earthdistance`. The `<@>` operator returns surface distance in miles; combine with `<->` kNN ordering for nearest-neighbor ranking. Correlated subquery / lateral "nearest city per pub" can degrade to nested-loop seq scans (~1.3 s) — fix by limiting pubs first in a CTE, then lateral city lookup (~60 ms). City affiliation uses a 5-mile radius `(p.pos <@> c.pos) < 5` around OSM city points (a guestimate — PostGIS for real boundaries). Analytics combine lateral subqueries, `<@>` filtering, and Ch 47 name normalization.

## Actionable rules

1. Install order: `create extension cube;` then `create extension earthdistance;` — pin both in migrations.
2. Miles label: `round((pos <@> point(lon, lat))::numeric, 3)` — kNN order still uses `<->` on same `point(lon, lat)`.
3. `<@>` adds little cost when data is in memory — sub-ms for ~28k pubs on laptop.
4. kNN supports `ORDER BY … DESC` for farthest-first queries.
5. **Lateral pitfall:** `from pubnames p, lateral (select … from cities order by c.pos <-> p.pos limit 1)` inside an unbounded pub scan → nested loop × full pub count. **Fix:** CTE with `limit 5` pubs first, then lateral city lookup.
6. City ↔ pub association with single city points: `(p.pos <@> c.pos) < N` miles — document arbitrary radius; use PostGIS polygons when boundaries matter.
7. GiST on both `pubnames.pos` and `cities.pos` — lateral kNN per row still needs index on the inner table.
8. Self-host: verify contrib packages; Supabase managed — confirm `cube`/`earthdistance` in `pg_available_extensions` before shipping.

## Quotes / anchors

> "Adding the computation to get the distance in miles didn't add that much to the query timing, which remains well under a millisecond."

> "It's a good time to hint towards using PostGIS here if your application needs to consider the real world shapes of cities rather than playing guestimates."

## Glossary additions

| Term | Definition |
|------|------------|
| `<@>` (earthdistance) | Great-circle distance in miles between two `point` values |
| `cube` extension | Prerequisite for `earthdistance` contrib module |
| Radius affiliation | Assign entity to city if within N miles of city's single OSM point |

## Cross-links

- Prior chapter: [taop-vol1-ch47-pub-names-knn.md](taop-vol1-ch47-pub-names-knn.md)
- Related pattern: [patterns/geospatial-types.md](../../patterns/geospatial-types.md)
- Lateral joins: [patterns/joins-relations.md](../../patterns/joins-relations.md)
- Anti-pattern: nested-loop lateral — [anti-patterns.md](../../anti-patterns.md)
