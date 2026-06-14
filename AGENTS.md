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
| 4 — HIGH | Schema lifecycle | `patterns/migrations.md` |
| 5 — MEDIUM | Query perf | `patterns/query-optimization.md` |

## When to apply

- New tables, policies, indexes, or migrations
- supabase-js client architecture in serverless or Next.js
- Slow query investigation or connection exhaustion
- Webhook / payment idempotency design
- Book chapter ingestion into `references/book-summaries/`
