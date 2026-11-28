# Dual-Client Auth Architecture

**Impact:** CRITICAL  
**Tags:** auth, service-role, nextjs, llm-tools

## Problem

User-facing tables have strict RLS. Server routes must sometimes **write** data the end user cannot insert directly (guest checkout, system alerts, webhook side effects). Reads must still enforce RLS so backends and LLMs cannot leak cross-tenant data.

## Publishable and secret API keys vs legacy anon/service_role

Supabase now issues **publishable** (`sb_publishable_…`) and **secret** (`sb_secret_…`) API keys. They replace the legacy JWT-based `anon` and `service_role` keys and map to the same roles: publishable → `anon`, secret → `service_role` (bypasses RLS). Supabase says the legacy keys keep working until the end of 2026, and both sets work side by side during a migration.

- The new keys are **not JWTs**. Send them only in the `apikey` header. Never pass one as `Authorization: Bearer …`, decode it, or verify it as a JWT. Edge Functions, for example, reject such a request with `Invalid JWT`. Supabase's migration guide shows `createClient(url, 'sb_…')` working; still confirm your client version sends the key correctly before switching.
- Code that forwards the `service_role` key as a bearer token (`pg_net` calls, Database Webhooks, Edge Functions with `verify_jwt`) must change before moving to a secret key.
- A user's session token is still a JWT. Forwarding the **user's** access token as `Bearer` is unchanged.

The env var names below are the legacy names many codebases still use. They may hold a publishable/secret value; the code does not change.

## Pattern: anon read + controlled writer

```typescript
import { createClient } from '@supabase/supabase-js';

// Browser / public — user JWT attached
export function createBrowserClient(accessToken?: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, // legacy name; may hold a publishable (sb_publishable_…) key
    accessToken ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } } : undefined
  );
}

// Server only — never import in client components
export function createServiceClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // legacy name; may hold a secret (sb_secret_…) key
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
```

## AI tool factory shape

```typescript
export function createOrderTools(session: Session) {
  const sb = createBrowserClient(session.access_token); // reads — RLS enforced
  const writer = createServiceClient();               // writes — narrow, explicit

  return {
    async getOrder(orderId: string) {
      return sb.from('orders').select('id, status, total_cents').eq('id', orderId).maybeSingle();
    },
    async createSystemAlert(payload: AlertPayload) {
      // writer bypasses RLS — only for tables/tools explicitly designed for it
      return writer.from('system_alerts').insert(payload);
    },
  };
}
```

**Rules**

1. `sb` (anon + user JWT) for **all SELECT** unless manager/staff RPC says otherwise.
2. `writer` for **INSERT/UPDATE/DELETE** that RLS intentionally blocks for end users.
3. Never expose `writer` to the model as a selectable tool parameter.
4. Resolve `user_id` / `customer_id` from verified JWT — never from tool input.

## Server Actions & Route Handlers

```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, // legacy name; may hold a publishable key
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}
```

Use cookie-bound server client for user-scoped reads/writes that RLS should govern. Reach for service role only in dedicated server modules (webhooks, cron, privileged admin RPCs).

## Parameterized queries (TAOP Ch 1.5–1.6)

SQL injection happens when user input is parsed as SQL text. The extended query protocol sends parameters separately — injection becomes impossible when binding is used correctly.

| Path | Safe? | Notes |
|------|-------|-------|
| supabase-js `.eq()`, `.insert()`, `.rpc()` | Yes | PostgREST binds values |
| Static SQL in migrations | Yes | No user input |
| RPC with `$1`, `$2` params | Yes | Prefer `language sql` with params |
| String concat in Edge Function SQL | **No** | `'... where id = ' + userId` |
| `format()` / dynamic SQL in PL/pgSQL | **Risky** | Only with validated identifiers |

```typescript
// WRONG — never in app or Edge code
await sql`select * from orders where id = '${userId}'`;

// RIGHT — supabase-js
await supabase.from('orders').select().eq('id', orderId);

// RIGHT — RPC with bound params
await supabase.rpc('get_order', { p_order_id: orderId });
```

`SECURITY DEFINER` elevates privilege — it does **not** replace parameter binding.

## JWT custom claims

If RLS depends on `app_metadata.role`, document the Auth hook contract in the migration README. Changing claims requires coordinated deploy of hook + policies.

## References

- [rls-policies.md](rls-policies.md)
- [TAOP Ch 1.5–1.6](../references/book-summaries/taop-vol1-ch01-sql-injection-prepared.md)
- [examples/brew-hub-integration.md](../examples/brew-hub-integration.md)
