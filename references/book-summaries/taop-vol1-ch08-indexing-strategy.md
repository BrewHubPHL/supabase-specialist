---
source: "The Art of PostgreSQL, Vol. 1 — Ch 8: Indexing Strategy"
topics: [indexing, query-optimization, btree, gist, gin]
priority: high
added: 2026-06-14
---

## Summary

PostgreSQL auto-creates indexes only for correctness constraints (PRIMARY KEY, UNIQUE, EXCLUDE) because MVCC requires non-MVCC index probes to detect concurrent duplicate inserts. All performance indexes are the developer's responsibility. Indexes never change query semantics — only access path. Each index adds write amplification on INSERT/UPDATE/DELETE, so indexing everything is infeasible; prioritize queries with strict latency SLAs. PostgreSQL ships multiple access methods (B-tree default, GiST, SP-GiST, GIN, BRIN, Hash), each suited to different data shapes and operators.

## Actionable rules

1. Expect implicit B-tree indexes on PRIMARY KEY, UNIQUE, and EXCLUDE constraints — do not duplicate them manually.
2. Index for measured slow queries, not speculatively — tie index creation to EXPLAIN plans and application SLAs.
3. Remember indexes are maintained transactionally with DML — every extra index is ongoing write cost.
4. Choose access method by data type and operator: B-tree for scalar ordering, GiST/GIN for geometry/full-text/ranges, BRIN for naturally ordered large tables.
5. The query author owns index selection — PostgreSQL will not infer performance indexes from schema alone.
6. Before adding partial or expression indexes in Supabase migrations, confirm the query pattern is stable and high-traffic.

## Quotes / anchors

> "An index cannot alter the result of a query. An index only provides another access method to the data."

> "Unless you have infinite IO bandwidth and storage capacity, it is not feasible to index everything in your database."

## Glossary additions

| Term | Definition |
|------|------------|
| Access method | Index algorithm API (B-tree, GiST, GIN, etc.) pluggable per data type |
| Index maintenance cost | Extra WAL and page writes on every DML touching indexed columns |

## Cross-links

- Related pattern: [patterns/query-optimization.md](../../patterns/query-optimization.md)
- Related pattern: [patterns/migrations.md](../../patterns/migrations.md) — index creation in migrations
