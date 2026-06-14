# Supabase Specialist — Navigation Guide

## Structure

```
supabase-specialist/
├── SKILL.md              # Entry point — load first
├── AGENTS.md             # This file
├── README.md             # Human install docs
├── anti-patterns.md      # Consolidated "never do this"
├── patterns/             # On-demand production patterns
├── references/           # Links, glossary, book summaries
├── examples/             # Integration walkthroughs
├── brew-hub-overrides/   # Optional product-specific layer
└── scripts/              # Validation helpers
```

## Usage

1. Read `SKILL.md` for routing, principles, and specialist handoffs.
2. Load **one** `patterns/*.md` file matching the task — avoid reading the whole tree.
3. Check `anti-patterns.md` before approving migrations or RLS changes.
4. For cross-stack work, read `examples/brew-hub-integration.md` then invoke the partner specialist.

## Pattern priority

| Priority | Category | Files |
|----------|----------|-------|
| 1 — CRITICAL | Security & RLS | `patterns/rls-policies.md`, `patterns/dual-client-auth.md` |
| 2 — CRITICAL | Connections | `patterns/connection-pooling.md` |
| 3 — HIGH | Atomicity | `patterns/rpc-atomic-operations.md` |
| 4 — HIGH | Schema lifecycle | `patterns/migrations.md`, `patterns/data-types.md` |
| 5 — HIGH | Batch ingest / catalog sync | `patterns/batch-ingestion.md` |
| 5 — MEDIUM | Postgres boundaries | `patterns/postgres-boundaries.md` |
| 5 — MEDIUM | Joins | `patterns/joins-relations.md` |
| 6 — MEDIUM | Query perf | `patterns/query-optimization.md` |
| 6 — MEDIUM | Fuzzy / catalog search | `patterns/full-text-search.md` |
| 7 — MEDIUM | Pagination | `patterns/pagination.md` |
| 8 — MEDIUM | Window analytics | `patterns/window-functions.md` |
| 9 — MEDIUM | Denormalization / MV / HLL cache | `patterns/denormalization-caching.md` |
| 10 — LOW | Geo (point/GiST) | `patterns/geospatial-types.md` |

## When to apply

- New tables, policies, indexes, or migrations
- supabase-js client architecture in serverless or Next.js
- Slow query investigation or connection exhaustion
- Webhook / payment idempotency design
- Book chapter ingestion into `references/book-summaries/`

## Operating principles

The fleet-wide philosophy (zero-trust the client, fail closed, idempotency on the money
path, etc.) lives in [PRINCIPLES.md](PRINCIPLES.md). Apply it on top of the domain
patterns in this repo.
