# Migrations

**Impact:** HIGH  
**Tags:** migrations, schema, ci, rollback

## Principles

1. **Git is the schema source of truth** — not the Supabase dashboard.
2. **Migrations are forward-only** in production; write compensating migrations instead of editing history.
3. **RLS ships with the table** — never add a user-facing table in one PR and policies in a follow-up.

## File naming

```
supabase/migrations/20260614000000_create_orders.sql
```

Timestamp prefix ensures ordering. One logical change per file when possible.

## Table creation template

```sql
-- 20260614000000_create_orders.sql

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete restrict,
  order_number text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'cancelled')),
  total_cents integer not null check (total_cents >= 0),
  created_at timestamptz not null default now()
);

create index orders_user_id_idx on public.orders (user_id);
create index orders_status_created_idx on public.orders (status, created_at desc);

alter table public.orders enable row level security;

create policy "Users read own orders"
  on public.orders for select to authenticated
  using (user_id = auth.uid());

-- policies for insert/update as needed
```

## Dangerous operations playbook

| Operation | Risk | Mitigation |
|-----------|------|------------|
| `add column not null` | Table rewrite / lock | Add nullable → backfill → set NOT NULL |
| `create index concurrently` | — | Use `concurrent` on large prod tables |
| `drop column` | App breakage | Two-phase: stop writing, deploy, then drop |
| Policy change | Access regression | Test as `authenticated` + `anon` in CI |

## Local workflow

```bash
supabase db reset          # dev: replay all migrations
supabase db diff -f name     # optional: capture dashboard experiments into SQL
supabase test db             # run pgTAP / SQL tests if configured
```

## CI gate ideas

- `supabase db lint` where available
- Parse migration SQL for `disable row level security`
- Require comment header on destructive DDL

## Self-hosted / sovereign deploy

Migrations must apply identically on:

- Managed Supabase (cloud)
- Self-hosted stack (Coolify)

Avoid cloud-only extensions without documenting the self-host alternative.

## References

- [Supabase migrations](https://supabase.com/docs/guides/cli/local-development#database-migrations)
- [rls-policies.md](rls-policies.md)
