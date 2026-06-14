---
source: "The Art of PostgreSQL, Vol. 1 — Ch 32: Not Only SQL"
topics: [nosql, jsonb, durability, synchronous_commit, scale-out, citus, schemaless]
priority: medium
added: 2026-06-14
---

## Summary

NoSQL systems relax ACID (transactions, joins, constraints, durability) to scale distributed write/read. Postgres can emulate schemaless workloads via `jsonb` + GIN (`@>`) but **schema lives in application code** — zero normal forms, zero long-term data quality unless you add constraints later. Use jsonb document tables only when quality requirements are truly minimal (imports, card catalogs). Durability is tunable per role/session via `synchronous_commit` (trade crash safety for write throughput). Native Postgres scale-out requires extensions/forks (Citus, BDR) or logical replication + app-aware routing — not transparent sharding. BrewHub default: Postgres remains authoritative; external stores are edge/cache/analytics exceptions.

## Actionable rules

1. Postgres-first for business data — constraints, RLS, joins, backups ([patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)).
2. Schemaless `jsonb` table (`data jsonb` only) — acceptable for bulk import staging; normalize or hybrid-schema before production.
3. Split giant JSON with `jsonb_each` / `jsonb_array_elements` + `CREATE TABLE AS` — still add PKs and indexes after split.
4. `synchronous_commit = off` only for explicitly disposable writes (metrics, scratch) — never payments/orders without documented policy.
5. Scale-out: try single-instance tuning first (indexes, pooler, MV); then Citus/logical repl with eyes open on backup/isolation limits.
6. Federated multi-region: app routes writes to regional primary; global reporting via logical replication — not magic transparent sharding.

## Quotes / anchors

> "There’s no such thing as a schemaless design actually. What it means is that the name and type of the document properties are hard-coded into the application code."

> "Only use this approach when you have zero data quality requirements."

## Glossary additions

| Term | Definition |
|------|------------|
| synchronous_commit | Per-transaction durability vs performance knob at commit |
| Schemaless (NoSQL) | Schema enforced in app code, opaque to DB |
| Scale-out | Add nodes for read/write capacity — Postgres needs extensions/federation |

## Cross-links

- Related pattern: [patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)
- Related pattern: [patterns/data-types.md](../../patterns/data-types.md)
- Anti-pattern: document-only tables in [anti-patterns.md](../../anti-patterns.md)
