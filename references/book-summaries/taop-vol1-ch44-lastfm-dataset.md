---
source: "The Art of PostgreSQL, Vol. 1 — Ch 44: Last.fm Million Song Dataset"
topics: [copy, pgloader, etl, tags, indexing]
priority: medium
added: 2026-06-14
---

## Summary

The Million Song / Last.fm tag dataset demonstrates two bulk-load paths: **pgloader** from SQLite (~9.6M rows via streaming COPY in ~3.5 min) and **COPY from application code** parsing JSON inside a zip without extracting files to disk. SQLite `ROWID` columns don't migrate — add `serial`/`bigserial` or explicit PKs. The tag model (`tags`, `tids`, `tid_tag`) powers classic joins; regex tag search (`tags.tag ~* 'setzer'`) took ~395 ms without a supporting index. Enriching tracks via JSON COPY adds human-readable `artist`/`title` to opaque track IDs. Sets up Ch 45 (pg_trgm) and Ch 46 (intarray) for tag search at scale.

## Actionable rules

1. Prefer pgloader for SQLite → Postgres one-shot migrations — it reads `sqlite_master`, streams COPY, rebuilds indexes.
2. After pgloader from SQLite, replace implicit ROWID with explicit `serial` or business PK before joining to app schema.
3. Stream large parses to Postgres via driver COPY API (`open-db-writer` / pipe / `copyFrom`) — not row-by-row INSERT.
4. JSON-in-zip: parse in memory, COPY rows as parsed — avoids client-side temp files; server still persists via COPY.
5. Tag regex filters without indexes are fine for exploration, not production — add GIN/trgm/intarray before shipping search.
6. Model tags relationally (`tag`, junction `tid_tag`) when tags are shared across entities — arrays suit simpler cases (Ch 23).
7. Create indexes after bulk load when possible — pgloader `drop indexes` during import is the same principle.
8. Document pgloader command in repo (`scripts/` or migration README) for reproducible open-data ingest.

## Quotes / anchors

> "pgloader extracted the table and index definitions from the SQLite database … and migrated the data in a streaming fashion to PostgreSQL, using the COPY protocol."

> "All you need is for your PostgreSQL driver of choice to expose the PostgreSQL COPY protocol."

## Glossary additions

| Term | Definition |
|------|------------|
| tid / tid_tag | Last.fm track id and track–tag association tables |
| COPY streaming | Bulk load protocol — orders of magnitude faster than INSERT loops |
| pgloader LOAD ARCHIVE | Import from zip + transform columns in flight (see Ch 49 GeoLite) |

## Cross-links

- Related pattern: [patterns/batch-ingestion.md](../../patterns/batch-ingestion.md)
- Tag search: [taop-vol1-ch46-intarray-tags.md](taop-vol1-ch46-intarray-tags.md), [taop-vol1-ch45-pg-trgm.md](taop-vol1-ch45-pg-trgm.md)
- Extensions: [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md)
