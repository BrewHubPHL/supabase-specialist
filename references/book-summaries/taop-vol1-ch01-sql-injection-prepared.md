---
source: "The Art of PostgreSQL, Vol. 1 — Ch 1.5–1.6: SQL Injection & Prepared Statements"
topics: [security, sql-injection, prepared-statements, rpc]
priority: high
added: 2026-06-14
---

## Summary

SQL injection occurs when the parser treats user input as part of the query text. PostgreSQL's extended query protocol sends the SQL string and parameters in separate messages (PARSE/BIND/EXECUTE), making injection impossible when used correctly. Never concatenate user input into SQL in application code or ORMs that inline parameters. Prefer server-side prepared statements or driver APIs that bind parameters separately (libpq `PQexecParams`, protocol extended query). supabase-js/PostgREST parameterize filters and RPC args by default — risk shifts to hand-written SQL in migrations, Edge Functions, and `execute_sql` paths.

## Actionable rules

1. Never build SQL by string-concatenating user input — in app code, RPC bodies, or LLM-generated queries.
2. Use driver/protocol separation: query text static, values bound as parameters.
3. In PL/pgSQL RPCs, use `$1`, `$2` parameters — not `format()` with unchecked user strings unless strictly validated.
4. supabase-js `.eq()`, `.rpc()` are parameterized via PostgREST — safe for values; table/column names are not user-supplied.
5. Audit custom SQL paths: raw `postgres` driver, `execute_sql`, admin scripts, and ORMs configured to inline literals.
6. `SECURITY DEFINER` RPCs still need parameter binding — definer elevates privilege, not injection immunity for dynamic SQL built from args.

## Quotes / anchors

> "Never build a query string by concatenating your query arguments directly into your query strings."

> "When the SQL query string lives in your application code, and the user-supplied parameters are sent separately on the network, there's no way that the SQL parsing engine might get confused."

## Glossary additions

| Term | Definition |
|------|------------|
| Extended query protocol | PARSE/BIND/EXECUTE — separates SQL text from bound parameters |
| Server-side prepared statement | SQL `PREPARE`/`EXECUTE` or protocol-level prepared statement reuse |

## Cross-links

- Related pattern: [patterns/dual-client-auth.md](../../patterns/dual-client-auth.md) — safe client/RPC usage
- Anti-pattern: [anti-patterns.md](../../anti-patterns.md) — dynamic SQL concatenation
- Related pattern: [patterns/rls-policies.md](../../patterns/rls-policies.md) — authorization layer complements binding
