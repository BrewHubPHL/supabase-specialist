---
source: "The Art of PostgreSQL, Vol. 1 — Ch 20: Serialization and Deserialization"
topics: [transactions, storage, architecture, lisp]
priority: medium
added: 2026-06-14
---

## Summary

RDBMS are often mislabeled as "storage" for marshaling in-memory objects. Fontaine argues Postgres is a **transactional system** — consistency, constraints, concurrent access — not a serialize/deserialize layer like Lisp's print/read cycle or a distributed file store. Application object graphs belong in app memory; durable business facts belong in normalized Postgres with ACID.

## Actionable rules

1. Don't choose Postgres (or any RDBMS) primarily to persist serialized app objects — use it for queryable, constrained relational data.
2. Separate concerns: object serialization (JSON/msgpack in app/API) vs **golden record** in Postgres ([patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)).
3. When integrating ORMs, still model tables/constraints in SQL migrations — not opaque blob columns for entire entities.
4. File/object blobs → object storage; metadata + RLS → Postgres.

## Quotes / anchors

> "We should talk about transactional systems rather than storage when we want to talk about RDBMS."

> "Storing and retrieving values out of and back into memory isn't a problem for which you need a database system."

## Glossary additions

| Term | Definition |
|------|------------|
| Transactional system | ACID + query language + constraints — not a blob store |
| Golden record | Authoritative facts in Postgres (Kris Jenkins, Ch 41) |

## Cross-links

- Related pattern: [patterns/postgres-boundaries.md](../../patterns/postgres-boundaries.md)
- Related pattern: [patterns/data-types.md](../../patterns/data-types.md) — typed columns vs jsonb blobs
- TAOP Ch 41: Postgres as design tool + storage engine
