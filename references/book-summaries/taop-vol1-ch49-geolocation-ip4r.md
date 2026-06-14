---
source: "The Art of PostgreSQL, Vol. 1 — Ch 49: Geolocation with PostgreSQL"
topics: [ip4r, gist, pgloader, geolite, lateral, knn]
priority: medium
added: 2026-06-14
---

## Summary

Fontaine geolocates IPs and finds nearest pubs in one SQL query using **ip4r** (RhodiumToad extension). MaxMind GeoLite loads via pgloader `LOAD ARCHIVE` from zip: CSV → `geolite.location` (city metadata + `point(lon,lat)`) and `geolite.blocks` (`iprange ip4r`, `locid`) with GiST on `iprange`. pgloader transforms lat/lon to `point`, integer start/end IPs to `ip-range` → `ip4r`, drops indexes during load, rebuilds in parallel (~3M rows in ~2.5 min). Lookup: `where iprange >>= '91.121.37.122'` (contains) — sub-ms with GiST. Full pipeline: IP → blocks → location → lateral kNN on pubs (`order by pos <-> l.location limit 10`) with `<@>` miles/meters — ~1–6 ms production-viable.

## Actionable rules

1. Schema: `blocks(iprange ip4r, locid)` + GiST index; `location(locid pk, city, country, location point, …)`.
2. Range lookup operator: `>>=` ("contains IP in range") — must match GiST opclass for `ip4r`.
3. pgloader `LOAD ARCHIVE` + `FILENAME MATCHING` handles versioned zip directory names — re-run on GeoLite refresh.
4. Transform in pgloader: `location point using (format nil "(~a,~a)" longitude latitude)` and `iprange ip4r using (ip-range startIpNum endIpNum)`.
5. `drop indexes` during bulk load; recreate after COPY — same pattern as Ch 44 Last.fm.
6. Join path: `blocks join location using (locid) where iprange >>= $ip`.
7. Nearest POI: `left join lateral (select … from pois order by pos <-> l.location limit 10) pubs on true`.
8. **ip4r vs inet/cidr:** ip4r targets range containment queries (`column >>= param`) with GiST; builtin types lack efficient reverse lookup (Ch 42).
9. Verify extension on target host before migration — `ip4r` is third-party; not default on all Supabase tiers.
10. GeoLite licensing/terms change over time — document data source and refresh cadence in runbooks, not secrets in git.

## Quotes / anchors

> "With query timing between 1ms and 6ms, it is possible to use this technique in production, serving users requests directly from the live query!"

> "The operator >>= reads as contains and is the one we're going to use here."

## Glossary additions

| Term | Definition |
|------|------------|
| `ip4r` | Extension type for IPv4/v6 ranges optimized for GiST containment |
| `>>=` | ip4r "contains address" operator (range contains IP) |
| GeoLite blocks | MaxMind IP range → location id mapping table |

## Cross-links

- Related pattern: [patterns/geospatial-types.md](../../patterns/geospatial-types.md), [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md)
- Operator opclasses: [taop-vol1-ch21-relational-theory.md](taop-vol1-ch21-relational-theory.md)
- Extensions overview: [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md)
