---
source: "The Art of PostgreSQL, Vol. 1 — Ch 27: Tooling for Database Modeling"
topics: [migrations, sandbox, schema-design, mvp, lateral]
priority: high
added: 2026-06-14
---

## Summary

Database schema is **versioned SQL in git** — same lifecycle as application code. Prototype with `psql`: use a **`sandbox` schema** (not a separate DB) when you need to join against existing tables; use a separate DB only for full isolation. Iterate with `begin; … DDL + seed + test queries; rollback;` — DDL is transactional in Postgres, so draft scripts rerun without manual cleanup. Fontaine walks a forum MVP (categories, articles, comments): random data via `generate_series` + helper functions, discover missing `pubdate` columns, `drop schema cascade`, v2 schema, then prove the main user story as **one SQL query** (nested lateral top-N per category + top-3 comments per article). Add indexes after query works (~500 ms → ~150 ms). Good v1: normalized enough, main use case in one query, editable workflows — ship as migration file.

## Actionable rules

1. Store schema as `.sql` files in repo — `\i schema.sql` at psql; same files become Supabase migrations.
2. Prototype loop: `begin` → create schema/tables → seed → run acceptance queries → `rollback` → edit → repeat.
3. Prefer `create schema sandbox; set search_path to sandbox` over new database when joining to prod-like tables.
4. Seed realistic volume early (`generate_series`, lorem helpers) — performance surprises at 50k rows, not 5.
5. Write the **hardest MVP query** before calling schema done — nested lateral top-N is a common acceptance test.
6. Add indexes after query shape stabilizes — `article(pubdate)`, `comment(article)`, `comment(pubdate)`.
7. When requirements change mid-draft, `drop schema sandbox cascade` beats incremental patch archaeology.
8. Visual ER tools are documentation — source of truth stays SQL migrations.
9. Promote sandbox → `supabase/migrations/` with RLS policies before exposing to clients.

## Quotes / anchors

> "The database schema is living with your application and business and as such it needs versioning and maintenance."

> "Here, it is schema versioning in production, and also versioning of the source code of your database schema."

## Glossary additions

| Term | Definition |
|------|------------|
| Sandbox schema | Isolated namespace for draft DDL that can still join public tables |
| Acceptance query | SQL that must run acceptably fast for MVP to ship |
| DDL transaction script | Single file with begin/rollback for iterative modeling |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md)
- Lateral top-N: [patterns/joins-relations.md](../../patterns/joins-relations.md), [patterns/window-functions.md](../../patterns/window-functions.md)
- Indexing: [taop-vol1-ch08-indexing-strategy.md](taop-vol1-ch08-indexing-strategy.md)
- Normalization: [taop-vol1-ch28-normalization.md](taop-vol1-ch28-normalization.md)
