# Joins & Relations

**Impact:** MEDIUM–HIGH  
**Tags:** sql, joins, lateral, explain

## Mental model (TAOP Ch 18)

Every `FROM` clause produces a **relation** — a typed bag of rows. Joins combine two relations into a third. The planner may reorder operations; write clear SQL and validate with `EXPLAIN (ANALYZE)`.

```
table/view/subquery/CTE  →  relation
relation JOIN relation   →  relation
→ WHERE → GROUP BY → windows → SELECT
```

## Join types

| Join | Keeps | When |
|------|-------|------|
| `INNER JOIN` | Rows matching join condition on **both** sides | Default enrichment |
| `LEFT JOIN` | All rows from left; NULL-fill right when no match | Optional related data |
| `RIGHT JOIN` | Mirror of LEFT | Rare — prefer LEFT for readability |
| `FULL OUTER JOIN` | All rows from both sides | Gaps on either side |
| `CROSS JOIN` | Cartesian product | Combinatorics (use deliberately) |
| `LATERAL` | Subquery evaluated per left row | Top-N per group, kNN, correlated subquery in FROM |

```sql
-- Inner: only orders with a user row
select o.id, u.email
from public.orders o
inner join auth.users u on u.id = o.user_id;

-- Left: all orders even if user missing (shouldn't happen with FK)
select o.id, u.email
from public.orders o
left join auth.users u on u.id = o.user_id;

-- Same table twice — meaningful aliases
select follower.uname, following.uname
from public.follows f
join public.users follower on follower.id = f.follower_id
join public.users following on following.id = f.following_id;
```

## Avoid

- Comma `FROM a, b WHERE a.id = b.id` — use explicit `JOIN`
- `NATURAL JOIN` — silent semantic changes when columns are added/renamed
- Meaningless aliases `r1`, `r2` on self-joins

## Lateral joins

```sql
-- Latest status per order (top-1 per partition)
select o.id, latest.status
from public.orders o
left join lateral (
  select status
  from public.order_events e
  where e.order_id = o.id
  order by e.created_at desc
  limit 1
) latest on true;
```

See [geospatial-types.md](geospatial-types.md) for kNN lateral pattern.

## supabase-js implications

- PostgREST embeds foreign tables: `.select('*, line_items(*)')` — know the underlying join shape.
- Complex multi-hop or lateral patterns → **RPC** returning flat rows.
- N+1 in app loops → single query with join or RPC ([anti-patterns.md](../anti-patterns.md)).

## Tuning

- Index FK referencing columns (Postgres does **not** auto-index FK child columns).
- `EXPLAIN` shows chosen join order — don't optimize joins imperatively in app code.
- Filter early in `WHERE` or inner subquery before expensive joins.

## References

- [TAOP Ch 18](../references/book-summaries/taop-vol1-ch18-joins-relations.md)
- [query-optimization.md](query-optimization.md)
- [TAOP Ch 7](../references/book-summaries/taop-vol1-ch07-sql-is-code.md) — join style
