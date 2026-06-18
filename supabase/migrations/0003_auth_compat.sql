-- ============================================================================
-- RoutePulse Logistics — auth/private compatibility shim (migration 0003)
--
-- WHY THIS EXISTS
-- RoutePulse runs on plain Postgres 16 locally (infra/docker-compose.yml) and is
-- designed to run on Supabase in the cloud. Supabase ships an `auth` schema, an
-- `auth.uid()` helper that returns the verified JWT subject, and `authenticated`
-- / `anon` roles. Plain Postgres has none of these, so the Row-Level-Security
-- policies in 0005_rls.sql could neither run nor be tested locally.
--
-- This migration creates ONLY what is missing, guarded with IF NOT EXISTS and
-- pg_catalog checks, so it is a safe no-op on Supabase (where these objects
-- already exist and must not be clobbered) and a faithful local stand-in
-- everywhere else. The same RLS policies then run unchanged on both.
--
-- SECURITY MODEL (see docs/rls.md, written in Phase 6)
-- The FastAPI backend connects as the table-owning role and is the PRIMARY
-- authorization layer (JWT verification + RBAC + org-scoped queries). RLS is
-- DEFENSE IN DEPTH for any future Supabase-client / PostgREST access. We
-- intentionally DO NOT `FORCE` row level security, so the trusted owner/service
-- path keeps working; only the `authenticated` and `anon` roles are gated by
-- policies.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Schemas
--   auth     — identity (Supabase-managed in prod; minimal stand-in locally)
--   private  — SECURITY DEFINER authorization helpers, never exposed to the API
-- ----------------------------------------------------------------------------
create schema if not exists auth;
create schema if not exists private;

-- ----------------------------------------------------------------------------
-- Roles. Supabase provisions `anon` and `authenticated`; create them locally
-- when absent. NOLOGIN: they are assumed via SET ROLE (and, on Supabase, by the
-- request layer), never connected to directly.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- auth.users. On Supabase this is the real, managed table (kept by IF NOT
-- EXISTS). The local stand-in holds just enough (id, email) for our foreign
-- keys and the seed mirror in supabase/seed.sql.
-- ----------------------------------------------------------------------------
create table if not exists auth.users (
  id    uuid primary key default gen_random_uuid(),
  email text
);

-- ----------------------------------------------------------------------------
-- auth.uid(). Supabase already defines this; only create it when missing so we
-- never override the platform's version. Locally it reads the JWT claims that
-- the API/PostgREST would set per request — and that the RLS tests inject via
-- `set_config('request.jwt.claims', ...)` — matching the Supabase convention.
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'auth' and p.proname = 'uid'
  ) then
    create function auth.uid()
    returns uuid
    language sql
    stable
    as $fn$
      select nullif(
        coalesce(
          current_setting('request.jwt.claim.sub', true),
          nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
        ),
        ''
      )::uuid
    $fn$;
  end if;
end
$$;

-- ----------------------------------------------------------------------------
-- Grants. The API roles need USAGE on `auth` to call auth.uid(); `private`
-- stays hidden — only its own SECURITY DEFINER functions (granted explicitly in
-- 0004) may be executed, and no one gets schema-level table access there.
-- ----------------------------------------------------------------------------
grant usage on schema auth to anon, authenticated;
revoke all on schema private from public;
