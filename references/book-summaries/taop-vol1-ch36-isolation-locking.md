---
source: "The Art of PostgreSQL, Vol. 1 — Ch 36: Isolation and Locking"
topics: [concurrency, transactions, locking, isolation]
priority: high
added: 2026-06-14
---

## Summary

Fontaine contrasts two designs for tweet retweet/favorite counters: (1) `UPDATE ... SET rts = rts + 1` — correct but row-lock bound under concurrent hot-key traffic; (2) append-only activity log with `INSERT INTO activity` — no row contention because each action creates a new tuple, at the cost of expensive aggregate reads. The chapter demonstrates modeling for concurrency: prefer inserts over in-place counter updates when many writers target the same row. SSI (Serializable Snapshot Isolation) is noted as Postgres's serializable mode. Poor unique constraints on high-frequency inserts (e.g. microsecond timestamps) can cause spurious duplicate-key errors under load.

## Actionable rules

1. Hot-row counter updates serialize writers — for high-concurrency counters, consider event/activity tables or atomic RPCs with advisory locks.
2. `INSERT` into new rows avoids lock contention that `UPDATE` on shared rows creates — trade read complexity for write scalability.
3. Design unique constraints on append-only logs carefully — `(id, timestamptz, action)` at microsecond precision can collide under burst traffic.
4. Model concurrency at design time (transaction boundaries), not only when load testing fails — but validate with benchmarks on realistic data.
5. For Supabase RPCs handling concurrent merges, prefer `INSERT ... ON CONFLICT` or advisory locks over read-modify-write in application code.

## Quotes / anchors

> "The insert has no concurrency because it targets a row that doesn't exist yet."

> "Retweeting has to wait until all concurrent retweets are done" — describing UPDATE-based counter contention.

## Glossary additions

| Term | Definition |
|------|------------|
| Hot row | A tuple receiving concurrent UPDATEs, causing lock queueing |
| Activity log pattern | Append-only event table replacing in-place counter mutations |

## Cross-links

- Related pattern: [patterns/rpc-atomic-operations.md](../../patterns/rpc-atomic-operations.md)
- Related pattern: [patterns/dual-client-auth.md](../../patterns/dual-client-auth.md) — service-role RPCs for controlled writes
