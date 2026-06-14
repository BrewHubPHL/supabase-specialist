# Query Optimization

**Impact:** MEDIUM–HIGH  
**Tags:** indexes, explain, performance

## Investigation workflow

1. Enable `pg_stat_statements` (Supabase: often pre-enabled on paid tiers; self-host: add extension).
2. Find top offenders by `total_exec_time` or `mean_exec_time`.
3. Run `EXPLAIN (ANALYZE, BUFFERS)` on the exact query shape (including RLS predicates).
4. Fix: index → rewrite → cache → partition (in that order).

## Index selection

| Pattern | Index type |
|---------|------------|
| Equality (`user_id = ?`) | B-tree |
| Range (`created_at > ?`) | B-tree |
| Composite filters | Composite btree — **leading column = most selective** |
| Partial status filters | Partial index `where status = 'pending'` |
| JSONB key lookup | GIN on `jsonb_path_ops` or expression index on `->>` |

```sql
-- Partial index for hot queue
create index orders_pending_idx
  on public.orders (created_at)
  where status = 'pending';
```

## Covering indexes (index-only scans)

```sql
create index orders_user_status_covering_idx
  on public.orders (user_id, status)
  include (total_cents, created_at);
```

## RLS + planner

Policies add implicit `WHERE` clauses. If `EXPLAIN` shows seq scan on a large table, index the column used in `auth.uid() = user_id` comparisons.

## Pagination

- **Offset** (`limit 20 offset 10000`) — degrades on deep pages.
- **Keyset** — `where created_at < $cursor order by created_at desc limit 20` with index on `(created_at desc)`.

See [data-pagination patterns](https://supabase.com/docs/guides/database/pagination).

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
- [anti-patterns.md](../anti-patterns.md) — ilike on UUID, select *
