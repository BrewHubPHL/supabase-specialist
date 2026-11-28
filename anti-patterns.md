# Anti-Patterns

Consolidated mistakes agents must flag and refuse. Each item maps to a corrective pattern file where one exists.

---

## Security & authorization

### ❌ Application-only tenant filtering

```typescript
// WRONG — one bug exposes all rows
const { data } = await supabase.from('orders').select('*');
return data.filter((o) => o.user_id === session.user.id);
```

**Why:** Bypass paths (admin tools, LLM SQL, raw REST) skip the filter.  
**Fix:** [patterns/rls-policies.md](patterns/rls-policies.md)

### ❌ Service role on reads in user-facing flows

```typescript
// WRONG — LLM or client path can leak cross-tenant data
const admin = createClient(url, SERVICE_ROLE_KEY);
const { data } = await admin.from('orders').select('*').eq('id', orderId);
```

**Why:** Service role bypasses RLS entirely.  
**Fix:** [patterns/dual-client-auth.md](patterns/dual-client-auth.md) — anon + JWT for reads; service role only for controlled writes.

### ❌ Trusting client-supplied identity

```typescript
// WRONG — body forgery
const customerId = req.body.customer_id;
await supabase.from('orders').insert({ customer_id: customerId, ... });
```

**Why:** OWASP API1 (BOLA).  
**Fix:** Resolve `auth.uid()` server-side; ignore client `customer_id`.

### ❌ Dynamic SQL string concatenation (TAOP Ch 1.5–1.6)

```typescript
// WRONG — SQL injection
const q = `select * from orders where user_id = '${userId}'`;
```

```sql
-- WRONG in RPC — even with SECURITY DEFINER
execute format('select * from orders where id = %L', user_input);  -- OK for values
execute 'select * from ' || user_table;  -- NEVER for identifiers from user input
```

**Fix:** [patterns/dual-client-auth.md](patterns/dual-client-auth.md) — supabase-js filters and bound RPC params.

### ❌ Using Postgres as object serialization

Storing entire app entity graphs as jsonb blobs or opaque `bytea` without relational constraints — loses queryability, RLS granularity, and migration discipline.

**Fix:** Normalized tables + hybrid jsonb for extension fields ([patterns/data-types.md](patterns/data-types.md), TAOP Ch 20).

### ❌ Concurrent batch jobs without ON CONFLICT or lock (TAOP Ch 40)

Two cron workers running MoMA-style insert legs → duplicate key races.

**Fix:** [patterns/batch-ingestion.md](patterns/batch-ingestion.md) — advisory lock or `ON CONFLICT DO NOTHING`.

### ❌ CSV/Excel import schema in production (TAOP Ch 34)

Flat tables with user attrs duplicated on every message row — bio updates touch all history; concurrent write hotspots.

**Fix:** Normalize users/events/junctions; [taop-vol1-ch34-normalization-refactor.md](references/book-summaries/taop-vol1-ch34-normalization-refactor.md).

### ❌ Production API on schemaless jsonb-only table (TAOP Ch 32)

```sql
create table app.entities (data jsonb);  -- schema only in app code
```

**Fix:** Hybrid relational core; jsonb for staging only — [patterns/postgres-boundaries.md](patterns/postgres-boundaries.md).

### ❌ `synchronous_commit = off` on money paths

Relaxing durability for throughput without role isolation — lost commits on crash.

**Fix:** Separate `metrics` role with documented policy; keep default commit on OLTP role.

### ❌ Disabling RLS to unblock a deploy

```sql
-- WRONG
alter table orders disable row level security;
```

**Why:** Silent data exposure; "temporary" becomes permanent.  
**Fix:** Fix policies; use staging; never ship with RLS off.

### ❌ `SECURITY DEFINER` without `search_path` lock

```sql
-- WRONG — search_path hijack risk
create function is_admin() returns boolean
  language sql security definer as $$
    select exists (select 1 from admins where user_id = auth.uid());
  $$;
```

**Fix:**

```sql
create function is_admin() returns boolean
  language sql security definer
  set search_path = public
  as $$ ... $$;

revoke all on function is_admin() from public, anon, authenticated;
grant execute on function is_admin() to authenticated;  -- the role whose policies call it
```

### ❌ Anon-callable `SECURITY DEFINER` RPC

```sql
-- WRONG — no REVOKE: on Supabase anon can call this at POST /rest/v1/rpc/grant_points
create function public.grant_points(p_customer uuid, p_points int) returns void
  language sql security definer set search_path = public
  as $$ update loyalty set points = points + p_points where customer_id = p_customer; $$;
```

**Why:** A definer runs as its owner and bypasses RLS. Postgres grants `EXECUTE` on new functions to `PUBLIC`, and Supabase also grants it to `anon` / `authenticated` by name, so every new function in an exposed schema is a public endpoint until revoked. `revoke … from public` alone leaves the named grants. `revoke … from anon` alone leaves the `PUBLIC` path. `DROP` + `CREATE` brings the defaults back. The Supabase advisor flags it (lints 0028 / 0029).
**Fix:** In the same migration, `revoke all on function … from public, anon, authenticated;` then `grant execute … to <intended role>` (often `service_role` only), after every definition. Or make it `SECURITY INVOKER`, or move it out of the exposed schema. [patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md#rpc-permissions)

---

## Data access (supabase-js)

### ❌ `.single()` when empty is valid

```typescript
// WRONG — throws PGRST116 on no rows; breaks polling
const { data } = await supabase.from('orders').select('status').eq('id', id).single();
```

**Fix:** `.maybeSingle()` for optional rows.

### ❌ `ilike` / wildcard search on UUID primary keys

```typescript
// WRONG — sequential scan on every lookup
.from('orders').select().ilike('id', `%${shortCode}%`)
```

**Fix:** Dedicated `text` column (`order_number`) with btree index.

### ❌ Leading-wildcard search without an index (TAOP Ch 45)

```typescript
// WRONG — seq scan on large tables
.from('products').select().ilike('name', `%${query}%`)
```

**Why:** PostgREST `ilike '%foo%'` cannot use btree; burns IO on every keystroke.  
**Fix:** [patterns/full-text-search.md](patterns/full-text-search.md) — `pg_trgm` + GiST/GIN index + search RPC; or prefix `like 'foo%'` with btree for autocomplete-only.

### ❌ `select('*')` on hot paths (TAOP Ch 13)

```typescript
// WRONG — fetches TOAST columns, hides intent, breaks silently on schema change
const { data } = await supabase.from('orders').select('*');
```

**Why:** Projection defines cost; explicit columns fail clearly when renamed/dropped.  
**Fix:** [patterns/query-optimization.md](patterns/query-optimization.md) — list needed columns only.

### ❌ N+1 in application loops

```typescript
for (const id of orderIds) {
  await supabase.from('line_items').select().eq('order_id', id);
}
```

**Fix:** `.in('order_id', orderIds)` or a single RPC join.  
**TAOP Ch 4:** Prefer one SQL join/aggregate over round-trip multiplication.

### ❌ Deep OFFSET / `.range()` pagination (TAOP Ch 14.4)

```typescript
// WRONG — page 500 scans and discards thousands of rows
.from('orders').select().order('created_at').range(10000, 10019);
```

**Fix:** [patterns/pagination.md](patterns/pagination.md) — keyset RPC with `(created_at, id)` cursor.

---

## JSONB & schema (TAOP Ch 23)

### ❌ Using `json` instead of `jsonb`

Legacy `json` is text with validation — no `@>` operator, no GIN indexing. Always migrate to `jsonb` for searchable document fields.

**Fix:** [patterns/query-optimization.md](patterns/query-optimization.md)

### ❌ Schemaless table — single jsonb document column

Storing the entire entity in one jsonb column hides structure from SQL, breaks constraint enforcement, and makes RLS/indexing unpredictable.

**Fix:** Hybrid schema — typed columns + `metadata jsonb` for extension only. Promote hot keys to columns ([patterns/migrations.md](patterns/migrations.md)).

### ❌ Querying jsonb keys on every request without indexes

Filtering on `metadata->>'org_id'` without an expression or GIN index → seq scans at scale (worse under RLS).

**Fix:** Expression index or promote to typed column with btree index.

---

## Concurrency & money paths

### ❌ Read-modify-write for counters or JSON merges

```typescript
const row = await getPreferences(userId);
row.prefs.theme = 'dark';
await updatePreferences(userId, row.prefs);
```

**Why:** Lost updates under concurrent `after()` / webhook / mobile retry.  
**Fix:** [patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md)

### ❌ Synchronous counter-maintaining triggers (TAOP Ch 38)

```sql
-- WRONG — every insert UPDATEs one shared row (daily or per-entity counter)
create trigger bump_counter after insert on events
  for each row execute function update_shared_counter();
```

**Why:** Hot-row locking; destroys write concurrency; upsert races without `ON CONFLICT`. Common in the wild because triggers look easy.  
**Fix:** Append-only event log + aggregate on read, materialized view refresh, or `pg_notify` + worker — not inline counter UPDATE. See [patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md).

### ❌ Trigger upsert via UPDATE then INSERT (no ON CONFLICT)

Concurrent first-of-period inserts race → duplicate key errors on summary table.  
**Fix:** `INSERT ... ON CONFLICT DO UPDATE` inside trigger — but still avoid counter triggers on hot paths.

### ❌ LISTEN/NOTIFY as a job queue (TAOP Ch 39)

Using `pg_notify` for work that must not be lost — disconnected listeners miss events; no replay.

**Fix:** Job table + `FOR UPDATE SKIP LOCKED` ([patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md)); NOTIFY only for cache hints with rebuild-on-start.

### ❌ Premature denormalization (TAOP Ch 31)

Adding materialized views, redundant columns, or jsonb "spare matrix" blobs before benchmarking normalized schema + indexes + query rewrite.

**Fix:** [patterns/denormalization-caching.md](patterns/denormalization-caching.md) — measure p95/p99 first.

### ❌ Materialized view without refresh policy (TAOP Ch 37)

```sql
create materialized view cache.dashboard_stats as select ...;
-- no cron, no RPC refresh, no runbook
```

**Why:** Dashboards silently serve stale data; incidents hard to diagnose.  
**Fix:** Document `REFRESH MATERIALIZED VIEW CONCURRENTLY` schedule or event trigger; drift check with `EXCEPT`.

### ❌ Non-concurrent refresh on hot read path

`REFRESH MATERIALIZED VIEW` (without `CONCURRENTLY`) blocks all `SELECT` on the MV during rebuild.

**Fix:** Unique index on MV + `REFRESH … CONCURRENTLY`, or refresh off-peak only.

### ❌ `float` / `double precision` for money (TAOP Ch 22)

**Fix:** [patterns/data-types.md](patterns/data-types.md) — integer cents or `numeric`.

### ❌ Comma-separated multi-values in one column

```sql
-- WRONG — neighbours, tags, roles as CSV text
neighbours text  -- 'CH,DE,BE'
```

**Fix:** Junction table + `regexp_split_to_table` on import, then normalized FKs (TAOP Ch 29).

### ❌ Update/delete without checking row count

Assuming `UPDATE` succeeded when zero rows matched stale PK/status.

**Fix:** `RETURNING` + verify count; optimistic `WHERE status = expected` ([patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md)).

### ❌ Session advisory lock held across PostgREST calls

```typescript
// WRONG — even with try/finally
const { data: got } = await supabase.rpc('try_order_lock', { p_order_id: id }); // pg_try_advisory_lock inside
try {
  await processPayment();
} finally {
  await supabase.rpc('pg_advisory_unlock', { key }); // not an exposed function; never resolves
}
```

**Why:** Each `rpc()` is its own transaction on a pooled backend. The session lock stays on whichever backend took it after the request ends. Session locks are re-entrant, so a later request on that backend acquires it again and the dedup fails. `pg_advisory_unlock` is in `pg_catalog`, which PostgREST does not expose. `finally` does not save this pattern.
**Fix:** An atomic claim (`INSERT … ON CONFLICT DO NOTHING RETURNING`, or `UPDATE … WHERE status = 'pending' RETURNING`), or `pg_advisory_xact_lock` taken **inside the one RPC** that does the work. [patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md#webhook--payment-idempotency--no-session-locks-across-postgrest)

### ❌ Idempotency only in application memory

In-memory dedup dies on cold starts and multi-instance deploys. Use unique constraints, an idempotency-keys / processed-events table with an atomic claim, and transaction-scoped advisory locks inside a single RPC.

---

## Connections & serverless

### ❌ New Supabase client per request in Workers/Lambda

supabase-js talks HTTP to PostgREST and opens no Postgres connection, so a per-request `createClient()` is not a `max_connections` problem. It wastes CPU and memory on every request and scatters auth/config options. Use a module-level singleton factory.
Raw drivers (`pg`, `postgres`) are different: a new connection per request **does** exhaust Postgres. Point them at the pooler URI.
**Fix:** [patterns/connection-pooling.md](patterns/connection-pooling.md)

### ❌ Prepared statements through a transaction-mode pooler

Transaction-mode pooling (Supavisor or PgBouncer on port 6543) hands each transaction to whatever backend is free, so a statement prepared on one backend is missing on the next and you get subtle failures. Supabase's docs say transaction mode does not support prepared statements.
**Fix:** Turn off prepared statements in the driver (for example `prepare: false` in `postgres.js`), or use session mode (5432 on the shared pooler) or a direct connection for clients that need them.

### ❌ Long transactions holding connections

External API calls inside `BEGIN` block pool slots. Commit before calling Stripe/Square/etc.

---

## Schema & migrations

### ❌ Dashboard-only schema changes

Not in git → not reproducible → staging/prod drift.  
**Fix:** [patterns/migrations.md](patterns/migrations.md)

### ❌ Dashboard-only extension enable

Enabling `pg_trgm`, `postgis`, etc. only in Supabase Dashboard — Coolify/Hetzner replays miss it; local `db reset` diverges.  
**Fix:** `CREATE EXTENSION IF NOT EXISTS ...` in versioned migration ([patterns/migrations.md](patterns/migrations.md)).

### ❌ Missing indexes on RLS policy columns

Policies that reference `user_id`, `org_id`, or `auth.uid()` without indexes → seq scans on every row check. Also wrap the call as `(select auth.uid())` so it is evaluated once per statement, not per row ([patterns/rls-policies.md](patterns/rls-policies.md)).

### ❌ `CREATE TABLE` without `GRANT`

Relying on Supabase's old auto-grants. New `public` tables no longer get them, so the table answers `42501` to PostgREST for every role, `service_role` included (it bypasses RLS, not grants).
**Fix:** Explicit grants in the same migration as the table and its RLS ([patterns/migrations.md](patterns/migrations.md#table-creation-template)).

### ❌ Foreign keys without indexes on the referencing column

Deletes/updates on parent table lock child scans.  
**TAOP Ch 28:** Postgres does not auto-index the referencing side of FKs.

### ❌ `text` for everything

Use `timestamptz`, `numeric` for money, `uuid` for IDs, `jsonb` only when schema-flexible data is required.

### ❌ `timestamp without time zone` (TAOP Ch 22)

Bare `timestamp` columns ignore timezone semantics; session `TimeZone` silently shifts meaning across connections and poolers.

**Fix:** [patterns/migrations.md](patterns/migrations.md) — always `timestamptz`; convert at UI.

### ❌ Entity-Attribute-Value (EAV) config tables (TAOP Ch 30)

Free-text `(entity, parameter, value)` rows — typos create silent new config, N joins per parameter.  
**Fix:** Typed columns or structured jsonb with CHECK constraints; reference tables for enums.

---

## Realtime & Storage (common footguns)

### ❌ Broadcasting sensitive rows on public channels

Realtime does not replace RLS on the subscription path — scope channels per user/org.

### ❌ Storage buckets without RLS policies

Default deny; explicit `insert`/`select` policies per bucket path prefix.

### ❌ Signed URLs with excessive TTL

Short TTL + refresh pattern for user uploads; never infinite signed URLs for PII.

### ❌ Unbounded hstore audit triggers without retention (TAOP Ch 43)

`AFTER UPDATE` trigger writing full OLD/NEW hstore on every change with no partition, archive, or TTL — audit table grows forever; hot catalog refreshes amplify write volume.

**Fix:** [patterns/migrations.md](patterns/migrations.md) — audit only tables that need it; retention job or partition by `change_date`; consider append-only event log for high-write entities.

### ❌ Active Record as the only data access pattern (TAOP Ch 25)

Fat ORM entities that embed SQL via nested loops — N+1 queries, wrong projections, app-layer aggregations that belong in SQL.

**Fix:** SQL-first per use case (RPC, repository queries); flexible DTOs from projections — [taop-vol1-ch25-gregoire-hubert-interview.md](references/book-summaries/taop-vol1-ch25-gregoire-hubert-interview.md), [patterns/rpc-atomic-operations.md](patterns/rpc-atomic-operations.md).

### ❌ Unbounded lateral kNN inside full table scan (TAOP Ch 48)

```sql
-- WRONG at scale — nested loop: every pub × city lookup (~1.3s on 28k pubs)
select p.name,
  (select c.name from cities c order by c.pos <-> p.pos limit 1)
from pubnames p
order by p.pos <-> point($lon, $lat) desc
limit 5;
```

**Fix:** CTE with `limit` on outer set first, then lateral; or pre-filter with `<@>` radius. [patterns/geospatial-types.md](patterns/geospatial-types.md)

### ❌ Live COUNT(DISTINCT) on high-volume visit logs (TAOP Ch 50)

Scanning millions of visitor rows per dashboard request — or UPDATE-ing one HLL row per visit (hot-row lock).

**Fix:** [patterns/denormalization-caching.md](patterns/denormalization-caching.md) — append buffer + batch `hll_union` merge; schedule via pg_cron/RPC.

### ❌ Summing daily unique counts for monthly totals (TAOP Ch 50)

`sum(# visitors)` double-counts repeat visitors across days.

**Fix:** `round(# hll_union_agg(visitors))` grouped by month.

### ❌ Tag/regex search on millions of rows without index (TAOP Ch 44)

```sql
where tags.tag ~* 'setzer'  -- 395 ms on demo data; worse at scale
```

**Fix:** [patterns/full-text-search.md](patterns/full-text-search.md) — pg_trgm GIN, intarray, or normalized tag junction + btree; index before shipping search UI.

---

## Agent-specific failures

### ❌ Letting the LLM pick the Supabase client

Tool factories must return anon client for reads; writer path is code-controlled, not model-chosen.

### ❌ Dumping entire `references/book-summaries/` into context

Load one chapter file matching the task.

### ❌ Generating migrations without rollback notes

Every destructive change needs a comment: backfill strategy, lock window, expected row counts.
