# Full-Text & Fuzzy Search (pg_trgm)

**Impact:** MEDIUM  
**Tags:** pg_trgm, search, indexing, supabase-js

Use when building catalog search, autocomplete, or typo-tolerant lookups in Next.js + Supabase — not for exact PK/unique lookups (use btree).

## Enable extension (migration)

```sql
-- supabase/migrations/20260616000000_enable_pg_trgm.sql
-- Requires: postgresql-contrib on self-host (Coolify/Hetzner)

create extension if not exists pg_trgm with schema extensions;
```

Managed Supabase: enable via migration or Dashboard → Database → Extensions — **prefer migration** for git reproducibility (BrewHub sovereignty).

Verify:

```sql
select name, default_version, installed_version
from pg_available_extensions
where name = 'pg_trgm';
```

## Operator cheat sheet (TAOP Ch 45)

| Operator / fn | Use when |
|---------------|----------|
| `col % 'term'` | Whole-string similarity (typo tolerance) |
| `col %> 'word'` | Find word inside longer text (titles, descriptions) |
| `col <-> 'term'` | Distance for ranking (lower = better) |
| `similarity(a, b)` | Explicit score 0–1 |
| `show_trgm('text')` | Debug extracted trigrams |

Default similarity threshold: **0.3** (`pg_trgm.similarity_threshold`).

## Indexed fuzzy search (production shape)

```sql
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  org_id uuid not null
);

-- GiST supports similarity + regex index scans (TAOP benchmark)
create index products_name_trgm_idx
  on public.products using gist (name extensions.gist_trgm_ops);

-- RLS as usual — index does not bypass policies
alter table public.products enable row level security;
```

Suggest/autocomplete query:

```sql
select id, name
from public.products
where name %> 'peas'           -- typo-tolerant word match
  and org_id = $1             -- tenant filter + index on org_id
order by name <-> 'peas'
limit 5;
```

## supabase-js patterns

PostgREST exposes `ilike` and `textSearch` — for `%` / `%>` you need an **RPC** or database view:

```sql
create or replace function public.search_products(
  p_org_id uuid,
  p_query text,
  p_limit int default 10
)
returns table (id uuid, name text, rank real)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select p.id, p.name, p.name <-> p_query as rank
  from public.products p
  where p.org_id = p_org_id
    and p.name %> p_query
  order by p.name <-> p_query
  limit p_limit;
$$;

grant execute on function public.search_products(uuid, text, int) to authenticated;
```

```typescript
const { data } = await supabase.rpc('search_products', {
  p_org_id: orgId,
  p_query: userInput,
  p_limit: 8,
});
```

Resolve `p_org_id` server-side from session — never trust client org scope.

## Tag search with intarray (TAOP Ch 46)

When users need boolean tag algebra (`blues AND r&b NOT acoustic`) on large catalogs, map tags to integer IDs and use the **`intarray`** extension:

```sql
create extension if not exists intarray with schema extensions;

-- MV: entity_id → integer[] of tag rowids; GIN with gin__int_ops
-- Dynamic AND query from user tag names:
with q as (
  select format('(%s)', string_agg(rowid::text, '&'))::extensions.query_int as query
  from public.tags
  where name = any($1::text[])
)
select e.id, e.title
from public.entity_tags et
cross join q
where et.tag_ids @@ q.query;
```

Prefer simpler `text[] @> ARRAY[…]` or junction + `HAVING count(*)` until profiling proves need for `intarray`. Pin extension in migration ([migrations.md](migrations.md)).

## tsvector (document FTS)

For stemming/ranking on prose (not fuzzy SKU/name):

```sql
alter table public.articles add column search tsvector
  generated always as (to_tsvector('english', coalesce(title,'') || ' ' || coalesce(body,''))) stored;

create index articles_search_idx on public.articles using gin (search);

select id, title from public.articles
where search @@ plainto_tsquery('english', $1)
order by ts_rank(search, plainto_tsquery('english', $1)) desc
limit 20;
```

Expose via RPC — PostgREST doesn't surface `@@` ergonomically.

## When NOT to use pg_trgm

| Need | Use instead |
|------|-------------|
| Exact order number / SKU | Btree on dedicated column |
| Prefix autocomplete (`foo*`) | `name like 'foo%'` + btree or `text_pattern_ops` |
| Full document search (stemming, rank) | `tsvector` / `tsquery`, or RUM extension |
| Multi-tag AND/OR/NOT at scale | `intarray` + `query_int` (TAOP Ch 46) |
| JSONB key lookup | GIN `jsonb_path_ops` ([query-optimization.md](query-optimization.md)) |
| UUID lookup | Never `ilike` on UUID ([anti-patterns.md](../anti-patterns.md)) |

## Self-hosted notes

- Debian/Ubuntu Postgres images: install `postgresql-contrib-<major>` in the container/host layer before `CREATE EXTENSION` succeeds.
- Pin extension + index in the same migration PR as the searchable column.
- Document required extensions in migration header comment for Coolify deploy reviews.

## References

- [TAOP Ch 45](../references/book-summaries/taop-vol1-ch45-pg-trgm.md)
- [TAOP Ch 46](../references/book-summaries/taop-vol1-ch46-intarray-tags.md) — intarray tag algebra
- [TAOP Ch 42](../references/book-summaries/taop-vol1-ch42-extensions.md)
- [Postgres pg_trgm docs](https://www.postgresql.org/docs/current/pgtrgm.html)
- [Supabase extensions](https://supabase.com/docs/guides/database/extensions)
