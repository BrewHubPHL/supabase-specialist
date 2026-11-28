# Glossary

| Term | Definition |
|------|------------|
| **RLS** | Row Level Security — Postgres feature filtering rows per session role/policy |
| **Anon key** | Legacy JWT-based public Supabase API key (role `anon`); security depends entirely on RLS. Being replaced by the publishable key; Supabase says legacy keys work until the end of 2026 |
| **Service role** | Legacy JWT-based server-only key (role `service_role`) that bypasses RLS — treat like root. Being replaced by the secret key |
| **Publishable key** | `sb_publishable_…` — the replacement for the anon key; safe in client code, RLS-governed. Not a JWT: send in the `apikey` header only |
| **Secret key** | `sb_secret_…` — the replacement for the service-role key; backend only, bypasses RLS. Not a JWT: never send as `Authorization: Bearer` or decode it |
| **Data API grants** | Table/function privileges (`GRANT`) that decide which roles reach an object over PostgREST/GraphQL; RLS then decides which rows. New `public` tables get none automatically |
| **Supavisor** | Supabase connection pooler (successor to PgBouncer on hosted) |
| **Transaction mode** | Pooler mode returning connections after each transaction — best for serverless (Supabase port 6543); no prepared statements or session state |
| **Session mode** | Pooler mode holding connection for client session — supports prepared statements; Supabase's IPv4 route (port 5432 on the shared pooler) |
| **SECURITY DEFINER** | Function runs with owner privileges — pin `search_path`, `revoke … from public, anon, authenticated`, grant `EXECUTE` narrowly |
| **SECURITY INVOKER** | Function runs with caller privileges — default for user-scoped RPCs |
| **Advisory lock** | App-level mutex via `pg_advisory_lock` (session) or `pg_advisory_xact_lock` (transaction). Through PostgREST or a transaction pooler, use only the `xact` form inside one RPC |
| **SKIP LOCKED** | `FOR UPDATE SKIP LOCKED` — queue workers don't block each other |
| **Keyset pagination** | Cursor-based paging using indexed column — avoids large offsets |
| **BOLA** | Broken Object Level Authorization — accessing another user's objects by ID tampering |
| **SSOT** | Single Source of Truth — in this stack philosophy, Postgres owns business state |
