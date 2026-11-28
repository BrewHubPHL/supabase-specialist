# Query Optimization

**Impact:** MEDIUM–HIGH  
**Tags:** indexes, explain, performance, jsonb

## Investigation workflow

**Mindset (TAOP Ch 19 — Markus Winand):** SQL is declarative — describe the result set clearly first; don't guess join algorithms imperatively. Tune after `EXPLAIN (ANALYZE, BUFFERS)`.

1. Enable `pg_stat_statements` (Supabase: enabled by default on projects per its "Inspect the database" guide — if missing, `create extension pg_stat_statements with schema extensions`; self-host: add it to `shared_preload_libraries` and run `CREATE EXTENSION`).
2. Find top offenders by `total_exec_time` or `mean_exec_time`.
3. Run `EXPLAIN (ANALYZE, BUFFERS)` on the exact query shape (including RLS predicates).
4. Fix: index → rewrite → cache → partition (in that order).

## Index selection

**Type ↔ index mental model (TAOP Ch 21):** each access method (B-tree, GiST, GIN, SP-GiST, BRIN) supports specific **operators** via operator classes. Extension types (point kNN, ip4r ranges, jsonb `@>`, trgm `%`) need the matching index type — not every operator is B-tree indexable.

| Pattern | Index type |
|---------|------------|
| Equality (`user_id = ?`) | B-tree |
| Range (`created_at > ?`) | B-tree |
| Composite filters | Composite btree — **leading column = most selective** |
| Partial status filters | Partial index `where status = 'pending'` |
| JSONB key lookup | GIN on `jsonb_path_ops` or expression index on `->>` |
| kNN geo (`order by point <-> …`) | GiST on `point` / PostGIS geography |
| IP range containment (`>>=`) | GiST on `ip4r` or `inet` opclass |

```sql
-- Partial index for hot queue
create index orders_pending_idx
  on public.orders (created_at)
  where status = 'pending';
```

## JSONB indexing (TAOP Ch 23)

Use **`jsonb`**, not legacy `json` — only `jsonb` supports `@>` containment and GIN indexes.

**Hybrid schema (preferred):** typed columns for stable fields + `metadata jsonb` for rare/extension data. When queries hit jsonb keys on every request, promote those keys to real columns (see [migrations.md](migrations.md)).

```sql
-- General-purpose containment index (@> operator)
create index orders_metadata_gin_idx
  on public.orders using gin (metadata jsonb_path_ops);

-- Hot path on a single key — expression index often beats GIN
create index orders_org_id_idx
  on public.orders ((metadata->>'org_id'))
  where metadata ? 'org_id';
```

**RLS note:** policies that filter on `jsonb` paths need the same indexing discipline as scalar columns — seq scans on jsonb extractions hurt at scale.

## Covering indexes (index-only scans)

```sql
create index orders_user_status_covering_idx
  on public.orders (user_id, status)
  include (total_cents, created_at);
```

## RLS + planner

Policies add implicit `WHERE` clauses. If `EXPLAIN` shows seq scan on a large table, index the column used in `user_id = (select auth.uid())` comparisons. Write the call wrapped in `(select …)` so it runs once per statement (an InitPlan) instead of once per row; Supabase's performance advisor flags the bare form (`auth_rls_initplan`). See [rls-policies.md](rls-policies.md).

## Pagination

See [pagination.md](pagination.md) for keyset cursors, RPC patterns, and Supabase `.range()` alternatives (TAOP Ch 14.4).

Quick rule: **never deep OFFSET** — use `(created_at, id)` seek pagination with a matching index.

## Aggregates & regression (TAOP Ch 15)

```sql
-- Conditional count in one scan
count(*) filter (where status = 'paid')

-- Multiple groupings without UNION ALL subqueries
group by grouping sets ((org_id, day), (org_id))

-- Query regression: zero rows = match
(select … from fixture) except (select … from new_query)
```

Nested aggregates fail at parse time — use a CTE stage instead. See [taop-vol1-ch15-aggregates-grouping-sets.md](../references/book-summaries/taop-vol1-ch15-aggregates-grouping-sets.md).

## Caching layer

Postgres is fast; still cache:

- Read-heavy catalog data (menu, config) at CDN/edge with short TTL
- Never cache per-user order state without invalidation hooks

## Common fixes

```sql
-- Before: seq scan
select * from orders where order_number = 'A-1042';

-- After: dedicated column + unique index (already on order_number in migrations.md)
```

## References

- [Postgres EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [TAOP Ch 23](../references/book-summaries/taop-vol1-ch23-jsonb.md) — jsonb vs json, hybrid schemas
- [TAOP Ch 19](../references/book-summaries/taop-vol1-ch19-markus-winand-interview.md) — declarative SQL, clarity before tuning
- [TAOP Ch 8](../references/book-summaries/taop-vol1-ch08-indexing-strategy.md) — access methods, index maintenance cost
- [TAOP Ch 15](../references/book-summaries/taop-vol1-ch15-aggregates-grouping-sets.md) — FILTER, grouping sets, EXCEPT tests
- [TAOP Ch 13](../references/book-summaries/taop-vol1-part-iv-sql-basics.md) — explicit projection, no select *
- [pagination.md](pagination.md) — keyset pagination
- [window-functions.md](window-functions.md) — analytics ranking, running totals (TAOP Ch 17)
