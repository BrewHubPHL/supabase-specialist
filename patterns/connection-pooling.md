# Connection Pooling

**Impact:** CRITICAL  
**Tags:** pgbouncer, supavisor, serverless, workers

## Problem

Postgres connections cost memory (~1–3 MB each). Serverless and edge runtimes spawn many concurrent isolates. What each isolate opens depends on the client:

| Client | Talks to | Opens a Postgres connection? | Rule |
|--------|----------|------------------------------|------|
| supabase-js (`createClient`) | PostgREST over HTTP | No — PostgREST holds its own pool | Module-level singleton for efficiency; not a `max_connections` risk |
| Raw driver (`pg`, `postgres`, Prisma) | Postgres wire protocol | Yes, one per client/pool | Use the pooler URI; never connect directly from serverless |

So a per-request `createClient()` wastes CPU and memory but does not exhaust Postgres. A per-request raw driver connection does. Cloudflare Hyperdrive is itself a pooler in front of Postgres; check Cloudflare's current Supabase guide for which Supabase URI to point it at.

## Managed Supabase

| Route | Host:port | Network | Use for |
|-------|-----------|---------|---------|
| Shared pooler (Supavisor), transaction mode | `aws-[region].pooler.supabase.com:6543` | IPv4 | Raw drivers from serverless/edge (Cloudflare Workers, Vercel-style functions). **No prepared statements**: turn them off in the driver |
| Shared pooler (Supavisor), session mode | `aws-[region].pooler.supabase.com:5432` | IPv4 | Persistent clients on IPv4-only networks, e.g. CI runners (GitHub Actions) running migrations |
| Direct | `db.[ref].supabase.co:5432` | IPv6 (IPv4 only with the paid add-on) | Long migrations, `pg_dump`, admin tasks, session features (temp tables, prepared statements, `LISTEN`) |
| Dedicated pooler (PgBouncer, paid) | `db.[ref].supabase.co:6543` | IPv6 (IPv4 with the add-on) | Transaction-mode app traffic on paid tiers |

```
# Transaction pooler (serverless raw drivers)
postgresql://postgres.[ref]:[password]@aws-[region].pooler.supabase.com:6543/postgres

# Session pooler (IPv4 route for persistent clients / CI)
postgresql://postgres.[ref]:[password]@aws-[region].pooler.supabase.com:5432/postgres

# Direct (IPv6 by default)
postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres
```

Copy the exact strings from the dashboard's **Connect** panel. Session-level features (session advisory locks, `SET` without `LOCAL`, prepared statements) do not survive transaction-mode pooling.

## Singleton server client

```typescript
// lib/supabase-admin.ts (Worker / server only)
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, // legacy name; may hold a secret (sb_secret_…) key
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return client;
}
```

One client per isolate, not one per request.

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
- [anti-patterns.md](../anti-patterns.md) — per-request clients, prepared statements through a transaction pooler
