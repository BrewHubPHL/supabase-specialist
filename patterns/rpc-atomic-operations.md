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
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
begin
  insert into public.rate_limit_counters (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update
    set count = rate_limit_counters.count + 1
  returning count into v_count;

  return v_count <= p_max;
end;
$$;

-- SECURITY DEFINER: lock it down (see "RPC permissions" below)
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;
```

Return `false` → HTTP 429. Do not rely on client-side rate limit UX alone. Call it from the server with the service-role client. A rate limiter that `anon` can execute is a DoS tool: anyone with the public key can fill a victim's window.

## Webhook / payment idempotency — no session locks across PostgREST

Do **not** take a session-level `pg_advisory_lock` / `pg_try_advisory_lock` in one `supabase.rpc()` call and release it in another. Through PostgREST every `rpc()` is its own transaction on a pooled backend connection:

- The session lock stays on whichever pooled backend took it, after the request has ended.
- Session advisory locks are re-entrant in the same session, so a later request that lands on that backend "acquires" it again, and the dedup silently fails.
- `pg_advisory_unlock` lives in `pg_catalog`, which is not an exposed schema, so `supabase.rpc('pg_advisory_unlock', …)` does not even resolve.
- The same applies to raw drivers behind a transaction-mode pooler (Supavisor/PgBouncer on 6543).

Use one of these idioms instead (see [PRINCIPLES.md](../PRINCIPLES.md) §8).

### A. Atomic claim row (dedup key)

```sql
create table public.processed_webhook_events (
  provider_event_id text primary key,
  received_at timestamptz not null default now()
);
alter table public.processed_webhook_events enable row level security;
grant select, insert on public.processed_webhook_events to service_role;

create or replace function public.claim_webhook_event(p_event_id text)
returns boolean
language sql
security invoker
set search_path = public
as $$
  with ins as (
    insert into public.processed_webhook_events (provider_event_id)
    values (p_event_id)
    on conflict (provider_event_id) do nothing
    returning 1
  )
  select exists (select 1 from ins);
$$;

revoke all on function public.claim_webhook_event(text) from public, anon, authenticated;
grant execute on function public.claim_webhook_event(text) to service_role;
```

```typescript
// Server only — service-role client
const { data: claimed, error } = await admin.rpc('claim_webhook_event', { p_event_id: event.id });
if (error) throw error;                         // fail closed; let the provider retry
if (!claimed) return { status: 'duplicate' };   // someone else owns this event
await processPayment(event);
```

The first caller gets `true`; every replay gets `false`. If processing can fail after the claim and must be retried, add a `status` column and claim with `UPDATE … WHERE status in ('pending', 'failed') RETURNING …` instead of a bare insert.

### B. Transaction-scoped lock inside one RPC

When all the work is database work, do it in **one** RPC and take `pg_advisory_xact_lock` inside it. The lock is released at commit or rollback, so nothing can be stranded:

```sql
create or replace function public.apply_payment_event(
  p_order_id uuid,
  p_event_id text,
  p_amount_cents int
)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('order:' || p_order_id::text, 0));

  insert into public.payment_events (provider_event_id, order_id, amount_cents)
  values (p_event_id, p_order_id, p_amount_cents)
  on conflict (provider_event_id) do nothing;
  if not found then
    return false;  -- duplicate delivery
  end if;

  update public.orders
  set status = 'paid', updated_at = now()
  where id = p_order_id and status = 'pending';
  return true;
end;
$$;

revoke all on function public.apply_payment_event(uuid, text, int) from public, anon, authenticated;
grant execute on function public.apply_payment_event(uuid, text, int) to service_role;
```

Session-level `pg_advisory_lock` is only safe on a connection you hold for the whole job (a direct or session-mode connection in a worker), released in `finally`. It is never safe across HTTP/PostgREST calls.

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

revoke all on function public.dequeue_job() from public, anon, authenticated;
grant execute on function public.dequeue_job() to service_role;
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

Every function in an exposed schema is callable at `POST /rest/v1/rpc/<name>` by any role that holds `EXECUTE`. On Supabase that is everyone by default: Postgres grants `EXECUTE` on new functions to `PUBLIC`, and Supabase's default privileges also grant it to `anon`, `authenticated` and `service_role` **by name**. So:

- `revoke … from public` alone leaves the named `anon` / `authenticated` grants in place.
- `revoke … from anon` alone leaves `anon` able to call it through `PUBLIC`.
- Revoke from all three, then grant to exactly the role(s) that should call it.

```sql
revoke all on function public.upsert_preferences(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.upsert_preferences(uuid, jsonb) to authenticated;
```

**Every `SECURITY DEFINER` function ships with this pair in the same migration.** A definer runs as its owner (usually `postgres`), bypasses RLS, and is a public endpoint if `anon` can execute it. The Supabase database advisor flags this (lints `0028_anon_security_definer_function_executable` and `0029_authenticated_security_definer_function_executable`).

- `CREATE OR REPLACE FUNCTION` keeps the existing ACL. `DROP FUNCTION` + `CREATE FUNCTION` (needed when the return type or argument list changes) gets the default grants back, so repeat the REVOKE/GRANT in that migration. The safe habit: put the pair after every function definition, every time.
- A helper that RLS policies call (for example `is_staff()`) must stay executable by the roles those policies apply to. Grant it to `authenticated` (and `anon` only if an `anon` policy calls it), not to `service_role` only.
- To stop new functions getting the defaults: `alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;` plus `alter default privileges for role postgres revoke execute on functions from public;` (Postgres only removes the `PUBLIC` default globally, not per schema). Check the result with `\ddp`. The per-function REVOKE/GRANT stays mandatory either way, because self-hosted stacks and older projects may still carry the old defaults.
- Supabase's RLS guide also suggests keeping definer helpers out of exposed schemas (for example a `private` schema). Then they are not reachable over `/rpc` at all.

## References

- [lock-advisory pattern in Postgres docs](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS)
- [TAOP Ch 38](../references/book-summaries/taop-vol1-ch38-triggers.md) — counter trigger anti-pattern
- [TAOP Ch 39](../references/book-summaries/taop-vol1-ch39-listen-notify.md) — NOTIFY cache daemon
- [TAOP Ch 35](../references/book-summaries/taop-vol1-ch35-insert-update-delete.md) — RETURNING, bulk DML, optimistic guards
- [TAOP Ch 40](../references/book-summaries/taop-vol1-ch40-batch-update-on-conflict.md) — batch upsert races
- [anti-patterns.md](../anti-patterns.md) — read-modify-write, counter triggers
