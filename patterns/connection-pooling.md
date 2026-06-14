# Connection Pooling

**Impact:** CRITICAL  
**Tags:** pgbouncer, supavisor, serverless, workers

## Problem

Postgres connections cost memory (~1–3 MB each). Serverless and edge runtimes spawn many concurrent isolates; each naive `createClient()` can open a real connection → `max_connections` exhaustion.

## Managed Supabase

Use the **connection pooler** URI (transaction mode) for:

- Cloudflare Workers
- Netlify / Vercel serverless functions
- High-concurrency API routes

Use the **direct** URI for:

- Long-running migrations
- `pg_dump` / admin tasks
- Session-level features (temp tables, certain prepared statement patterns)

```
# Pooled (port 6543 on Supabase)
postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres

# Direct (port 5432)
postgresql://postgres.[ref]:[password]@db.[ref].supabase.co:5432/postgres
```

## Singleton server client

```typescript
// workers/lib/supabase.ts
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return client;
}
```

One client per isolate — not one per request.

## Pool sizing (self-hosted)

Rule of thumb for PgBouncer `default_pool_size`:

```
pool_size ≈ (CPU_cores × 2) + effective_spindle_count
```

Monitor:

```sql
select count(*) as connections, state
from pg_stat_activity
group by state;
```

## Transaction discipline

Keep transactions short. **Never** hold a transaction open across:

- HTTP calls to payment providers
- LLM round-trips
- `fetch()` to slow third parties

## Self-hosted stack notes

When running Supabase on Coolify/Hetzner:

- Run Supavisor or PgBouncer as a sidecar
- Point stateless app containers at the pooler
- Keep direct port tailnet-only or localhost-only

Hand off tunnel and backup runbooks to `coolify-hetzner-specialist`.

## References

- [Supabase connection docs](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [anti-patterns.md](../anti-patterns.md) — per-request clients
