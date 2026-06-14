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
```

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

### ❌ `select('*')` on hot paths

Wide rows over the wire + JSON parse cost. Select explicit columns.

### ❌ N+1 in application loops

```typescript
for (const id of orderIds) {
  await supabase.from('line_items').select().eq('order_id', id);
}
```

**Fix:** `.in('order_id', orderIds)` or a single RPC join.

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

### ❌ Advisory lock without `finally` release

```typescript
await supabase.rpc('pg_advisory_lock', { key });
await processPayment(); // throws → lock stranded
await supabase.rpc('pg_advisory_unlock', { key });
```

**Fix:** `try/finally` or `pg_advisory_xact_lock` inside a transaction.

### ❌ Idempotency only in application memory

In-memory dedup dies on cold starts and multi-instance deploys. Use unique constraints + advisory locks + idempotency keys table.

---

## Connections & serverless

### ❌ New Supabase client per request in Workers/Lambda

Each instance may open a direct Postgres connection → exhaustion at scale.  
**Fix:** [patterns/connection-pooling.md](patterns/connection-pooling.md)

### ❌ Session pooler mode with prepared statements

PgBouncer session mode + unnamed prepared statements = subtle failures. Use transaction mode or disable prepared statements per platform docs.

### ❌ Long transactions holding connections

External API calls inside `BEGIN` block pool slots. Commit before calling Stripe/Square/etc.

---

## Schema & migrations

### ❌ Dashboard-only schema changes

Not in git → not reproducible → staging/prod drift.  
**Fix:** [patterns/migrations.md](patterns/migrations.md)

### ❌ Missing indexes on RLS policy columns

Policies that reference `user_id`, `org_id`, or `auth.uid()` without indexes → seq scans on every row check.

### ❌ Foreign keys without indexes on the referencing column

Deletes/updates on parent table lock child scans.

### ❌ `text` for everything

Use `timestamptz`, `numeric` for money, `uuid` for IDs, `jsonb` only when schema-flexible data is required.

---

## Realtime & Storage (common footguns)

### ❌ Broadcasting sensitive rows on public channels

Realtime does not replace RLS on the subscription path — scope channels per user/org.

### ❌ Storage buckets without RLS policies

Default deny; explicit `insert`/`select` policies per bucket path prefix.

### ❌ Signed URLs with excessive TTL

Short TTL + refresh pattern for user uploads; never infinite signed URLs for PII.

---

## Agent-specific failures

### ❌ Letting the LLM pick the Supabase client

Tool factories must return anon client for reads; writer path is code-controlled, not model-chosen.

### ❌ Dumping entire `references/book-summaries/` into context

Load one chapter file matching the task.

### ❌ Generating migrations without rollback notes

Every destructive change needs a comment: backfill strategy, lock window, expected row counts.
