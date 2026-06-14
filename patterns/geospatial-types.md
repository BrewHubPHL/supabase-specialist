# Geospatial Types (Core Postgres)

**Impact:** MEDIUM  
**Tags:** point, gist, knn, lateral, postgis

Core Postgres includes `point`, `line`, `polygon`, etc. For production geo at scale, evaluate **PostGIS** (`geography`/`geometry`) — pin in migrations with fallback docs. This pattern covers built-in `point` + GiST from TAOP Ch 29.

## Storage

```sql
-- Prefer single point over separate lat/lon floats
alter table public.events
  add column location point;

update public.events
set location = point(longitude, latitude)
where longitude is not null and latitude is not null;
```

Postgres `point` is `(x, y)` → `(longitude, latitude)` for maps. **Verify axis order in every query** — `(lon, lat)` not `(lat, lon)`.

## GiST index + distance (kNN)

```sql
create index events_location_gist_idx
  on public.events using gist (location);
```

Enables kNN via `<->` distance operator:

```sql
select id, name, location <-> point(-81.37, 28.55) as dist
from public.places
order by location <-> point(-81.37, 28.55)
limit 5;
```

## Enrich events with nearest place (lateral kNN)

```sql
select e.id,
  round((e.location <-> g.location)::numeric, 3) as dist_km,
  g.name as nearest_place
from public.events e
left join lateral (
  select name, location
  from public.places p
  order by p.location <-> e.location
  limit 1
) g on true
where e.location is not null;
```

Requires GiST index on `places.location`.

**Performance (TAOP Ch 47):** ~28k rows seq scan ~20 ms → GiST kNN index scan ~0.125 ms for `LIMIT 3`. Create GiST **after** bulk COPY when loading open data.

## Planar vs Earth distance

| Need | Tool |
|------|------|
| Relative nearest (same projection) | `point` + `<->` + GiST |
| Miles/km on Earth | `cube` + `earthdistance` — `pos <@> point(lon, lat)` (Ch 48) |
| Production GIS | PostGIS `geography` |

Core `point` `<->` is **Euclidean/planar** — fine for kNN ranking in a local bbox; wrong for absolute mile labels without `earthdistance` or PostGIS.

## SQL-side name normalization (ELT)

After bulk load, normalize in SQL (TAOP Ch 47 pub names):

```sql
select array_to_string(array_agg(distinct name order by name), ', '),
       count(*)
from public.places
group by replace(replace(name, 'The ', ''), 'And', '&')
order by count desc;
```

## Bulk geo load (ELT)

1. `CREATE TABLE raw.*` — load TSV/CSV via `COPY` or pgloader
2. Normalize in SQL (`INSERT … SELECT` with `LEFT JOIN` for incomplete FKs)
3. `point(lon, lat)` in final table
4. Create GiST index after load (faster than maintaining during insert)

## PostGIS upgrade path

When you need SRID, polygons, or meters-accurate distance:

```sql
-- Migration when PostGIS verified on cloud + self-host
create extension if not exists postgis with schema extensions;

alter table public.events
  add column geom geography(point, 4326);

update public.events
set geom = st_setsrid(st_makepoint(longitude, latitude), 4326)::geography
where longitude is not null;
```

Document OS/image dependency for Coolify/Hetzner.

## supabase-js

- Store/load `point` via RPC returning `(lon, lat)` or WKT — PostgREST doesn't expose `point` ergonomically.
- Expose `nearby_places(lat, lon, limit)` as RPC with indexed query.

## earthdistance (contrib)

When mile/km labels matter:

```sql
create extension if not exists cube with schema extensions;
create extension if not exists earthdistance with schema extensions;

select id, name,
  round((pos <@> point(-0.12, 51.516))::numeric, 3) as miles
from public.places
order by pos <-> point(-0.12, 51.516)
limit 10;
```

Requires `cube` before `earthdistance`. Pin both in migrations; verify contrib packages on self-host.

**Pattern (TAOP Ch 48):** rank with `<->`, label with `<@>`:

```sql
select id, name,
  round((pos <@> point($lon, $lat))::numeric, 3) as miles
from public.places
order by pos <-> point($lon, $lat)
limit 10;
```

### Lateral kNN pitfall (Ch 48)

Unbounded outer scan + lateral nearest-city lookup → nested loop (~1.3 s on ~28k rows). Limit outer set first:

```sql
with pubs as (
  select name, pos,
    round((pos <@> point($lon, $lat))::numeric, 3) as miles
  from public.places
  order by pos <-> point($lon, $lat) desc
  limit 5
)
select c.name as city, p.name, p.miles
from pubs p,
lateral (
  select name from public.cities c
  order by c.pos <-> p.pos
  limit 1
) c;
```

### City radius affiliation (Ch 48)

Single OSM city point + mile radius — not real boundaries:

```sql
select c.name, count(*)
from public.cities c,
lateral (
  select 1 from public.places p
  where (p.pos <@> c.pos) < 5
) cp
group by c.name
order by count desc;
```

Use PostGIS when polygon boundaries matter.

## IP → location → nearest POI (TAOP Ch 49)

Requires **ip4r** extension (third-party — verify on target):

```sql
create extension if not exists ip4r with schema extensions;

-- blocks: iprange ip4r, locid — GiST on iprange
-- location: locid pk, city, country, location point

select l.city, l.country, l.location
from geolite.blocks b
join geolite.location l using (locid)
where b.iprange >>= $1::text;  -- e.g. '129.67.242.154'

-- IP → nearest pubs (miles)
select pubs.name,
  round((pubs.pos <@> l.location)::numeric, 3) as miles
from geolite.location l
join geolite.blocks b using (locid)
left join lateral (
  select name, pos from public.places
  order by pos <-> l.location
  limit 10
) pubs on true
where b.iprange >>= $1::text;
```

GiST on `iprange` makes `>>=` sub-ms. Load GeoLite via pgloader — see [batch-ingestion.md](batch-ingestion.md).

## References

- [TAOP Ch 48](../references/book-summaries/taop-vol1-ch48-earthdistance.md) — miles, lateral CTE fix, city radius
- [TAOP Ch 49](../references/book-summaries/taop-vol1-ch49-geolocation-ip4r.md) — ip4r, MaxMind, IP→POI
- [TAOP Ch 47](../references/book-summaries/taop-vol1-ch47-pub-names-knn.md) — kNN GiST, ELT normalization
- [TAOP Ch 29](../references/book-summaries/taop-vol1-ch29-geonames-geospatial.md)
- [joins-relations.md](joins-relations.md) — lateral joins
- [migrations.md](migrations.md) — extension pinning
- [query-optimization.md](query-optimization.md)
