# Window Functions

**Impact:** MEDIUM  
**Tags:** analytics, ranking, sql, rpc

## When to use

Use window functions when **each output row** needs a value derived from sibling rows in the same result set — without collapsing rows like `GROUP BY`.

| Use case | Functions |
|----------|-----------|
| Rank within tenant/category | `row_number()`, `rank()`, `dense_rank()` + `PARTITION BY` |
| Running total / share of whole | `sum() OVER (ORDER BY …)`, `x / sum(x) OVER ()` |
| Previous/next row | `lag()`, `lead()` |
| Bucketing | `ntile(n) OVER (…)` |
| Dedup (keep latest per key) | `row_number() OVER (PARTITION BY key ORDER BY ts DESC) = 1` in outer query |

**Not for:** deep list paging — use [pagination.md](pagination.md) keyset cursors instead.

## Frame semantics (TAOP Ch 17)

```sql
-- Default with ORDER BY: rows from start of partition through current row
select x, array_agg(x) over (order by x)
from generate_series(1, 3) as t(x);
-- 1 → {1}, 2 → {1,2}, 3 → {1,2,3}

-- Entire partition (no ORDER BY in frame)
select x, sum(x) over () as total, x::float / sum(x) over () as share
from generate_series(1, 3) as t(x);
```

Window evaluation runs **after** `WHERE`. To rank rows you later filter out, use a subquery/CTE:

```sql
with ranked as (
  select *,
    row_number() over (partition by org_id order by created_at desc) as rn
  from public.orders
  where status = 'paid'
)
select * from ranked where rn = 1;  -- latest paid order per org
```

## Multi-tenant dashboard RPC

```sql
create or replace function public.leaderboard(p_org_id uuid, p_limit int default 20)
returns table (user_id uuid, total_cents bigint, rank bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select
    o.user_id,
    sum(o.total_cents)::bigint as total_cents,
    rank() over (order by sum(o.total_cents) desc) as rank
  from public.orders o
  where o.org_id = p_org_id
    and o.status = 'paid'
  group by o.user_id
  order by total_cents desc
  limit p_limit;
$$;
```

Expose via `.rpc('leaderboard', { p_org_id })` — keeps window logic server-side and RLS-scoped.

## Named window (DRY)

```sql
select
  driver,
  position,
  format('%s / %s',
    row_number() over w,
    count(*) over w
  ) as pos_in_team
from results
window w as (partition by constructor_id order by position nulls last);
```

## Performance

- Index `(partition_columns, order_columns)` when the underlying scan is large.
- Window over full table without selective `WHERE` → expensive sort; filter first in CTE.
- Prefer one RPC with windows over N round-trips computing ranks in application code.

## References

- [TAOP Ch 17](../references/book-summaries/taop-vol1-ch17-window-functions.md)
- [query-optimization.md](query-optimization.md) — indexes for sort/partition columns
- [rpc-atomic-operations.md](rpc-atomic-operations.md) — expose analytics as RPCs
