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
```

## User-owned rows

```sql
create policy "Users read own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users insert own orders"
  on public.orders for insert
  to authenticated
  with check (user_id = auth.uid());
```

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
    where user_id = auth.uid() and active = true
  );
$$;

create policy "Staff read all orders"
  on public.orders for select
  to authenticated
  using (public.is_staff());
```

## Index policy columns

```sql
create index orders_user_id_idx on public.orders (user_id);
```

RLS that calls `auth.uid()` on a million-row table without an index on `user_id` scans the heap.

## Service role bypass

The `service_role` key **bypasses RLS**. That is a feature for controlled server writes — not a shortcut for reads in user flows. See [dual-client-auth.md](dual-client-auth.md).

## Testing checklist

- [ ] Query as `authenticated` user A — cannot see user B rows
- [ ] Query as `anon` — only intended public rows visible
- [ ] `insert`/`update` with forged `user_id` in payload — rejected by `WITH CHECK`
- [ ] `EXPLAIN` on policy-filtered query uses index, not seq scan

## References

- [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [anti-patterns.md](../anti-patterns.md) — application-only filtering
