---
source: "The Art of PostgreSQL, Vol. 1 — Ch 51: Interview with Craig Kerstiens"
topics: [extensions, citus, pg_stat_statements, hll, scale-out, managed-vs-self-host]
priority: high
added: 2026-06-14
---

## Summary

Craig Kerstiens (Citus Data, ex-Heroku Data) calls the **extension API** Postgres's biggest advance in a decade — hstore, PostGIS, HyperLogLog, etc. turn Postgres into a **data platform**, not just a relational store. Extensions let core move slower while contrib/PGXN incubates faster. Top picks: **pg_stat_statements** (essential app-level DB observability), **Citus** (horizontal scale past ~100GB / single-node limits — sharded under the hood), **HyperLogLog** (composable approximate uniques). Discover extensions by **problem search** ("Postgres approximate distinct"), not name — pgxn.org, GitHub, Postgres Weekly. Managed cloud trade-off: supported extensions are low-risk; unsupported ones force self-manage vs feature value decision.

## Actionable rules

1. Enable **pg_stat_statements** on every serious project — first step before guessing slow queries ([patterns/query-optimization.md](../../patterns/query-optimization.md)).
2. Search extensions by **problem**, not technology name — document findings in migration comments.
3. Before depending on an extension, verify **`pg_available_extensions`** on Supabase staging **and** self-host Coolify image.
4. Mature supported extensions (pg_trgm, pgcrypto, contrib geo): use freely when parity confirmed.
5. Bleeding-edge / niche PGXN modules: weigh managed support vs self-host burden ([patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)).
6. **Citus** when single-node tuning (indexes, MVs, pooler, read replicas) is exhausted — not first lever.
7. HyperLogLog for analytics uniques at scale — pairs with Ch 50 buffer/merge pattern.
8. Extension ecosystem is strategic — pin versions and test restore (`pg_dump`/`db reset`) with extensions enabled.

## Quotes / anchors

> "The extension APIs and growing ecosystem of extensions are the biggest advancement to Postgres in probably the last 10 years."

> "pg_stat_statements is easily the most powerful extension for an application developer without having to understand deep database internals."

> "I would likely never search for HyperLogLog, but a search for Postgres approximate count or approximate distincts would yield it pretty quickly."

## Glossary additions

| Term | Definition |
|------|------------|
| PGXN | PostgreSQL Extension Network — extension discovery |
| Citus | Sharding extension for horizontal Postgres scale-out |
| Extension maturity spectrum | Contrib/managed-supported vs bleeding-edge self-managed |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md), [patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)
- HLL: [taop-vol1-ch50-hyperloglog.md](taop-vol1-ch50-hyperloglog.md)
- Extensions deep dive: [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md)
