# RPC Atomic Operations

**Impact:** HIGH  
**Tags:** rpc, concurrency, jsonb, idempotency

## When to use RPCs

Push to Postgres when:

- Multiple rows must update atomically
- JSON/document merges happen under concurrency
- Rate limits or quotas need single-round-trip enforcement
- You want stable query plans and a narrow permission surface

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

## RPC permissions

```sql
revoke all on function public.upsert_preferences(uuid, jsonb) from public;
grant execute on function public.upsert_preferences(uuid, jsonb) to authenticated;
```

## References

- [lock-advisory pattern in Postgres docs](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS)
- [anti-patterns.md](../anti-patterns.md) — read-modify-write
