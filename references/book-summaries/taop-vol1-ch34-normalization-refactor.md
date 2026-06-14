---
source: "The Art of PostgreSQL, Vol. 1 — Ch 34: Another Small Application"
topics: [normalization, schema-refactor, tweets, concurrency, import]
priority: high
added: 2026-06-14
---

## Summary

Flat CSV tweet import violates 1NF–3NF: duplicated user attrs on every message, transitive deps (`country`/`place` from location, `hour` from `date`), separate lat/lon instead of `point`. Consequences: updating a user's bio touches every historical tweet row (or stale bios on old tweets); concurrent updates collide on shared denormalized rows. Refactor path: `tweet.users` + `tweet.message` → junction tables for `follower`, `list`, `membership`; replace counter columns with relationship tables; `timestamptz` + `point`; geo enrichment via separate geonames schema (Ch 29).

## Actionable rules

1. Never ship production tables mirroring CSV/Excel layout — normalize before RLS and indexes.
2. Split entity attrs from event/message rows (2NF) — user profile ≠ tweet content.
3. Remove transitive deps (3NF) — derive place/country via join to geo reference, not duplicated columns.
4. Replace `date` + `hour` with single `timestamptz`.
5. Replace `latitude`/`longitude` floats with `point` ([patterns/geospatial-types.md](../../patterns/geospatial-types.md)).
6. Replace follower/following **counts** with `follower(follower, following)` junction when relationships matter.
7. Normalization reduces concurrent hot-row updates — aligns with MVCC-friendly writes.

## Quotes / anchors

> "Each time a user changes his or her bio, we will have to go edit the user's bio in every tweet ever posted."

> "From a concurrency standpoint, a normalized schema helps to avoid concurrent update activity on the same rows."

## Glossary additions

| Term | Definition |
|------|------------|
| CSV anti-pattern | Import schema copied verbatim into production tables |
| Junction table | M:N relationship (`follower`, `membership`) |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md)
- Related: [taop-vol1-ch28-normalization.md](taop-vol1-ch28-normalization.md)
- Anti-pattern: flat import in [anti-patterns.md](../../anti-patterns.md)
