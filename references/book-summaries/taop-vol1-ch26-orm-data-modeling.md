---
source: "The Art of PostgreSQL, Vol. 1 — Ch 26: Object Relational Mapping (+ Part VI intro)"
topics: [data-modeling, orm, consistency, workflows]
priority: high
added: 2026-06-14
---

## Summary

Part VI opens with Fred Brooks: **show the tables** — schema should make the business obvious. A good model keeps simple cases simple SQL and hard cases still possible (Alan Kay). Ch 26 separates **application object models** (workflows, UI, user stories) from **database models** (consistent world snapshot, invoicing/VAT, cross-module truth). One monolithic app object model → monolith and technical debt. ORM temptation violates DRY between app and DB, but they serve different purposes: transient workflows vs durable relations. Transactions + RDBMS enforce systemic consistency; app code consumes snapshots. Database modeling is validated by writing real SQL against user stories at the psql prompt — not ER diagrams alone.

## Actionable rules

1. **Separate concerns:** user workflows in app layer; invariants, money, tenancy, and shared facts in Postgres.
2. Don't mirror the entire app object graph in one DB schema — marketplace listing model ≠ invoicing model; join in SQL when needed.
3. Test schema fitness by writing MVP queries before locking migrations — if the query is impossible or slow, revisit tables first.
4. Schema trade-offs are query-shape trade-offs — wrong normalization level makes some reports painful by design.
5. Avoid maintaining identical structure in ORM entities and tables "for DRY" — different lifecycles (Brooks: tables reveal the model).
6. Use transactions at boundaries where multiple tables must move together — don't split atomic business steps across HTTP calls without idempotency.
7. supabase-js is a client, not the model — RPC + migrations define truth; generated types follow schema, not the reverse.

## Quotes / anchors

> "Show me your tables, and I won't usually need your flowcharts; they'll be obvious." — Fred Brooks

> "Simple things should be simple, complex things should be possible." — Alan Kay (via Fontaine)

> "Your relational database management system is meant to be part of your application design, ensuring a consistent world at all times."

## Glossary additions

| Term | Definition |
|------|------------|
| Workflow model | App-layer objects tied to user stories and UI flows |
| Consistency model | DB-layer relations enforcing cross-module business rules |
| Schema fitness test | Prove design with SQL for real user stories before shipping |

## Cross-links

- Related pattern: [patterns/migrations.md](../../patterns/migrations.md)
- Normalization: [taop-vol1-ch28-normalization.md](taop-vol1-ch28-normalization.md)
- ORM alternative: [taop-vol1-ch25-gregoire-hubert-interview.md](taop-vol1-ch25-gregoire-hubert-interview.md)
- Golden record: [taop-vol1-ch41-kris-jenkins-interview.md](taop-vol1-ch41-kris-jenkins-interview.md)
