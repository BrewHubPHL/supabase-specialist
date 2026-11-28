# Migrations

**Impact:** HIGH  
**Tags:** migrations, schema, ci, rollback, jsonb, extensions

## Principles

1. **Git is the schema source of truth** — not the Supabase dashboard.
2. **Migrations are forward-only** in production; write compensating migrations instead of editing history.
3. **RLS ships with the table** — never add a user-facing table in one PR and policies in a follow-up.
4. **Extensions ship in SQL** — `CREATE EXTENSION` in migrations, not dashboard-only toggles (TAOP Ch 42; for git-reproducible sovereignty).
5. **Grants ship with the table** — every `CREATE TABLE` (and every new function) carries explicit `GRANT`s in the same migration. Do not rely on auto-grants (see the template below).

## File naming

```
supabase/migrations/20260614000000_create_orders.sql
```

Timestamp prefix ensures ordering. One logical change per file when possible.

## Schema prototyping (TAOP Ch 27)

Iterate on draft DDL in a **sandbox schema** before promoting to `public` migrations:

```sql
begin;

create schema if not exists sandbox;
set search_path to sandbox, public;

-- draft tables, FKs, seed data
insert into category (name) values ('news'), ('sport');
-- … generate_series seeds at realistic volume …

-- acceptance query: must run acceptably before ship
select c.name, a.title, count(cm.*)
from category c
left join article a on a.category_id = c.id
left join comment cm on cm.article_id = a.id
group by c.id, a.id
limit 10;

rollback;  -- edit script and \i again until satisfied
```

| Choice | When |
|--------|------|
| `sandbox` schema | Join against existing `public` tables while drafting |
| Separate database | Full isolation — cannot cross-join other DBs |
| `drop schema sandbox cascade` | Reset draft after committed test data |

Promote to `supabase/migrations/` with RLS before exposing via PostgREST. See [taop-vol1-ch27-schema-design-tooling.md](../references/book-summaries/taop-vol1-ch27-schema-design-tooling.md).

## psql interactive workflow (TAOP Ch 6)

Draft and debug SQL in psql before committing to migrations or RPCs:

```text
# ~/.psqlrc (interactive only — not for CI/report scripts)
\set ON_ERROR_STOP on
\set ON_ERROR_ROLLBACK interactive
\x auto
```

| Setting | Purpose |
|---------|---------|
| `ON_ERROR_ROLLBACK interactive` | Failed stmt rolls back to implicit savepoint; rest of transaction continues |
| Prompt `*` | Open transaction — type `begin` before mutating |
| `--no-psqlrc` | Batch reports / `psql -f` in CI — no interactive rollback |

See [taop-vol1-ch06-psql-repl.md](../references/book-summaries/taop-vol1-ch06-psql-repl.md).

## ORM vs database model (TAOP Ch 26)

App object models serve **workflows**; Postgres schema serves **cross-module consistency** (invoicing, tenancy, money). Don't DRY-map the entire app graph into tables — validate schema by writing SQL for real user stories first ([taop-vol1-ch26-orm-data-modeling.md](../references/book-summaries/taop-vol1-ch26-orm-data-modeling.md)).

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

-- Grants = which roles reach the table over the Data API. RLS = which rows.
grant select, insert, update, delete on public.orders to service_role;  -- always: server handlers
grant select on public.orders to authenticated;                          -- only what the app needs
-- grant select on public.orders to anon;                                -- only if intended
-- identity/serial PK? also: grant usage, select on sequence public.<table>_id_seq to service_role;

alter table public.orders enable row level security;

create policy "Users read own orders"
  on public.orders for select to authenticated
  using (user_id = (select auth.uid()));

-- policies for insert/update as needed
```

**Why the GRANTs:** Supabase has stopped auto-granting `SELECT/INSERT/UPDATE/DELETE` on new `public` tables (and `USAGE/SELECT` on new sequences) to `anon`, `authenticated` and `service_role`. It was the default for new projects from 2026-05-30 and was applied to existing projects on 2026-10-30 ([discussion #45329](https://github.com/orgs/supabase/discussions/45329); Supabase "Securing your API" guide). A table without grants answers `42501` to PostgREST for **every** role. `service_role` bypasses RLS, not grants, so server handlers break too, not just the browser. Existing tables keep the grants they already had.

- Self-hosted stacks and older Postgres images may still auto-grant. Do not rely on either behaviour: write the grants explicitly so the same migration behaves the same on cloud and self-hosted.
- Function `EXECUTE` defaults are a separate problem. Lock down every `SECURITY DEFINER` function per [rpc-atomic-operations.md](rpc-atomic-operations.md#rpc-permissions).
- Wrap `auth.uid()` as `(select auth.uid())` in policies ([rls-policies.md](rls-policies.md)).

## Extension pinning (TAOP Ch 42)

Extensions are **per-database**. Shared libraries must exist on the host (self-host: `postgresql-contrib-<major>` package).

```sql
-- 20260616000000_extensions.sql
-- Self-host prerequisite: postgresql-contrib installed in Postgres image
-- Coolify/Hetzner: verify before first deploy

create schema if not exists extensions;

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;  -- exclusion constraints (TAOP Ch 22)
-- create extension if not exists "uuid-ossp" with schema extensions;  -- prefer gen_random_uuid() in core

comment on extension pg_trgm is 'Fuzzy search — see patterns/full-text-search.md';
```

**Checklist**

| Step | Action |
|------|--------|
| 1 | Confirm extension in `pg_available_extensions` on staging |
| 2 | Pin `CREATE EXTENSION` in migration (idempotent `if not exists`) |
| 3 | Use `with schema extensions` — keeps `public` clean on Supabase |
| 4 | Document OS package deps in migration comment for self-host |
| 5 | Avoid cloud-only extensions without documented fallback |

Query installed vs available:

```sql
select name, installed_version, default_version
from pg_available_extensions
where name in ('pg_trgm', 'pgcrypto', 'postgis')
order by name;
```

Third-party extensions (PostGIS, citus, pg_partman) — verify independently on managed **and** Coolify before adopting.

**Discovery (TAOP Ch 51):** search by problem ("approximate distinct postgres"), not extension name — [pgxn.org](https://pgxn.org/), GitHub, Postgres Weekly.

**Observability:** enable `pg_stat_statements` early — most valuable extension for app developers without deep internals ([query-optimization.md](query-optimization.md)).

## Hybrid jsonb columns (TAOP Ch 23)

Start with typed columns + optional extension field — not a schemaless document table:

```sql
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id),
  status text not null,
  metadata jsonb not null default '{}'::jsonb  -- rare / evolving fields only
);
```

### Promote jsonb keys to columns

When a key in `metadata` appears in every query, migrate it out:

```sql
-- 20260615000000_promote_org_id_from_metadata.sql

alter table public.orders add column org_id uuid;

update public.orders
set org_id = (metadata->>'org_id')::uuid
where metadata ? 'org_id';

alter table public.orders
  alter column org_id set not null,
  add constraint orders_org_id_fkey foreign key (org_id) references public.orgs (id);

create index orders_org_id_idx on public.orders (org_id);

-- Optional: strip promoted key from jsonb
update public.orders
set metadata = metadata - 'org_id'
where metadata ? 'org_id';
```

Add RLS policies and indexes on the new column in the same migration. (Grants are per table, so a new column on an existing table inherits them. Column-level grants are the exception.)

## Timestamps & ranges (TAOP Ch 22)

**Always `timestamptz`** — same 8-byte storage as `timestamp`; stored in UTC.

```sql
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  slot tstzrange not null,
  created_at timestamptz not null default now()
);

create index bookings_org_slot_idx
  on public.bookings using gist (org_id, slot);

-- Non-overlapping slots per org (requires btree_gist)
alter table public.bookings
  add constraint bookings_no_overlap
  exclude using gist (org_id with =, slot with &&);
```

Rate/validity windows pattern:

```sql
create table public.rates (
  currency text not null,
  validity daterange not null,
  rate numeric not null,
  exclude using gist (currency with =, validity with &&)
);
```

Use `'[)'` bounds (inclusive start, exclusive end) for half-open intervals. Display local time in Next.js; store UTC in Postgres.

## Dangerous operations playbook

| Operation | Risk | Mitigation |
|-----------|------|------------|
| `add column not null` | Table rewrite / lock | Add nullable → backfill → set NOT NULL |
| `create index concurrently` | — | Use `concurrent` on large prod tables |
| `drop column` | App breakage | Two-phase: stop writing, deploy, then drop |
| Policy change | Access regression | Test as `authenticated` + `anon` in CI |
| `create table` without `GRANT` | `42501` for every role, `service_role` included | Explicit grants in the same migration; CI check for them |
| `drop function` + `create function` | Default `EXECUTE` grants come back | Repeat the REVOKE/GRANT pair in the same migration |
| `alter column ... type jsonb` | Rewrite + lock | Batch during maintenance window; validate `@>` queries after |
| `drop extension` | Breaks dependent objects | Audit `\dx+`; drop dependents first |

## SQL as code & testing (TAOP Ch 7)

RPCs and complex queries are application logic — store them in git, review like code, test like code.

**Style (team defaults)**

- Lowercase keywords; one major clause per line
- Explicit `ORDER BY created_at, id` — never `ORDER BY 2`
- Meaningful table aliases; avoid `NATURAL JOIN` and implicit joins in `WHERE`

**Traceability**

Set `application_name` on server clients so slow queries map to modules in `pg_stat_activity`:

```typescript
createClient(url, key, {
  db: { schema: 'public' },
  global: { headers: { 'X-Client-Info': 'orders-api' } },
});
// Or Postgres connection string: ?application_name=orders_api
```

**CI testing options**

| Tool | Use |
|------|-----|
| `supabase test db` | pgTAP tests under `supabase/tests/` |
| pgTAP + `pg_prove` | `results_eq('select …', $$values …$$)` for RPC output |
| RegreSQL / `.sql` + `.out` | Regression diff on fixture DB |

Minimal pgTAP example:

```sql
-- supabase/tests/orders_rpc_test.sql
begin;
select plan(1);
select results_eq(
  $$ select status from public.get_order_status('00000000-0000-0000-0000-000000000001') $$,
  $$ values ('pending'::text) $$,
  'get_order_status returns seeded row'
);
select * from finish();
rollback;
```

Run: `supabase test db` after `supabase db reset`.

## Change audit with hstore (TAOP Ch 43)

Generic row audit for catalog/batch refreshes — schema-flexible via hstore diff:

```sql
create extension if not exists hstore with schema extensions;

create table public.audit_log (
  id bigint generated always as identity primary key,
  change_date timestamptz not null default now(),
  schema_name name not null,
  table_name name not null,
  before hstore,
  after hstore
);

create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  insert into public.audit_log (schema_name, table_name, before, after)
  values (tg_table_schema, tg_table_name, hstore(old), hstore(new));
  return new;
end;
$$;

create trigger artists_audit
  after update on public.artists
  for each row execute function public.audit_row_change();
```

Diff changed fields only: `select after - before as diff from public.audit_log …`. Reconstruct typed OLD row: `populate_record(null::public.artists, before)`.

**Caution:** audit tables grow without retention policy; don't attach to high-frequency hot paths without archival strategy ([anti-patterns.md](../anti-patterns.md)).

## Local workflow

```bash
supabase db reset          # dev: replay all migrations
supabase db diff -f name     # optional: capture dashboard experiments into SQL
supabase test db             # run pgTAP / SQL tests if configured
```

## CI gate ideas

- `supabase db lint` where available
- Parse migration SQL for `disable row level security`
- Fail CI when a `CREATE TABLE` has no matching `GRANT … TO service_role` (plus a sequence grant for identity/serial columns)
- Fail CI when a `SECURITY DEFINER` function has no `REVOKE … FROM public, anon, authenticated`
- Require comment header on destructive DDL
- Fail CI if migration uses `create extension` not present in `pg_available_extensions` on test image

## Self-hosted / sovereign deploy

Migrations must apply identically on:

- Managed Supabase (cloud)
- Self-hosted stack (Coolify)

Extension parity is part of the contract — document required contrib packages in migration headers. Dashboard-only extension enable is a **kill switch violation** (not reproducible from git).

Grant parity is part of it too. Cloud Supabase no longer auto-grants new tables; a self-hosted stack may still do so, depending on its image and default privileges. Explicit `GRANT`s in every migration make both behave the same. Test a new table as `anon`, `authenticated` and `service_role` on each target.

## References

- [Supabase migrations](https://supabase.com/docs/guides/cli/local-development#database-migrations)
- [TAOP Ch 27](../references/book-summaries/taop-vol1-ch27-schema-design-tooling.md) — sandbox prototyping loop
- [TAOP Ch 6](../references/book-summaries/taop-vol1-ch06-psql-repl.md) — psql REPL workflow
- [TAOP Ch 51](../references/book-summaries/taop-vol1-ch51-craig-kerstiens-interview.md) — extension discovery, pg_stat_statements
- [TAOP Ch 43](../references/book-summaries/taop-vol1-ch43-hstore-audit.md) — hstore audit triggers
- [TAOP Ch 42](../references/book-summaries/taop-vol1-ch42-extensions.md) — extension model, contrib packages
- [TAOP Ch 7](../references/book-summaries/taop-vol1-ch07-sql-is-code.md) — SQL style, pgTAP, application_name
- [TAOP Ch 22](../references/book-summaries/taop-vol1-ch22-timestamptz-ranges.md) — timestamptz, ranges, exclusion
- [TAOP Ch 23](../references/book-summaries/taop-vol1-ch23-jsonb.md) — hybrid jsonb, promotion
- [TAOP Ch 28](../references/book-summaries/taop-vol1-ch28-normalization.md) — constraints, surrogate keys
- [data-types.md](data-types.md) — type selection, hybrid jsonb (TAOP Ch 22, 33)
- [full-text-search.md](full-text-search.md) — pg_trgm after extension migration
- [rls-policies.md](rls-policies.md)
