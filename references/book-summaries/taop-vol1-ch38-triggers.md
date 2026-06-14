---
source: "The Art of PostgreSQL, Vol. 1 — Ch 38: Triggers"
topics: [triggers, concurrency, counters, cache]
priority: high
added: 2026-06-14
---

## Summary

Row triggers run inside the firing transaction — trigger failure aborts the whole transaction. Fontaine demonstrates transactional event-driven counter maintenance: an `AFTER INSERT` trigger that turns each activity insert into an `UPDATE` on a shared counter row (daily or per-message). This is easy to write but destroys write concurrency (hot-row locking) and can race on upsert-without-ON-CONFLICT (duplicate PK on concurrent first-of-day inserts). The fix for upsert races is `INSERT ... ON CONFLICT DO UPDATE` inside the trigger — but per-row counter triggers still serialize writers on the same message/day. Better: append-only event tables + aggregate on read, NOTIFY + external daemon, or batch recompute — not synchronous counter triggers on hot paths.

## Actionable rules

1. Treat synchronous counter-maintaining triggers as a scalability anti-pattern — every insert becomes an update on a shared row.
2. If a trigger must upsert a summary row, use `ON CONFLICT DO UPDATE` — never UPDATE-then-INSERT without conflict handling (race on empty table).
3. Prefer append-only fact tables + periodic/materialized aggregates over live counter triggers for high-write workloads (Supabase Realtime/webhook bursts).
4. Triggers that transform INSERT → UPDATE on the same key undo concurrency wins from event-log modeling (see Ch 36).
5. For cache maintenance at scale: trigger → `pg_notify` → single daemon/worker updates cache (Ch 39 pattern), not inline counter UPDATE in trigger.
6. Ship trigger functions in migrations with `SET search_path = public`; test under concurrent load, not single-session psql.
7. Event triggers (DDL hooks) are Postgres-specific — useful for audit/migration guardrails on self-hosted stacks; row triggers remain the default concern.

## Quotes / anchors

> "Turning an insert into an update with contention on a single row is never a good idea. It's even a classic anti-pattern."

> "This implementation is totally killing any ambitions we might have had about concurrency and scalability properties of our model, in a single trigger. Yet it's easy to write such a trigger, so it's seen a lot in the wild."

## Glossary additions

| Term | Definition |
|------|------------|
| Counter trigger anti-pattern | AFTER INSERT trigger that UPDATEs a shared aggregate row per event |
| Transactional event-driven processing | Side effects in triggers committed or rolled back with the firing DML |

## Cross-links

- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md) — ON CONFLICT, activity-log pattern
- Anti-pattern: [anti-patterns.md](../../anti-patterns.md) — counter triggers
- Prior chapter: [taop-vol1-ch36-isolation-locking.md](taop-vol1-ch36-isolation-locking.md)
