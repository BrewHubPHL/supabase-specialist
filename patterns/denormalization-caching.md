# Denormalization & Caching in SQL

**Impact:** MEDIUM–HIGH (when measured need exists)  
**Tags:** materialized-views, views, cache, reporting

## Decision order (TAOP Ch 31, 37)

1. **Normalize** schema; index; rewrite queries ([query-optimization.md](query-optimization.md)).
2. **Benchmark** on production-like data (p50, p95, p99) — not ORM guesses.
3. **View** — shared computation, always fresh, no invalidation.
4. **Materialized view** — snapshot cache when read ≫ write and bounded staleness is OK.
5. **Denormalized columns** — last resort; document source of truth + invalidation.

Never skip steps 1–2. Premature denormalization trades data quality for unproven speed.

## Views vs materialized views

| | View | Materialized view |
|---|------|-------------------|
| Freshness | Always current | Stale until `REFRESH` |
| Cost | Paid every query | Paid on refresh + cheap reads |
| Invalidation | None needed | **Required policy** |
| Supabase exposure | Via RPC or limited direct select | Prefer RPC; lock down `cache` schema RLS |

```sql
-- Authoritative definition (always correct)
create view v.season_points as
select year as season, driver, constructor, sum(points) as points
from ... -- complex join/aggregate
group by grouping sets (...);

-- Snapshot cache
create schema if not exists cache;

create materialized view cache.season_points as
select * from v.season_points;

create unique index season_points_season_driver_uq
  on cache.season_points (season, coalesce(driver, ''), coalesce(constructor, ''));
```

**Drift check during incidents:**

```sql
(select * from v.season_points except select * from cache.season_points)
union all
(select * from cache.season_points except select * from v.season_points);
```

## Refresh policies

```sql
-- Blocks SELECT on MV during rebuild — OK for nightly batch
refresh materialized view cache.season_points;

-- Keeps reads alive — requires unique index on MV
refresh materialized view concurrently cache.season_points;
```

| SLA | Policy |
|-----|--------|
| Previous day only | Nightly `pg_cron` refresh |
| ≤ 5 minutes stale | Scheduled refresh every N minutes |
| Event-driven | After batch job / race / ETL — RPC or worker calls refresh |
| Real-time | Avoid MV; use append-only facts + aggregate query or careful design |

Document the policy in migration comments and runbooks. Dashboard-only manual refresh is not sovereign (not reproducible).

### pg_cron example (self-host / Supabase pg_cron enabled)

```sql
select cron.schedule(
  'refresh-season-points',
  '0 3 * * *',
  $$refresh materialized view concurrently cache.season_points$$
);
```

## Schema layout

```
public.*     — authoritative OLTP tables (RLS)
v.*          — views (no extra storage)
cache.*      — materialized views (snapshots)
archive.*    — history jsonb / audit (optional)
```

Grant authenticated users **no** direct access to `cache.*`; expose via `SECURITY INVOKER` RPCs that filter by tenant.

## HyperLogLog sketch cache (TAOP Ch 50)

Lossy distinct counts when raw event logs are too large — marketing/analytics, **not** billing.

```sql
create extension if not exists hll with schema extensions;

-- Buffer: append-only visits (fast INSERT)
create table analytics.visit_buffer (
  id bigint generated always as identity primary key,
  entity_id uuid not null,
  visitor_key text not null,  -- IP, session id, device id
  visited_at timestamptz not null default now()
);

-- Summary: one hll sketch per entity per day (~1.3 KB)
create table analytics.daily_uniques (
  entity_id uuid not null,
  day date not null,
  visitors hll not null,
  primary key (entity_id, day)
);
```

**Drain buffer → merge sketches** (pg_cron / RPC — not per-visit UPDATE):

```sql
create or replace function analytics.merge_visit_buffer(p_batch int default 1000)
returns table (entity_id uuid, day date, uniques bigint)
language sql
security definer
set search_path = public, extensions
as $$
  with drained as (
    delete from analytics.visit_buffer
    where id = any (
      select id from analytics.visit_buffer
      order by visited_at
      for update skip locked
      limit p_batch
    )
    returning entity_id, visited_at::date as day,
      hll_hash_text(visitor_key) as h
  ),
  grouped as (
    select entity_id, day, hll_add_agg(h) as visitors
    from drained
    group by entity_id, day
  )
  insert into analytics.daily_uniques as u (entity_id, day, visitors)
  select entity_id, day, visitors from grouped
  on conflict (entity_id, day) do update
  set visitors = hll_union(u.visitors, excluded.visitors)
  returning entity_id, day, (# u.visitors)::bigint;
$$;
```

**Monthly from daily sketches** — union, don't sum:

```sql
select to_char(day, 'YYYY/MM') as month,
  round(# hll_union_agg(visitors)) as monthly_uniques
from analytics.daily_uniques
group by 1;
```

Verify `hll` extension on Supabase/self-host before migration. See [rpc-atomic-operations.md](rpc-atomic-operations.md) — SKIP LOCKED queue pattern.

## Other denormalization tools (when justified)

| Technique | When |
|-----------|------|
| HLL daily sketch + buffer drain | Approx unique visitors; discard raw logs after merge |
| Pre-computed column + trigger | Derived value from same row only; not hot shared counters |
| `ENUM` vs reference table | Tiny stable catalog; avoids join explosion |
| `jsonb` spare matrix | Many optional attrs, read as whole document |
| Validity `daterange` + exclusion | Historical rates, non-overlapping windows — see [migrations.md](migrations.md) |
| Table partitioning | Row volume, not join cost — loses global PK/FK on parent in PG |

## Anti-patterns

- MV without documented refresh → silent stale dashboards
- `REFRESH` (non-concurrent) on hot path → read outages
- Counter-maintaining triggers instead of MV + scheduled refresh on analytics paths
- `CREATE TABLE AS` one-off cache with no ownership or refresh job

See [anti-patterns.md](../anti-patterns.md).

## References

- [TAOP Ch 50](../references/book-summaries/taop-vol1-ch50-hyperloglog.md) — HLL buffer + union rollups
- [TAOP Ch 31](../references/book-summaries/taop-vol1-ch31-denormalization.md)
- [TAOP Ch 37](../references/book-summaries/taop-vol1-ch37-computing-caching.md)
- [TAOP Ch 38](../references/book-summaries/taop-vol1-ch38-triggers.md) — trigger refresh trade-offs
- [rpc-atomic-operations.md](rpc-atomic-operations.md) — NOTIFY hint + worker refresh pattern
- [migrations.md](migrations.md) — ship MV + indexes in git
