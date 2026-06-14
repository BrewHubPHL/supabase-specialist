---
source: "The Art of PostgreSQL, Vol. 1 — Ch 9: Interview with Yohann Gabory"
topics: [django, orm, constraints, jsonb, consistency, raw-sql]
priority: medium
added: 2026-06-14
---

## Summary

Django expert Yohann Gabory argues that **data confidence** is non-negotiable: if you're willing to lose data, the app has no value. Coherence belongs in the database — triggers, check constraints, procedures — not only in Python. Schemaless NoSQL avoids early modeling pain but creates eventual-consistency nightmares; **jsonb/hstore** offer flexible staging with a path to rigid constraints later. PostgreSQL's rich types (arrays, ranges, timestamptz) map cleanly to Python; Django migrations can embed raw SQL functions in Git. On ORMs: use Django's ORM for simple CRUD and hydration, but always know the generated SQL (`.query.sql_with_params()`), write **your own** manager methods with crafted raw SQL for complex paths, and never expect the ORM to manage indexes or replace SQL thinking. RDBMS agnosticism is a myth — pick Postgres and use its features.

## Actionable rules

1. Enforce invariants with DB constraints/triggers; don't rely on framework validation alone.
2. Start flexible (jsonb extension fields), promote hot keys to typed columns when query patterns stabilize.
3. ORM for trivial `get`/`filter`; raw SQL or SQL functions for aggregations, reporting, and consistency-critical paths.
4. Dev and prod on the same engine (Postgres everywhere) — SQLite dev hides production capabilities.
5. Inspect ORM output before shipping; treat ORM as object↔row translator, not a query optimizer.

## Quotes / anchors

> "If you are ready to lose some data then your data has no value."

> "So yes, use your ORM. Not the one from Django. Yours!"

## Glossary additions

| Term | Definition |
|------|------------|
| Flexible-then-rigid | jsonb/hstore for POC → constraints + typed columns at maturity |

## Cross-links

- Related: [taop-vol1-ch25-gregoire-hubert-interview.md](taop-vol1-ch25-gregoire-hubert-interview.md) — SQL vs app control flow
- Anti-pattern: [anti-patterns.md](../../anti-patterns.md) — Active Record as sole data access
- Pattern: [patterns/data-types.md](../../patterns/data-types.md) — jsonb hybrid strategy
- Pattern: [patterns/migrations.md](../../patterns/migrations.md) — SQL functions in migrations
