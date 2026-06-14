# Dual-Client Auth Architecture

**Impact:** CRITICAL  
**Tags:** auth, service-role, nextjs, llm-tools

## Problem

User-facing tables have strict RLS. Server routes must sometimes **write** data the end user cannot insert directly (guest checkout, system alerts, webhook side effects). Reads must still enforce RLS so backends and LLMs cannot leak cross-tenant data.

## Pattern: anon read + controlled writer

```typescript
import { createClient } from '@supabase/supabase-js';

// Browser / public — user JWT attached
export function createBrowserClient(accessToken?: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    accessToken ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } } : undefined
  );
}

// Server only — never import in client components
export function createServiceClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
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
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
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

## JWT custom claims

If RLS depends on `app_metadata.role`, document the Auth hook contract in the migration README. Changing claims requires coordinated deploy of hook + policies.

## References

- [rls-policies.md](rls-policies.md)
- [examples/brew-hub-integration.md](../examples/brew-hub-integration.md)
