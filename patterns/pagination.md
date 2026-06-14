# Keyset Pagination

**Impact:** MEDIUM–HIGH  
**Tags:** pagination, keyset, supabase-js, nextjs

Avoid `OFFSET` and Supabase `.range(from, to)` for deep pages — cost grows with page depth (TAOP Ch 14.4).

## Why OFFSET fails

```sql
-- BAD: reads and discards 10,000 rows to return 20
select * from orders
order by created_at desc
offset 10000 limit 20;
```

PostgREST equivalent: `.range(10000, 10019)` — same problem.

## Keyset (seek) pattern

Use the **last row seen** from the previous page as the cursor.

```sql
-- First page
select id, created_at, status
from public.orders
where org_id = $1
order by created_at desc, id desc
limit 20;

-- Next page (cursor = last row's created_at + id)
select id, created_at, status
from public.orders
where org_id = $1
  and (created_at, id) < ($cursor_ts, $cursor_id)
order by created_at desc, id desc
limit 20;
```

Multi-column sort — TAOP uses `row()`:

```sql
where row(lap, position) > (1, 3)
order by lap, position
fetch first 3 rows only;
```

## Index requirement

```sql
create index orders_org_created_id_idx
  on public.orders (org_id, created_at desc, id desc);
```

Without this index, keyset still beats OFFSET but may seq scan.

## supabase-js / PostgREST

PostgREST has no native keyset — use an RPC:

```sql
create or replace function public.list_orders(
  p_org_id uuid,
  p_cursor_ts timestamptz default null,
  p_cursor_id uuid default null,
  p_limit int default 20
)
returns setof public.orders
language sql
stable
security invoker
set search_path = public
as $$
  select *
  from public.orders o
  where o.org_id = p_org_id
    and (
      p_cursor_ts is null
      or (o.created_at, o.id) < (p_cursor_ts, p_cursor_id)
    )
  order by o.created_at desc, o.id desc
  limit p_limit;
$$;
```

```typescript
const { data } = await supabase.rpc('list_orders', {
  p_org_id: orgId,
  p_cursor_ts: lastRow?.created_at ?? null,
  p_cursor_id: lastRow?.id ?? null,
  p_limit: 20,
});
```

Resolve `p_org_id` server-side from session/JWT.

## Next.js infinite scroll

1. First fetch: null cursors.
2. Append results; keep `lastRow = data[data.length - 1]`.
3. Next fetch: pass `lastRow.created_at` + `lastRow.id`.
4. Stop when `data.length < limit`.

## Rules

| Do | Don't |
|----|-------|
| Stable sort + PK tie-breaker | Sort by mutable column only |
| Indexed `(filter_cols, sort_cols)` | `.range()` for page 500 |
| RPC for keyset in Supabase | Offset math in client loops |

## References

- [TAOP Ch 14.4](../references/book-summaries/taop-vol1-ch14-keyset-pagination.md)
- [Markus Winand — Paging Through Results](https://use-the-index-luke.com/no-offset)
- [Supabase pagination](https://supabase.com/docs/guides/database/pagination)
- [anti-patterns.md](../anti-patterns.md) — OFFSET anti-pattern
