---
source: "The Art of PostgreSQL, Vol. 1 — Ch 42: What's a PostgreSQL Extension?"
topics: [extensions, self-hosting, contrib, pg_trgm]
priority: high
added: 2026-06-14
---

## Summary

PostgreSQL extensions bundle SQL objects (types, operators, functions, index access methods) into installable units via `CREATE EXTENSION`. Extensions are **per-database**; shared libraries are OS-level (install `postgresql-contrib` on Debian/self-host). Contrib extensions (`pg_trgm`, `pgcrypto`, `hstore`, etc.) ship with Postgres but require the contrib package on the host. Third-party extensions (PostGIS, citus, pg_partman) have independent release cycles — verify on both managed Supabase and Coolify/Hetzner before depending on them. Extensions exist so `pg_dump`/`pg_restore` and migrations can replay cleanly — ship `CREATE EXTENSION` in versioned SQL, not dashboard-only toggles.

## Actionable rules

1. Pin extensions in migrations: `create extension if not exists pg_trgm with schema extensions;` — same replay on cloud and self-host.
2. Query availability: `select * from pg_available_extensions;` before designing features that depend on an extension.
3. Install OS packages on self-host: `postgresql-contrib-<version>` (Debian/apt.postgresql.org) — extension SQL alone is not enough if `.so` is missing.
4. Prefer contrib extensions with broad support (`pg_trgm`, `pgcrypto`, `uuid-ossp`/`pgcrypto`) over niche PGXN-only modules unless you document a fallback.
5. Inspect installed objects: `\dx+ extension_name` in psql — understand operators/index classes before writing queries.
6. Test extension quality yourself — PGXN listing ≠ production guarantee; TAOP covers extensions known to be reliable.
7. For sovereign stacks: document which extensions are required in README/migration header; failing `CREATE EXTENSION` should fail deploy, not silently skip.

## Quotes / anchors

> "Extensions were added to PostgreSQL in 9.1: being able to seamlessly pg_dump and pg_restore your database when it's using an external module."

> "Make sure the operating system package for contribs is always deployed everywhere you're using PostgreSQL."

## Glossary additions

| Term | Definition |
|------|------------|
| contrib | Official extensions bundled separately from core, installed via OS contrib package |
| Operator class | Glue registering index access methods for extension operators (e.g. `gin_trgm_ops`) |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — extension pinning
- Related pattern: [patterns/full-text-search.md](../../patterns/full-text-search.md) — pg_trgm usage
- Self-host handoff: `coolify-hetzner-specialist` — contrib packages on Postgres container
