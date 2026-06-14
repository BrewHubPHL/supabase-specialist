# Glossary

| Term | Definition |
|------|------------|
| **RLS** | Row Level Security — Postgres feature filtering rows per session role/policy |
| **Anon key** | Public Supabase API key; security depends entirely on RLS |
| **Service role** | Server-only key that bypasses RLS — treat like root |
| **Supavisor** | Supabase connection pooler (successor to PgBouncer on hosted) |
| **Transaction mode** | Pooler mode returning connections after each transaction — best for serverless |
| **Session mode** | Pooler mode holding connection for client session — needed for some prepared statements |
| **SECURITY DEFINER** | Function runs with owner privileges — audit `search_path` |
| **SECURITY INVOKER** | Function runs with caller privileges — default for user-scoped RPCs |
| **Advisory lock** | App-level mutex via `pg_advisory_lock` — no dummy rows required |
| **SKIP LOCKED** | `FOR UPDATE SKIP LOCKED` — queue workers don't block each other |
| **Keyset pagination** | Cursor-based paging using indexed column — avoids large offsets |
| **BOLA** | Broken Object Level Authorization — accessing another user's objects by ID tampering |
| **SSOT** | Single Source of Truth — in this stack philosophy, Postgres owns business state |
