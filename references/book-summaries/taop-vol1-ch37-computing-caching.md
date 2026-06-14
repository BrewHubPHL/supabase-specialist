---
source: "The Art of PostgreSQL, Vol. 1 — Ch 37: Computing and Caching in SQL"
topics: [views, materialized-views, cache-invalidation, triggers, refresh]
priority: high
added: 2026-06-14
---

## Summary

Views embed server-side computation without caching — always fresh, no invalidation problem. Materialized views snapshot query results into a table-like relation; they trade freshness for read speed and require an explicit **cache invalidation policy**. `CREATE TABLE AS` is the blunt snapshot approach; MVs add `REFRESH MATERIALIZED VIEW` and optional `CONCURRENTLY` (unique index required). Stale reads also exist on ordinary queries (snapshot isolation) — MVs extend TTL and make staleness obvious. Invalidation strategies: scheduled refresh (nightly, every N minutes via pg_cron), or event-driven refresh/triggers when sub-minute freshness is required (see Ch 38 cautions).

## Actionable rules

1. Start with a **view** when computation cost is acceptable at query time — single shared definition across app, reporting, and RPC consumers.
2. Promote to **materialized view** when read:write ratio is high and business accepts bounded staleness.
3. Put MVs in a dedicated schema (e.g. `cache`) separate from authoritative `public` tables.
4. Always define **how** and **when** refresh runs — document in migration comment + runbook.
5. Use `REFRESH MATERIALIZED VIEW CONCURRENTLY` on dashboards that must stay readable during refresh; requires unique index on MV.
6. Non-concurrent refresh locks out `SELECT` on the MV during rebuild — acceptable for nightly batch only.
7. For real-time counters at Twitter scale, MV minute-schedule may be too coarse — prefer append-only events + aggregate RPC or careful trigger design (not hot-row counter triggers).
8. Compare MV to live view with `EXCEPT` during incidents to quantify drift.

## Quotes / anchors

> "When using a view, there's no problem with cache invalidation, because nothing gets cached away."

> "Materialized view only extends the cache time to live… making the problem more obvious."

## Glossary additions

| Term | Definition |
|------|------------|
| Cache invalidation policy | Documented schedule or event that refreshes stale MV/table snapshots |
| CONCURRENTLY refresh | Rebuilds MV without blocking readers; requires unique index |
| Shared truth | One view/MV definition so all backends count metrics the same way |

## Cross-links

- Related pattern: [patterns/denormalization-caching.md](../../patterns/denormalization-caching.md)
- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md) — NOTIFY refresh worker; avoid counter triggers
- TAOP Ch 31: when to denormalize; Ch 38: trigger-based invalidation trade-offs
- Anti-pattern: NOTIFY as job queue in [anti-patterns.md](../../anti-patterns.md)
