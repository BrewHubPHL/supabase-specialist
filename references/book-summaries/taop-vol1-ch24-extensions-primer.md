---
source: "The Art of PostgreSQL, Vol. 1 — Ch 24: PostgreSQL Extensions (short primer)"
topics: [extensions, contrib]
priority: low
added: 2026-06-14
---

## Summary

Brief pointer chapter before Part VI: install **`postgresql-contrib`** on every dev and prod host from day one — hstore, ltree, earthdistance, intarray, pg_trgm, etc. Diagnostic contribs should be trusted packages already on the server when incidents hit. Full treatment is in Ch 42 (extension model, PGXN, authoring) and Ch 51 (ecosystem interview). This chapter is primarily a bridge; prefer [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md) for actionable rules.

## Actionable rules

1. Deploy `postgresql-contrib-<major>` alongside Postgres on self-host — don't wait for first incident.
2. Know contrib names early: pg_trgm, hstore, earthdistance+cube, intarray — map to later TAOP chapters.
3. See Ch 42 for `CREATE EXTENSION` in migrations and availability checks.

## Cross-links

- Full chapter: [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md)
- Pattern: [patterns/migrations.md](../../patterns/migrations.md)
- Interview: [taop-vol1-ch51-craig-kerstiens-interview.md](taop-vol1-ch51-craig-kerstiens-interview.md)
