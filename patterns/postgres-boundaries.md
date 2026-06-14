# Postgres Boundaries (When Not to Force Everything in SQL)

**Impact:** MEDIUM  
**Tags:** nosql, jsonb, durability, scale-out, sovereignty

Postgres is the **default authority** for BrewHub — RLS, migrations in git, self-host parity. TAOP Ch 32 maps where relaxations and external systems still have a place.

## Postgres-first (default)

| Need | Postgres |
|------|----------|
| User/tenant data | Normalized tables + RLS |
| Atomic payments/inventory | RPC + constraints |
| Search | `pg_trgm` / FTS + RPC |
| Reporting cache | Materialized views ([denormalization-caching.md](denormalization-caching.md)) |
| Audit | Append-only tables / archive jsonb |

Don't use Postgres as a generic object serialization store — use typed tables + constraints; blobs go to object storage ([postgres-boundaries.md](postgres-boundaries.md), TAOP Ch 20).

## Acceptable Postgres relaxations

### Staging jsonb (zero quality bar)

Bulk import before normalization:

```sql
create table staging.raw_import (id bigserial primary key, payload jsonb not null);

-- Split later
create table public.products as
select (elem->>'sku')::text as sku, elem as data
from staging.raw_import, jsonb_array_elements(payload->'items') elem;
```

Promote to typed schema + constraints before exposing to users. **Not** a production API surface.

### `synchronous_commit` tiers

Only with explicit policy — never default for money paths:

| Role / session | Setting | Use |
|----------------|---------|-----|
| `critical` | `on` / `remote_apply` | Orders, payments |
| `app` | default | Normal OLTP |
| `metrics` | `off` | Disposable telemetry (accept loss on crash) |

Document in runbook; use separate DB role or connection string.

### Scale-out (after single-node tuning)

Order of escalation:

1. Indexes, query rewrite, pooler, read replicas for reporting
2. Materialized views / batch aggregates
3. **Citus** / **BDR** / logical replication — app must know routing; backups harder

Postgres 10+ logical replication: regional write + global read replica — not transparent sharding. Citus typical entry ~100GB+ when indexes/query rewrite/pooler/replicas are exhausted (TAOP Ch 51).

### Extension strategy (TAOP Ch 51)

| Tier | Examples | Rule |
|------|----------|------|
| Always enable | `pg_stat_statements` | Slow-query triage without deep internals |
| Contrib + managed parity | `pg_trgm`, `pgcrypto`, `cube`, `earthdistance` | Pin in migrations after staging check |
| Problem-driven | HLL, ip4r, PostGIS | Find by use case; verify cloud + self-host |
| Scale-out | Citus | Last resort after single-node optimization |

Search pgxn.org / GitHub by **problem**, not extension name.

## When external stores are OK

| Store | Role | Postgres remains |
|-------|------|------------------|
| CDN / edge cache | Static catalog, short TTL | Source of truth in DB |
| Object storage (S3/R2) | Files, images | Metadata + RLS in `storage.objects` |
| Redis (optional) | Ephemeral session cache | Durable state in Postgres |
| Warehouse (BigQuery, etc.) | Analytics export | OLTP stays in Postgres |

Avoid duplicating authoritative business state in document DBs — ToroDB/Álvaro interview: relational wins for analytics and constraints ([taop-vol1-ch33-relational-jsonb-strategy.md](../references/book-summaries/taop-vol1-ch33-relational-jsonb-strategy.md)).

## Anti-patterns

- Production API on single-column `jsonb` table — schema in app only
- `synchronous_commit = off` on payment webhook path
- Citus/sharding before measuring single-node p95

See [anti-patterns.md](../anti-patterns.md).

## References

- [TAOP Ch 20](../references/book-summaries/taop-vol1-ch20-serialization.md) — transactional vs storage
- [TAOP Ch 51](../references/book-summaries/taop-vol1-ch51-craig-kerstiens-interview.md) — extensions as platform, Citus, pg_stat_statements
- [TAOP Ch 32](../references/book-summaries/taop-vol1-ch32-not-only-sql.md)
- [data-types.md](data-types.md) — hybrid jsonb
- [connection-pooling.md](connection-pooling.md)
- [migrations.md](migrations.md) — sovereign DDL in git
