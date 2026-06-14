---
source: "The Art of PostgreSQL, Vol. 1 — Ch 39: Listen and Notify"
topics: [notify, cache, concurrency, triggers]
priority: high
added: 2026-06-14
---

## Summary

PostgreSQL `LISTEN`/`NOTIFY` sends async messages (payload up to ~8KB, JSON-friendly) to connected clients. Fontaine uses it as an alternative to synchronous counter triggers: trigger calls `pg_notify` with a JSON payload; a single daemon listens and batch-updates cache tables with `ON CONFLICT DO UPDATE` — preserving insert scalability while maintaining denormalized counters. Notifications are **not a queue**: disconnected workers miss events; no durable queue semantics. Ideal for cache refresh where cold-start rebuild is acceptable. Driver support varies (JDBC polls; Go pq supports async).

## Actionable rules

1. Use NOTIFY for cache maintenance, not as a durable job queue — use SKIP LOCKED job tables or external queue for that.
2. Pattern: append-only writes → trigger `pg_notify(channel, json_payload)` → listener daemon merges cache with `ON CONFLICT DO UPDATE`.
3. Design for missed notifications: rebuild cache on worker start or periodic reconciliation.
4. Payload limit ~8KB — send IDs/deltas, not bulk row dumps.
5. Supabase Realtime is a different channel — don't conflate with `pg_notify` for server-side cache workers.
6. Same-transaction NOTIFY: duplicate payloads in one txn may dedupe per Postgres docs — batch carefully.

## Quotes / anchors

> "Notifications are only sent to connected client connections."

> "It is not possible to implement queueing correctly with PostgreSQL listen/notify feature."

## Glossary additions

| Term | Definition |
|------|------------|
| pg_notify | Sends async notification on a channel to listening sessions |
| Cache daemon pattern | Single listener serializes cache updates, avoiding hot-row trigger UPDATEs |

## Cross-links

- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md) — alternative to counter triggers
- Prior chapter: [taop-vol1-ch38-triggers.md](taop-vol1-ch38-triggers.md)
- Anti-pattern: using NOTIFY as job queue
