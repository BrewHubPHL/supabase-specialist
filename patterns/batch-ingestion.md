# Batch Ingestion & Refresh

**Impact:** HIGH  
**Tags:** etl, copy, upsert, cron, staging

For periodic full-file or large delta loads (catalog sync, open data, partner feeds) — not single-row API writes.

## MoMA pattern (TAOP Ch 40)

```sql
begin;

create temp table batch (like public.artists including all) on commit drop;

-- Local: \copy batch from 'artists.csv' csv header
-- Supabase: client-side COPY ... FROM STDIN through a pg driver (or psql \copy) from a job/worker;
-- server-side COPY FROM 'file' / pg_read_file need superuser and are not available on managed Supabase

with upd as (
  update public.artists a
  set name = b.name,
      bio = b.bio,
      updated_at = now()
  from batch b
  where a.external_id = b.external_id
    and (a.name, a.bio) is distinct from (b.name, b.bio)
  returning a.external_id
),
ins as (
  insert into public.artists (external_id, name, bio)
  select b.external_id, b.name, b.bio
  from batch b
  where not exists (
    select 1 from public.artists a where a.external_id = b.external_id
  )
  on conflict (external_id) do nothing
  returning external_id
)
select (select count(*) from upd) as updates,
       (select count(*) from ins) as inserts;

commit;
```

## Checklist

| Step | Action |
|------|--------|
| 1 | Stable business PK on target (`external_id`, not row order) |
| 2 | Stage in `TEMP` or `staging.*` schema — never mutate live without diff |
| 3 | Skip unchanged rows (`IS DISTINCT FROM`) |
| 4 | Single transaction per batch run |
| 5 | Log `updates` / `inserts` counts |
| 6 | RLS: run as service role or `SECURITY DEFINER` with narrow scope |

## Concurrency

Two concurrent batch jobs can both try to insert the same new PK:

| Fix | When |
|-----|------|
| `INSERT … ON CONFLICT DO NOTHING` | Idempotent cron overlap OK |
| `pg_advisory_xact_lock(hashtext('batch:artists'))` inside the batch RPC | One worker at a time |
| `LOCK TABLE artists IN SHARE ROW EXCLUSIVE MODE` | Heavy batch window |

For Supabase cron/Edge jobs, take `pg_advisory_xact_lock` (or `pg_try_advisory_xact_lock` to skip an overlapping run) inside the one RPC that runs the batch. Never take a session lock in one `rpc()` call and release it in another ([rpc-atomic-operations.md](rpc-atomic-operations.md)).

## Supabase / serverless

- **pg_cron** or scheduled Edge Function calls one RPC: `refresh_artists_batch()`.
- Large files: stream them with `COPY … FROM STDIN` (pg driver COPY API or `psql \copy`) from a worker/job holding a direct or session-pooler connection, not row-by-row supabase-js. Storage objects are not files the database server can read, and server-side `COPY FROM 'file'` / `pg_read_file` need superuser (or `pg_read_server_files`), which managed Supabase's `postgres` role does not have. Alternative: an Edge Function reads the file from Storage and feeds a staging RPC in batches.
- Don't hold advisory locks across HTTP calls — entire batch in one DB transaction/RPC.

## GeoLite / zip archive via pgloader (TAOP Ch 49)

`LOAD ARCHIVE` from MaxMind (or any versioned zip) with column transforms:

```sql
-- geolite.sql run BEFORE LOAD
create extension if not exists ip4r with schema extensions;
create schema if not exists geolite;
-- location + blocks tables, gist on blocks.iprange
```

```lisp
LOAD ARCHIVE
FROM 'https://…/GeoLite2-City-CSV.zip'
INTO postgresql://…
BEFORE LOAD EXECUTE 'geolite.sql'
LOAD CSV FROM FILENAME MATCHING ~/GeoLiteCity-Location.csv/
  … INTO geolite.location (… location point using (format nil "(~a,~a)" longitude latitude) …)
AND LOAD CSV FROM FILENAME MATCHING ~/GeoLiteCity-Blocks.csv/
  … INTO geolite.blocks (iprange ip4r using (ip-range startIpNum endIpNum), locId …)
WITH drop indexes, skip header = 2, …;
```

`FILENAME MATCHING` survives dated directory names in zip. Re-run on refresh; document license/terms separately.

## SQLite / open-data via pgloader (TAOP Ch 44)

One-liner SQLite → Postgres with streaming COPY and index rebuild:

```bash
pgloader /tmp/source.db "postgresql://postgres:…@db…:5432/postgres"
```

pgloader reads SQLite catalog, migrates rows via COPY (~9M rows in minutes). After migrate:

- Replace SQLite `ROWID` with explicit PK/`serial` if app joins depend on it
- Add indexes **after** load when not using pgloader's built-in rebuild

## JSON zip → COPY from app (TAOP Ch 44)

Parse JSON inside zip in application memory; stream rows via driver COPY API — no temp files on client. Same pattern for OSM XML SAX → COPY (Ch 47). Supabase: run from a worker/job with a direct or session-pooler Postgres connection using `COPY FROM STDIN` (an RPC cannot receive a COPY stream; send batched rows to a staging RPC instead).

## vs `ON CONFLICT DO UPDATE`

| Pattern | Use |
|---------|-----|
| MoMA update+insert CTE | Full file refresh; skip unchanged rows cheaply |
| Single `INSERT … ON CONFLICT DO UPDATE` | Streaming upserts, webhooks, idempotent API |

See [rpc-atomic-operations.md](rpc-atomic-operations.md).

## References

- [TAOP Ch 49](../references/book-summaries/taop-vol1-ch49-geolocation-ip4r.md) — GeoLite zip, ip4r transforms
- [TAOP Ch 44](../references/book-summaries/taop-vol1-ch44-lastfm-dataset.md) — pgloader SQLite, JSON zip COPY
- [TAOP Ch 40](../references/book-summaries/taop-vol1-ch40-batch-update-moma.md)
- [TAOP Ch 40 ON CONFLICT](../references/book-summaries/taop-vol1-ch40-batch-update-on-conflict.md)
- [migrations.md](migrations.md) — staging schema, COPY
- [postgres-boundaries.md](postgres-boundaries.md)
