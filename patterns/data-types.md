# Data Types (Schema Choices)

**Impact:** HIGH  
**Tags:** types, money, uuid, text, jsonb, boolean

Type choices ship in migrations and are costly to change. Prefer Postgres builtins + constraints over app-enforced typing.

## Consistency & domains (TAOP Ch 21)

Postgres types are the **cross-app contract** (admin, API, reporting, third-party tools). Domain validation happens in the database:

```sql
-- Decorated literals fail fast on invalid domains
select date '2010-02-29';  -- ERROR: not a Gregorian date
```

Types bundle input/output formats, functions, **operator dispatch** (`bigint = integer` → `int84eq`), and index support (B-tree, GiST, GIN, …). Extension types (e.g. `ip4r`, `hstore`) register operators and opclasses at `CREATE EXTENSION` time — pin in migrations.

**Practical rule:** enforce business rules with typed columns + `check` constraints, not app-only validation.

## Quick reference (TAOP Ch 22, 33)

| Use | Type | Notes |
|-----|------|-------|
| Primary keys | `uuid` + `gen_random_uuid()` | Prefer over `serial`; no 2³¹ exhaustion |
| Human codes | `text` + `unique` | `order_number`, slugs — indexed for lookup |
| Money | `integer` (cents) or `numeric` | **Never** `float` / `double precision` |
| Timestamps | `timestamptz` | Never bare `timestamp` ([migrations.md](migrations.md)) |
| Status enums (stable, small) | `text` + `check` or `enum` | `enum` harder to evolve — often prefer check + reference table |
| Catalog values (evolving) | Reference table + FK | Normalized; index FK column |
| Flexible extension fields | `jsonb` default `'{}'` | Hybrid schema — promote hot keys ([migrations.md](migrations.md)) |
| Flags | `boolean` | Test with `IS TRUE` / `IS NOT DISTINCT FROM`, not `= true` alone |
| Free text | `text` | Same storage as `varchar(n)` in Postgres; use `check (length …)` if needed |
| Counters (non-money) | `bigint` | Watch overflow on aggregates |
| Geo (core) | `point` + GiST | See [geospatial-types.md](geospatial-types.md); PostGIS when needed |

## Hybrid relational + jsonb (TAOP Ch 33)

**Default:** normalized tables with FKs for entities users relate to (orgs, products, carriers).

**Add jsonb when:** field shape is evolving, rarely queried, or staging import data before promotion.

**Promote when:** a jsonb key appears in every list/filter — migration to typed column + btree index.

Do **not** model the entire entity as one jsonb document ([anti-patterns.md](../anti-patterns.md)).

## Booleans and NULL

Three-valued logic: `NULL = false` is `NULL`, not `true`.

```sql
-- Prefer
where is_active is true
where status is not distinct from 'pending'

-- Avoid for nullable booleans
where is_active = true  -- excludes NULL silently
```

Aggregates: `bool_and()`, `bool_or()`, `count(*) filter (where …)`.

## Numbers & money

```sql
total_cents integer not null check (total_cents >= 0)
-- or
amount numeric(12, 2) not null
```

Never use `real`/`double precision` for currency — rounding surprises.

## Serial pitfalls (TAOP Ch 22)

`serial` expands to `integer` + sequence — wraps at **2,147,483,647**. Prefer `uuid` or `bigserial`.

```sql
-- WRONG for high-volume tables
id serial primary key

-- Prefer
id uuid primary key default gen_random_uuid()
-- or
id bigserial primary key
```

Sequence gaps after `ROLLBACK` are normal — sequences are non-transactional.

## Text & encoding

- Database encoding: **UTF8** — never `SQL_ASCII`.
- Supabase projects default UTF8; self-host verify in `pg_database`.

## UUID vs serial

| | `uuid` | `bigserial` |
|---|--------|-------------|
| Distributed ID gen | Yes | Needs sequence coordination |
| Index size | 16 bytes | 8 bytes |
| Human readable | No | Sequential leaks volume |

Recommended default: `uuid` PK + separate `text` business key.

## Arrays & tags (TAOP Ch 23)

Use `text[]` when tags are read/written as a set and filtered with containment — not as a full relational graph.

```sql
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  hashtags text[] not null default '{}'
);

create index posts_hashtags_gin_idx
  on public.posts using gin (hashtags);

-- Contains all listed tags
select id from public.posts
where org_id = $1 and hashtags @> array['#retail', '#hiring'];

-- Tag popularity
select tag, count(*)
from public.posts, unnest(hashtags) as tag
where org_id = $1
group by tag order by count desc limit 20;
```

Switch to junction table when tags have metadata, heavy per-tag analytics, or many-to-many churn. Advanced multi-tag boolean search at scale: [full-text-search.md](full-text-search.md) (`intarray`).

## Arrays (light denormalization)

Postgres arrays suit small fixed multi-values (tags) when normalized junction is overkill — index with GIN if filtered. Prefer junction table when entries have metadata or high churn. See [TAOP Ch 23 arrays](../references/book-summaries/taop-vol1-ch23-arrays-composite-enum.md).

## References

- [TAOP Ch 21](../references/book-summaries/taop-vol1-ch21-relational-theory.md) — domains, operator dispatch, index opclasses
- [TAOP Ch 22 types](../references/book-summaries/taop-vol1-ch22-postgres-data-types.md) — booleans, serial, encoding
- [TAOP Ch 22 timestamptz](../references/book-summaries/taop-vol1-ch22-timestamptz-ranges.md) — timestamptz, ranges
- [TAOP Ch 23](../references/book-summaries/taop-vol1-ch23-jsonb.md) — jsonb
- [TAOP Ch 33](../references/book-summaries/taop-vol1-ch33-relational-jsonb-strategy.md) — hybrid strategy
- [migrations.md](migrations.md) — table template
