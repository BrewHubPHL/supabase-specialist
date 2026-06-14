---
source: "The Art of PostgreSQL, Volume 1 — Dimitri Fontaine"
topics: [postgres, sql, indexing, normalization, concurrency, rpc, jsonb, triggers, extensions, pg_trgm, pagination, security, timestamptz, window-functions, materialized-views, joins, dml, geospatial, data-types, nosql, batch, intarray, arrays, hstore, audit, knn, pgloader, earthdistance, ip4r, hll, analytics, data-modeling, orm]
priority: high
added: 2026-06-14
---

# TAOP Volume 1 — chapter index

**Buy the book:** [*The Art of PostgreSQL*](https://sales.theartofpostgresql.com/the-art-of-postgresql-book/) by Dimitri Fontaine (PDF/ePub; pay-what-you-want tiers).

Source PDF: `TAOP-Volume-1.pdf` (gitignored at repo root). Summaries here are agent-oriented distillations — not a substitute for the full text. Extracted with book-to-skill (PyPDF2, text mode). ~455 pages, ~139K tokens, 50 numbered sections.

## Summaries in this repo (50)

| Ch | Title | File | Status |
|----|-------|------|--------|
| 1.1–1.4, 1.7–1.8 | Factbook analytics (COPY, calendar, WoW) | [taop-vol1-ch01-factbook-analytics.md](taop-vol1-ch01-factbook-analytics.md) | done |
| 1.5–1.6 | SQL Injection & Prepared Statements | [taop-vol1-ch01-sql-injection-prepared.md](taop-vol1-ch01-sql-injection-prepared.md) | done |
| 2–3 | Software architecture & getting ready | [taop-vol1-ch02-postgres-architecture.md](taop-vol1-ch02-postgres-architecture.md) | done |
| 6 | psql REPL setup | [taop-vol1-ch06-psql-repl.md](taop-vol1-ch06-psql-repl.md) | done |
| 9 | Interview: Yohann Gabory | [taop-vol1-ch09-yohann-gabory-interview.md](taop-vol1-ch09-yohann-gabory-interview.md) | done |
| 10–13 | SQL toolbox basics (no `select *`) | [taop-vol1-part-iv-sql-basics.md](taop-vol1-part-iv-sql-basics.md) | done |
| 15 | GROUP BY, CTE, grouping sets | [taop-vol1-ch15-aggregates-grouping-sets.md](taop-vol1-ch15-aggregates-grouping-sets.md) | done |
| 16 | NULLs & three-valued logic | [taop-vol1-ch16-nulls.md](taop-vol1-ch16-nulls.md) | done |
| 4 | Business Logic | [taop-vol1-ch04-business-logic.md](taop-vol1-ch04-business-logic.md) | done |
| 7 | SQL is Code | [taop-vol1-ch07-sql-is-code.md](taop-vol1-ch07-sql-is-code.md) | done |
| 8 | Indexing Strategy | [taop-vol1-ch08-indexing-strategy.md](taop-vol1-ch08-indexing-strategy.md) | done |
| 14.4 | Keyset Pagination (No OFFSET) | [taop-vol1-ch14-keyset-pagination.md](taop-vol1-ch14-keyset-pagination.md) | done |
| 17 | Window Functions | [taop-vol1-ch17-window-functions.md](taop-vol1-ch17-window-functions.md) | done |
| 18 | Relations & Joins | [taop-vol1-ch18-joins-relations.md](taop-vol1-ch18-joins-relations.md) | done |
| 19 | Interview: Markus Winand | [taop-vol1-ch19-markus-winand-interview.md](taop-vol1-ch19-markus-winand-interview.md) | done |
| 20 | Serialization vs Transactions | [taop-vol1-ch20-serialization.md](taop-vol1-ch20-serialization.md) | done |
| 21 | Relational Theory | [taop-vol1-ch21-relational-theory.md](taop-vol1-ch21-relational-theory.md) | done |
| 22 | timestamptz & Ranges | [taop-vol1-ch22-timestamptz-ranges.md](taop-vol1-ch22-timestamptz-ranges.md) | done |
| 22 | PostgreSQL Data Types (catalog) | [taop-vol1-ch22-postgres-data-types.md](taop-vol1-ch22-postgres-data-types.md) | done |
| 23 | JSON / JSONB | [taop-vol1-ch23-jsonb.md](taop-vol1-ch23-jsonb.md) | done |
| 23 | Arrays, Composite, Enum | [taop-vol1-ch23-arrays-composite-enum.md](taop-vol1-ch23-arrays-composite-enum.md) | done |
| 24 | PostgreSQL Extensions (primer) | [taop-vol1-ch24-extensions-primer.md](taop-vol1-ch24-extensions-primer.md) | done |
| 25 | Interview: Grégoire Hubert | [taop-vol1-ch25-gregoire-hubert-interview.md](taop-vol1-ch25-gregoire-hubert-interview.md) | done |
| 26 | ORM & Data Modeling intro | [taop-vol1-ch26-orm-data-modeling.md](taop-vol1-ch26-orm-data-modeling.md) | done |
| 27 | Schema Design Tooling | [taop-vol1-ch27-schema-design-tooling.md](taop-vol1-ch27-schema-design-tooling.md) | done |
| 28 | Normalization | [taop-vol1-ch28-normalization.md](taop-vol1-ch28-normalization.md) | done |
| 29 | Geonames / Geospatial | [taop-vol1-ch29-geonames-geospatial.md](taop-vol1-ch29-geonames-geospatial.md) | done |
| 30 | Modelization Anti-Patterns | [taop-vol1-ch30-modelization-anti-patterns.md](taop-vol1-ch30-modelization-anti-patterns.md) | done |
| 31 | Denormalization | [taop-vol1-ch31-denormalization.md](taop-vol1-ch31-denormalization.md) | done |
| 32 | Not Only SQL | [taop-vol1-ch32-not-only-sql.md](taop-vol1-ch32-not-only-sql.md) | done |
| 33 | Relational + JSONB Strategy (interview) | [taop-vol1-ch33-relational-jsonb-strategy.md](taop-vol1-ch33-relational-jsonb-strategy.md) | done |
| 34 | Normalization Refactor (tweets) | [taop-vol1-ch34-normalization-refactor.md](taop-vol1-ch34-normalization-refactor.md) | done |
| 35 | Insert, Update, Delete | [taop-vol1-ch35-insert-update-delete.md](taop-vol1-ch35-insert-update-delete.md) | done |
| 36 | Isolation and Locking | [taop-vol1-ch36-isolation-locking.md](taop-vol1-ch36-isolation-locking.md) | done |
| 37 | Computing & Caching in SQL | [taop-vol1-ch37-computing-caching.md](taop-vol1-ch37-computing-caching.md) | done |
| 38 | Triggers | [taop-vol1-ch38-triggers.md](taop-vol1-ch38-triggers.md) | done |
| 39 | LISTEN / NOTIFY | [taop-vol1-ch39-listen-notify.md](taop-vol1-ch39-listen-notify.md) | done |
| 40 | Batch Update (MoMA) | [taop-vol1-ch40-batch-update-moma.md](taop-vol1-ch40-batch-update-moma.md) | done |
| 40 | Batch Update (ON CONFLICT) | [taop-vol1-ch40-batch-update-on-conflict.md](taop-vol1-ch40-batch-update-on-conflict.md) | done |
| 41 | Interview: Kris Jenkins | [taop-vol1-ch41-kris-jenkins-interview.md](taop-vol1-ch41-kris-jenkins-interview.md) | done |
| 42 | PostgreSQL Extensions | [taop-vol1-ch42-extensions.md](taop-vol1-ch42-extensions.md) | done |
| 43 | Auditing Changes with hstore | [taop-vol1-ch43-hstore-audit.md](taop-vol1-ch43-hstore-audit.md) | done |
| 44 | Last.fm Million Song Dataset | [taop-vol1-ch44-lastfm-dataset.md](taop-vol1-ch44-lastfm-dataset.md) | done |
| 45 | pg_trgm / Fuzzy Search | [taop-vol1-ch45-pg-trgm.md](taop-vol1-ch45-pg-trgm.md) | done |
| 46 | intarray Tag Search | [taop-vol1-ch46-intarray-tags.md](taop-vol1-ch46-intarray-tags.md) | done |
| 47 | Pub Names / kNN point | [taop-vol1-ch47-pub-names-knn.md](taop-vol1-ch47-pub-names-knn.md) | done |
| 48 | earthdistance / nearest pub miles | [taop-vol1-ch48-earthdistance.md](taop-vol1-ch48-earthdistance.md) | done |
| 49 | Geolocation with ip4r | [taop-vol1-ch49-geolocation-ip4r.md](taop-vol1-ch49-geolocation-ip4r.md) | done |
| 50 | HyperLogLog distinct counts | [taop-vol1-ch50-hyperloglog.md](taop-vol1-ch50-hyperloglog.md) | done |
| 51 | Interview: Craig Kerstiens | [taop-vol1-ch51-craig-kerstiens-interview.md](taop-vol1-ch51-craig-kerstiens-interview.md) | done |

## TOC corrections (don't trust chapter number guesses)

| Assumed | Actual in book |
|---------|----------------|
| Ch 24 = Data Modeling | **Ch 24** = PostgreSQL Extensions primer; **Part VI** modeling starts **Ch 26** |
| Ch 25 = Schema Design | **Ch 25** = Interview with Grégoire Hubert; **Ch 27** = Tooling for Database Modeling |
| Ch 43 = HyperLogLog | **Ch 43** = hstore auditing |
| Ch 44 = ip4r | **Ch 44** = Last.fm dataset |

## Coverage status

**Volume 1 complete** for all numbered chapters and interviews. Intentionally merged:

| Section | Notes |
|---------|-------|
| Ch 5 (Chinook app) | Covered by [taop-vol1-ch04-business-logic.md](taop-vol1-ch04-business-logic.md) + Ch 7 |
| Ch 11–12 (SQL catalog) | Merged into [taop-vol1-part-iv-sql-basics.md](taop-vol1-part-iv-sql-basics.md) |
| Ch 14 (LIMIT/OFFSET intro) | Superseded by [taop-vol1-ch14-keyset-pagination.md](taop-vol1-ch14-keyset-pagination.md) |
| Ch 27.1–27.3 | Merged into [taop-vol1-ch27-schema-design-tooling.md](taop-vol1-ch27-schema-design-tooling.md) |

## Promotion map

| TAOP topic | Promoted to |
|------------|-------------|
| Sandbox schema prototyping | `patterns/migrations.md` |
| ORM vs DB consistency model | `patterns/migrations.md`, `anti-patterns.md` |
| SQL vs app control flow (Hubert) | `anti-patterns.md` (Active Record) |
| Extension discovery / pg_stat_statements | `patterns/migrations.md`, `patterns/postgres-boundaries.md` |
| Citus scale-out threshold | `patterns/postgres-boundaries.md` |
| earthdistance / `<@>` miles | `patterns/geospatial-types.md`, `anti-patterns.md` |
| ip4r + GeoLite pgloader | `patterns/geospatial-types.md`, `patterns/batch-ingestion.md` |
| HyperLogLog buffer + union | `patterns/denormalization-caching.md`, `anti-patterns.md` |
| Relational theory / type domains | `patterns/data-types.md`, `patterns/query-optimization.md` |
| hstore audit triggers | `patterns/migrations.md`, `anti-patterns.md` |
| Last.fm pgloader / COPY | `patterns/batch-ingestion.md` |
| Pub names kNN GiST | `patterns/geospatial-types.md` |
| Transactional vs serialization | `patterns/postgres-boundaries.md` |
| Arrays, GIN tags | `patterns/data-types.md` |
| MoMA batch refresh | `patterns/batch-ingestion.md` |
| Golden record / data-first design | `SKILL.md`, `patterns/migrations.md` |
| intarray tag search | `patterns/full-text-search.md` |
| Factbook calendar / WoW lag | `patterns/window-functions.md`, `patterns/batch-ingestion.md` |
| psql REPL workflow | `patterns/migrations.md` |
| GROUP BY / FILTER / EXCEPT tests | `patterns/query-optimization.md` |
| NULL / IS DISTINCT FROM | `patterns/data-types.md` |
| No select * in app code | `anti-patterns.md`, `patterns/query-optimization.md` |
| Declarative SQL mindset | `patterns/query-optimization.md` |
| Type catalog (boolean, serial, encoding) | `patterns/data-types.md` |
| NoSQL / jsonb staging / scale-out | `patterns/postgres-boundaries.md` |
| Joins, lateral, relation model | `patterns/joins-relations.md` |
| RETURNING, bulk DML, optimistic update | `patterns/rpc-atomic-operations.md` |
| Keyset pagination | `patterns/pagination.md` |
| Window functions | `patterns/window-functions.md` |
| Denormalization, MV cache | `patterns/denormalization-caching.md` |
| timestamptz, ranges, exclusion | `patterns/migrations.md` |
| pg_trgm | `patterns/full-text-search.md` |
| Extensions | `patterns/migrations.md` |

Run `node scripts/validate-skill.mjs` after adding files.
