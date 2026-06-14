# RPC Atomic Operations

**Impact:** HIGH  
**Tags:** rpc, concurrency, jsonb, idempotency, triggers

## When to use RPCs

Push to Postgres when:

- Multiple rows must update atomically
- JSON/document merges happen under concurrency
- Rate limits or quotas need single-round-trip enforcement
- You want stable query plans and a narrow permission surface

**Prefer RPCs over row triggers** for hot-path counter/cache maintenance — synchronous counter triggers turn every insert into an update on a shared row (TAOP Ch 38). Use triggers for audit/notify only when write volume is low.

## JSONB merge (lost-update safe)

```sql
create or replace function public.upsert_preferences(
  p_user_id uuid,
  p_patch jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into public.preference_index (user_id, preferences)
  values (p_user_id, p_patch)
  on conflict (user_id) do update
    set preferences = preference_index.preferences || excluded.preferences,
        updated_at = now();
end;
$$;
```

Call from server:

```typescript
await supabase.rpc('upsert_preferences', {
  p_user_id: session.user.id,
  p_patch: { theme: 'dark' },
});
```

Use hybrid schemas: merge patches into `jsonb` for extension fields; promote hot keys to columns when queried on every path (TAOP Ch 23).

## Activity log vs counter trigger (TAOP Ch 36–38)

For high-concurrency counters (likes, retweets, webhook events), prefer append-only rows:

```sql
-- Writers: no row contention (each insert is a new tuple)
insert into public.order_events (order_id, event_type)
values ($1, 'status_viewed');

-- Readers: aggregate when needed, or materialize periodically
select count(*) filter (where event_type = 'status_viewed') from public.order_events
where order_id = $1;
```

Do **not** maintain live counters with `AFTER INSERT` triggers that `UPDATE` a single summary row per entity/day — classic hot-row anti-pattern.

If a trigger must maintain a summary table, use `ON CONFLICT DO UPDATE` inside the trigger function (never UPDATE-then-INSERT without conflict handling):

```sql
insert into public.daily_stats (day, event_count)
values (current_date, 1)
on conflict (day) do update
  set event_count = daily_stats.event_count + 1;
```

Still prefer batch/daemon refresh or `pg_notify` + worker for high write rates.

## Cache refresh via NOTIFY (TAOP Ch 39)

Alternative to synchronous counter triggers — preserves insert concurrency:

```sql
-- Trigger: notify only (no UPDATE in trigger body)
create or replace function public.tg_notify_order_event()
returns trigger language plpgsql set search_path = public as $$
begin
  perform pg_notify(
    'order_events',
    json_build_object('order_id', new.order_id, 'event', new.event_type)::text
  );
  return new;
end;
$$;
```

A **single worker** listens, batches cache updates with `ON CONFLICT DO UPDATE`. Not a durable queue — rebuild cache on worker restart. See [taop-vol1-ch39-listen-notify.md](../references/book-summaries/taop-vol1-ch39-listen-notify.md).

## Rate limiting RPC

```sql
create or replace function public.check_rate_limit(
  p_key text,
  p_max int,
  p_window_seconds int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  insert into public.rate_limit_counters (key, window_start, count)
  values (p_key, date_trunc('second', now()), 1)
  on conflict (key, window_start) do update
    set count = rate_limit_counters.count + 1
  returning count into v_count;

  return v_count <= p_max;
end;
$$;
```

Return `false` → HTTP 429. Do not rely on client-side rate limit UX alone.

## Advisory locks for webhooks

```sql
-- Wrapper functions optional; direct pg_advisory_* works too
create or replace function public.try_order_lock(p_order_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select pg_try_advisory_lock(hashtext(p_order_id::text));
$$;
```

```typescript
const { data: acquired } = await supabase.rpc('try_order_lock', { p_order_id: orderId });
if (!acquired) return { status: 'already_processing' };

try {
  await processPayment(orderId);
} finally {
  await supabase.rpc('pg_advisory_unlock', { key: hashOrderId(orderId) });
}
```

Prefer `pg_advisory_xact_lock` when the lock scope matches a single transaction.

## Job queue with SKIP LOCKED

```sql
create or replace function public.dequeue_job()
returns setof public.job_queue
language sql
security definer
set search_path = public
as $$
  update public.job_queue
  set status = 'processing', locked_at = now()
  where id in (
    select id from public.job_queue
    where status = 'pending'
    order by created_at
    for update skip locked
    limit 1
  )
  returning *;
$$;
```

## DML patterns (TAOP Ch 35)

### RETURNING — avoid extra round trips

```sql
insert into public.orders (user_id, order_number, total_cents)
values ($1, $2, $3)
returning id, created_at, status;
```

supabase-js: `.insert({ … }).select('id, created_at')` — same idea.

### Bulk insert

```sql
-- Multi-row VALUES in one statement + transaction
insert into public.tags (name) values
  ('espresso'), ('latte'), ('pour-over');

-- From query — populate junction tables
insert into public.follows (follower_id, following_id)
select u.userid, f.userid
from staging.users u
join staging.users f on f.uname = u.loves_uname;
```

Large imports: `COPY` in migration/seed scripts, not thousands of single-row inserts.

### Optimistic update guard

```sql
update public.orders
set status = 'paid', updated_at = now()
where id = $1
  and status = 'pending'   -- business-key guard
returning *;
```

Zero rows → concurrent change or stale client — don't assume success.

### Safe delete with audit CTE

```sql
with deleted as (
  delete from public.staging_users u
  where not exists (
    select 1 from public.orders o where o.user_id = u.id
  )
  returning *
)
select count(*), array_agg(email) from deleted;
```

Use `BEGIN`/`ROLLBACK` for interactive console fixes.

## RPC permissions

```sql
revoke all on function public.upsert_preferences(uuid, jsonb) from public;
grant execute on function public.upsert_preferences(uuid, jsonb) to authenticated;
```

## References

- [lock-advisory pattern in Postgres docs](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS)
- [TAOP Ch 38](../references/book-summaries/taop-vol1-ch38-triggers.md) — counter trigger anti-pattern
- [TAOP Ch 39](../references/book-summaries/taop-vol1-ch39-listen-notify.md) — NOTIFY cache daemon
- [TAOP Ch 35](../references/book-summaries/taop-vol1-ch35-insert-update-delete.md) — RETURNING, bulk DML, optimistic guards
- [TAOP Ch 40](../references/book-summaries/taop-vol1-ch40-batch-update-on-conflict.md) — batch upsert races
- [anti-patterns.md](../anti-patterns.md) — read-modify-write, counter triggers
