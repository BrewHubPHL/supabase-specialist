# Row-Level Security Policies

**Impact:** CRITICAL  
**Tags:** rls, security, multi-tenant

## Principle

RLS is the primary authorization boundary. Application filters are UX convenience, not security.

## Baseline table setup

```sql
alter table public.orders enable row level security;
alter table public.orders force row level security;

-- Default deny: no policy = no access (for non-owner roles)

-- Grants decide WHICH ROLES reach the table over the Data API; RLS decides WHICH ROWS.
grant select, insert, update, delete on public.orders to service_role;
grant select, insert on public.orders to authenticated;  -- only what the policies below allow
-- grant select on public.orders to anon;                -- only if anon is meant to read
```

New Supabase tables in `public` no longer get automatic grants (see [migrations.md](migrations.md#table-creation-template)). Without a grant, PostgREST answers `42501` for every role, `service_role` included: it bypasses RLS, not grants. Ship grants, RLS and policies in the same migration.

## User-owned rows

```sql
create policy "Users read own orders"
  on public.orders for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users insert own orders"
  on public.orders for insert
  to authenticated
  with check (user_id = (select auth.uid()));
```

Wrap `auth.uid()` / `auth.jwt()` (and definer helpers) in `(select …)`. Postgres then evaluates it once per statement as an InitPlan instead of once per row. Supabase's performance advisor flags the bare form (`auth_rls_initplan`), and its RLS guide shows large speedups on big tables. Use the wrap only when the value does not depend on the row.

## Staff elevation via SECURITY DEFINER helper

```sql
create or replace function public.is_staff()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.staff_profiles
    where user_id = (select auth.uid()) and active = true
  );
$$;

-- SECURITY DEFINER: revoke the defaults, then grant only to the roles whose policies call it
revoke all on function public.is_staff() from public, anon, authenticated;
grant execute on function public.is_staff() to authenticated;

create policy "Staff read all orders"
  on public.orders for select
  to authenticated
  using ((select public.is_staff()));
```

Every `SECURITY DEFINER` function needs the REVOKE/GRANT pair. On Supabase a new function is executable by `PUBLIC` and by `anon` / `authenticated` by name, so `revoke … from public` alone is not enough. Repeat the pair after a `DROP` + `CREATE`. Details: [rpc-atomic-operations.md](rpc-atomic-operations.md#rpc-permissions). Supabase also suggests keeping definer helpers in a non-exposed schema (for example `private`), so they are not callable over `/rpc`.

## Index policy columns

```sql
create index orders_user_id_idx on public.orders (user_id);
```

RLS that calls `auth.uid()` on a million-row table without an index on `user_id` scans the heap. Index the column **and** wrap the function call as `(select auth.uid())`. They fix different costs.

## Service role bypass

The `service_role` key **bypasses RLS**. That is a feature for controlled server writes — not a shortcut for reads in user flows. See [dual-client-auth.md](dual-client-auth.md).

## Testing checklist

- [ ] Query as `authenticated` user A — cannot see user B rows
- [ ] Query as `anon` — only intended public rows visible
- [ ] Table has explicit `GRANT`s for each role that should reach it (no grant = `42501`)
- [ ] Every `SECURITY DEFINER` helper: `revoke … from public, anon, authenticated` + a narrow `grant execute`
- [ ] Policies use `(select auth.uid())`, not bare `auth.uid()`
- [ ] `insert`/`update` with forged `user_id` in payload — rejected by `WITH CHECK`
- [ ] `EXPLAIN` on policy-filtered query uses index, not seq scan

## References

- [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [anti-patterns.md](../anti-patterns.md) — application-only filtering
