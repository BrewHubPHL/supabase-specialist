# Book summaries

Drop **one file per chapter** (or per book section) here. Do not paste entire books into `SKILL.md`.

## Template

Copy this into `references/book-summaries/<source-slug>.md`:

```markdown
---
source: "Book Title — Chapter N: Chapter Name"
topics: [rls, indexing]
priority: high
added: 2026-06-14
---

## Summary

3–5 sentences capturing the chapter's core argument.

## Actionable rules

1. Rule statement → promoted to `patterns/<file>.md` when adopted
2. ...

## Quotes / anchors

> Optional short quote (fair use) with page number.

## Glossary additions

| Term | Definition |
|------|------------|

## Cross-links

- Related pattern: [patterns/rls-policies.md](../../patterns/rls-policies.md)
- Anti-pattern: [anti-patterns.md](../../anti-patterns.md#trusting-client-supplied-identity)
```

## Suggested sources (community)

| Book / resource | Suggested files |
|-----------------|-----------------|
| *The Art of PostgreSQL*, Vol. 1 (Fontaine) | [taop-vol1-index.md](taop-vol1-index.md) — PDF gitignored at repo root; [buy the book](https://sales.theartofpostgresql.com/the-art-of-postgresql-book/) |
| *Designing Data-Intensive Applications* | `ddia-ch2-data-models.md`, `ddia-ch7-transactions.md` |
| *PostgreSQL 14/15 Administration* | `pg-admin-indexing.md`, `pg-admin-vacuum.md` |
| Supabase official guides | Link in `official-docs-links.md`; summarize only non-obvious ops lore |

## Promotion workflow

```
book summary → patterns/ (if durable) → anti-patterns/ (if mistake) → SKILL.md (one-line pointer only)
```

Run `node scripts/validate-skill.mjs` after adding files.
