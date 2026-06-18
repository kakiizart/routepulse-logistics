-- ============================================================================
-- RoutePulse Logistics — tenancy, identity profiles, memberships, audit log
-- (migration 0004). Layers multi-organization tenancy onto the 0001 schema.
--
-- Depends on 0003_auth_compat.sql (auth + private schemas, auth.users, roles).
--
-- The backfill attaches every pre-existing row to the seeded "Erie Logistics
-- Demo" organization so the current single-tenant demo keeps working unchanged.
-- On a fresh Docker volume the business tables are empty when this runs, so the
-- backfill is a no-op and supabase/seed.sql supplies organization_id directly.
--
-- Hex-block id convention continues 0001's scheme:
--   1 users  2 drivers  3 vehicles  4 customers  5 shipments  6 routes
--   7 route_stops  8 driver_locations  9 optimization_jobs  a pod  b analytics
--   c organizations  d organization_memberships  (audit/profiles: generated)
-- ============================================================================

-- Demo organization id, referenced by the backfill below and by seed.sql.
-- (Kept here as a literal so the backfill works even if seed.sql is never run.)

-- ----------------------------------------------------------------------------
-- organizations — the tenant boundary
-- ----------------------------------------------------------------------------
create table organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  status      text not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint organizations_status_check check (status in ('active', 'suspended'))
);

create trigger organizations_set_updated_at
  before update on organizations
  for each row execute function set_updated_at();

-- The demo organization must exist before the backfill references it. The full
-- business seed lives in supabase/seed.sql; this single row is created here so
-- the foreign keys/backfill resolve regardless of whether seed.sql is loaded.
insert into organizations (id, name, slug, status)
values ('c0000000-0000-4000-a000-000000000001', 'Erie Logistics Demo', 'erie-logistics-demo', 'active')
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- user_profiles — application profile, 1:1 with auth.users. NO password data:
-- credentials live in Supabase Auth (auth.users), never duplicated here.
-- ----------------------------------------------------------------------------
create table user_profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  email       text not null,
  phone       text,
  avatar_url  text,
  status      text not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint user_profiles_status_check check (status in ('active', 'suspended'))
);

create trigger user_profiles_set_updated_at
  before update on user_profiles
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- organization_memberships — a user's role within an organization. This is the
-- authority for RBAC: the API resolves role + org from here after verifying the
-- JWT, and RLS reads it through the private.* helpers below.
-- ----------------------------------------------------------------------------
create table organization_memberships (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references organizations (id) on delete cascade,
  user_id          uuid not null references auth.users (id) on delete cascade,
  role             text not null,
  status           text not null default 'active',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint org_memberships_role_check   check (role in ('admin', 'dispatcher', 'driver')),
  constraint org_memberships_status_check check (status in ('active', 'invited', 'suspended')),
  constraint org_memberships_org_user_unique unique (organization_id, user_id)
);

-- Membership resolution by user (login), by org (roster), and by (org, role).
create index org_memberships_user_id_idx on organization_memberships (user_id);
create index org_memberships_org_id_idx   on organization_memberships (organization_id);
create index org_memberships_org_role_idx on organization_memberships (organization_id, role);

create trigger org_memberships_set_updated_at
  before update on organization_memberships
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- audit_logs — append-only security/audit trail, written by the backend.
-- Immutability is enforced by RLS (insert/select only; no update/delete policy)
-- plus the service path; see 0005_rls.sql.
-- ----------------------------------------------------------------------------
create table audit_logs (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations (id) on delete set null,
  actor_user_id   uuid references auth.users (id) on delete set null,
  actor_role      text,
  action          text not null,
  resource_type   text,
  resource_id     text,
  outcome         text not null default 'success',
  request_id      text,
  ip_hash         text,                 -- hashed per docs/security.md privacy note
  user_agent      text,                 -- truncated by the writer
  metadata        jsonb,                -- sensitive fields redacted by the writer
  created_at      timestamptz not null default now(),

  constraint audit_logs_outcome_check check (outcome in ('success', 'denied', 'failed'))
);

create index audit_logs_org_created_idx on audit_logs (organization_id, created_at desc);
create index audit_logs_org_action_idx  on audit_logs (organization_id, action);
create index audit_logs_actor_idx       on audit_logs (actor_user_id);

-- ============================================================================
-- organization_id on existing tenant tables
-- Pattern per table: add nullable column + FK -> backfill to Erie -> set NOT
-- NULL -> org-scoped index. route_stops and proof_of_delivery_assets stay
-- org-less and derive the tenant through their route parent (see helpers).
-- ============================================================================

-- drivers --------------------------------------------------------------------
alter table drivers add column organization_id uuid references organizations (id) on delete restrict;
update drivers set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table drivers alter column organization_id set not null;
create index drivers_org_id_idx on drivers (organization_id);
-- A user account maps to at most one driver record (overall, and so within its
-- org). Enforced as a unique partial index so non-driver users (null) are free.
create unique index drivers_user_id_unique on drivers (user_id) where user_id is not null;

-- vehicles -------------------------------------------------------------------
alter table vehicles add column organization_id uuid references organizations (id) on delete restrict;
update vehicles set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table vehicles alter column organization_id set not null;
create index vehicles_org_id_idx on vehicles (organization_id);

-- customers ------------------------------------------------------------------
alter table customers add column organization_id uuid references organizations (id) on delete restrict;
update customers set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table customers alter column organization_id set not null;
create index customers_org_id_idx on customers (organization_id);

-- shipments ------------------------------------------------------------------
alter table shipments add column organization_id uuid references organizations (id) on delete restrict;
update shipments set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table shipments alter column organization_id set not null;
create index shipments_org_status_idx on shipments (organization_id, status);

-- routes ---------------------------------------------------------------------
alter table routes add column organization_id uuid references organizations (id) on delete restrict;
update routes set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table routes alter column organization_id set not null;
create index routes_org_date_idx   on routes (organization_id, route_date);
create index routes_org_driver_idx on routes (organization_id, driver_id);

-- driver_locations -----------------------------------------------------------
alter table driver_locations add column organization_id uuid references organizations (id) on delete restrict;
update driver_locations set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table driver_locations alter column organization_id set not null;
-- Live-tracking "latest ping per driver", tenant-scoped.
create index driver_locations_org_driver_recorded_idx
  on driver_locations (organization_id, driver_id, recorded_at desc);

-- optimization_jobs ----------------------------------------------------------
alter table optimization_jobs add column organization_id uuid references organizations (id) on delete restrict;
update optimization_jobs set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table optimization_jobs alter column organization_id set not null;
create index optimization_jobs_org_idx on optimization_jobs (organization_id);

-- analytics_snapshots --------------------------------------------------------
alter table analytics_snapshots add column organization_id uuid references organizations (id) on delete restrict;
update analytics_snapshots set organization_id = 'c0000000-0000-4000-a000-000000000001' where organization_id is null;
alter table analytics_snapshots alter column organization_id set not null;
create index analytics_snapshots_org_date_idx on analytics_snapshots (organization_id, snapshot_date desc);

-- ============================================================================
-- Org-scope the tenant unique constraints so two organizations can coexist
-- (e.g. both may have a "Truck 04" or a route "ERP-104"). users.email stays a
-- global unique because it is the identity key, not tenant data.
-- ============================================================================
alter table vehicles  drop constraint if exists vehicles_label_key;
alter table vehicles  add  constraint vehicles_org_label_unique unique (organization_id, label);

alter table drivers   drop constraint if exists drivers_email_key;
alter table drivers   add  constraint drivers_org_email_unique unique (organization_id, email);

alter table shipments drop constraint if exists shipments_tracking_number_key;
alter table shipments add  constraint shipments_org_tracking_unique unique (organization_id, tracking_number);

alter table routes    drop constraint if exists routes_code_key;
alter table routes    add  constraint routes_org_code_unique unique (organization_id, code);

alter table analytics_snapshots drop constraint if exists analytics_snapshots_unique;
alter table analytics_snapshots add  constraint analytics_snapshots_org_unique unique (organization_id, snapshot_date, period);

-- ============================================================================
-- private.* authorization helpers
--
-- SECURITY DEFINER so they read membership/route data as the owner, WITHOUT
-- recursing through the RLS policies those same tables carry (which would
-- otherwise loop). `search_path = ''` + fully-qualified names is the hardened
-- Supabase pattern: a caller cannot shadow our objects via their search_path.
-- Execution is revoked from public and granted only to `authenticated`.
-- ============================================================================

-- The authenticated caller's user id (JWT subject), or null when anonymous.
create function private.current_user_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select auth.uid()
$$;

-- Organizations where the caller holds an ACTIVE membership in an ACTIVE org.
create function private.current_user_organization_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.organization_id
  from public.organization_memberships m
  join public.organizations o on o.id = m.organization_id
  where m.user_id = auth.uid()
    and m.status = 'active'
    and o.status = 'active'
$$;

-- True when the caller is an active member of the given organization.
create function private.is_org_member(p_org uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = auth.uid()
      and m.organization_id = p_org
      and m.status = 'active'
      and o.status = 'active'
  )
$$;

-- True when the caller holds one of the allowed roles in the given org.
create function private.has_org_role(p_org uuid, p_roles text[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = auth.uid()
      and m.organization_id = p_org
      and m.status = 'active'
      and o.status = 'active'
      and m.role = any (p_roles)
  )
$$;

-- The caller's driver id within an org (null if they are not a driver there).
create function private.current_driver_id(p_org uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select d.id
  from public.drivers d
  where d.user_id = auth.uid()
    and d.organization_id = p_org
  limit 1
$$;

-- True when the caller may see a route: dispatcher/admin in its org, or the
-- driver it is assigned to.
create function private.can_access_route(p_route_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.routes r
    where r.id = p_route_id
      and private.is_org_member(r.organization_id)
      and (
        private.has_org_role(r.organization_id, array['admin', 'dispatcher'])
        or r.driver_id = private.current_driver_id(r.organization_id)
      )
  )
$$;

-- True when the caller may see a shipment: dispatcher/admin in its org, or a
-- driver with that shipment on one of their assigned routes.
create function private.can_access_shipment(p_shipment_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.shipments s
    where s.id = p_shipment_id
      and (
        private.has_org_role(s.organization_id, array['admin', 'dispatcher'])
        or exists (
          select 1
          from public.route_stops rs
          join public.routes r on r.id = rs.route_id
          where rs.shipment_id = s.id
            and r.driver_id = private.current_driver_id(s.organization_id)
        )
      )
  )
$$;

-- True when the caller may see a stop: dispatcher/admin in the route's org, or
-- the driver assigned to that route.
create function private.can_access_stop(p_stop_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.route_stops rs
    join public.routes r on r.id = rs.route_id
    where rs.id = p_stop_id
      and (
        private.has_org_role(r.organization_id, array['admin', 'dispatcher'])
        or r.driver_id = private.current_driver_id(r.organization_id)
      )
  )
$$;

-- True when a driver has a shipment to this customer on one of their routes.
-- Used by the customers RLS policy; SECURITY DEFINER so the policy does not
-- trigger nested RLS on shipments/route_stops/routes.
create function private.can_access_customer(p_customer_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.shipments s
    join public.route_stops rs on rs.shipment_id = s.id
    join public.routes r on r.id = rs.route_id
    where s.customer_id = p_customer_id
      and r.driver_id = private.current_driver_id(s.organization_id)
  )
$$;

-- True when this vehicle is the caller-driver's currently assigned vehicle.
create function private.can_access_vehicle(p_vehicle_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.drivers d
    where d.user_id = auth.uid()
      and d.vehicle_id = p_vehicle_id
  )
$$;

-- Lock down execution: hidden from public/anon, callable by authenticated.
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function
  private.current_user_id(),
  private.current_user_organization_ids(),
  private.is_org_member(uuid),
  private.has_org_role(uuid, text[]),
  private.current_driver_id(uuid),
  private.can_access_route(uuid),
  private.can_access_shipment(uuid),
  private.can_access_stop(uuid),
  private.can_access_customer(uuid),
  private.can_access_vehicle(uuid)
to authenticated;
