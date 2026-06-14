# BrewHub Integration (Abstract)

This document describes **architecture patterns** for a multi-surface commerce + AI stack. It intentionally omits live hostnames, fleet topology, and secrets. Use it as a template when wiring Supabase into a sovereign, vertically integrated product.

## Stack context

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ Next.js UI  │────▶│ Serverless API   │────▶│ Postgres (SSOT) │
│ (web/mobile)│     │ (Workers/Funcs)  │     │ RLS + RPCs      │
└─────────────┘     └────────┬─────────┘     └────────▲────────┘
                             │                        │
                    ┌────────▼─────────┐               │
                    │ Python AI agents │───────────────┘
                    │ (tool calls)     │  same RPC contracts
                    └──────────────────┘
```

**Invariant:** The database is the single source of truth for prices, inventory, permissions, and idempotency — never the client or LLM.

## Dual-client tool factory

AI chat tools that touch customer data use two clients:

| Client | Role | Operations |
|--------|------|------------|
| `sb` | Anon + user JWT | `SELECT` — RLS enforced |
| `writer` | Service role (server only) | Narrow `INSERT`/`UPDATE` for system tables |

The LLM never chooses which client to use. The factory hard-codes read vs write paths.

```typescript
// Illustrative — adapt to your tool framework
export function createCommerceTools(session: VerifiedSession) {
  const sb = createUserScopedClient(session);
  const writer = createServiceClient(); // module-level singleton in serverless

  return {
    lookupOrder: (id: string) =>
      sb.from('orders').select('id, status, order_number').eq('id', id).maybeSingle(),

    raiseManagerAlert: (alert: ManagerAlertInput) =>
      writer.from('manager_alerts').insert({
        ...alert,
        created_by: session.user.id, // from JWT, not model input
      }),
  };
}
```

## Identity resolution

```typescript
// WRONG — model or client supplies identity
const { customer_id } = toolInput;

// RIGHT — server resolves from verified session
const customerId = session.user.id;
```

Apply the same rule to Server Actions, webhooks (map provider ID → internal user), and Python ADK tools.

## Rate limiting (application layer)

Postgres-backed rate limits survive multi-instance deploys:

```typescript
const allowed = await supabase.rpc('check_rate_limit', {
  p_key: `chat:${session.user.id}`,
  p_max: 30,
  p_window_seconds: 60,
});
if (!allowed) throw new RateLimitError();
```

Auth endpoints (magic link, sign-in) also need platform-level rate limits — application RPCs are additive, not a substitute.

## Payment webhook idempotency

Square/Stripe webhooks may duplicate-deliver. Pattern:

1. `pg_try_advisory_lock` keyed on `order_id` or `event_id`
2. Unique constraint on `payment_events.provider_event_id`
3. `finally` unlock or transaction-scoped `pg_advisory_xact_lock`

Never trust webhook payload totals — recompute from catalog RPC before mutating `orders`.

## Staff / manager gates

Use `SECURITY DEFINER` helpers in RLS:

```sql
-- is_staff(), is_manager() — see patterns/rls-policies.md
create policy "Managers view PII"
  on public.customers for select
  to authenticated
  using (public.is_manager());
```

PIN or step-up auth for destructive manager actions lives in the **API layer**; RLS answers "is this role ever allowed."

## Secrets management

- Service role keys: server env only (Doppler/Vault) — never client bundle, never git.
- Anon key: public by design; RLS must hold.
- Rotation: invalidate runtime secret cache → next fetch picks up new key.

## Kill switches (philosophy alignment)

Pause and escalate if a feature proposal:

- Stores payment state only in edge KV without Postgres reconciliation
- Adds a "break glass" service-role dashboard for support without audit log
- Weakens RLS for a launch deadline

## Cross-specialist handoffs

| Task | Owner skill |
|------|-------------|
| Server Action calling `sb.rpc()` | `nextjs-specialist` |
| Worker singleton + pooler URI | `cloudflare-specialist` |
| ADK tool parity with TS RPCs | `python-ai-agents-specialist` |
| Self-hosted Supabase backups | `coolify-hetzner-specialist` |
| BOLA test on new endpoints | `security-specialist` |

## Optional overrides

Product-specific table names, RPC signatures, and migration paths can live in `brew-hub-overrides/` in a **private** repo layered on top of this public skill.
