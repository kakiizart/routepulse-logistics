-- ============================================================================
-- RoutePulse Logistics — Row Level Security policies (migration 0005)
--
-- Multi-tenant RLS over every business table, built on the private.* helpers
-- from 0004_tenancy.sql. This file is the live policy set loaded into Postgres;
-- supabase/policies.sql mirrors it for Supabase `db push` and documentation.
--
-- ENFORCEMENT MODEL
--   * The FastAPI backend connects as the table owner and is the PRIMARY
--     authorization layer. RLS here is DEFENSE IN DEPTH for any direct
--     Supabase-client / PostgREST access.
--   * We do NOT `FORCE` row level security, so the owner/service path is not
--     subject to these policies; only the `anon` and `authenticated` roles are.
--   * Every policy is scoped `TO authenticated` (or omitted entirely for anon,
--     which then defaults to deny). INSERT/UPDATE policies carry WITH CHECK so a
--     row can never be created or moved into an organization the caller lacks
--     rights in, and a driver can never rebind a row to another driver.
--
-- ROLE MATRIX (full text in docs/authorization.md, Phase 6)
--   admin       full control inside their organization
--   dispatcher  manage fleet ops inside their org; no membership/role admin
--   driver      only their own driver record, assigned routes/stops/shipments,
--               their own GPS pings and proof-of-delivery
--   anon        no access to tenant data
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Base grants. RLS is the row-level gate; the role still needs table
-- privileges. `authenticated` gets DML on every table (policies narrow it per
-- row); `anon` gets only SELECT and, having no policies on tenant tables, sees
-- zero rows — proving denial comes from RLS, not a missing grant.
-- ----------------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;

-- ----------------------------------------------------------------------------
-- Enable RLS everywhere (identity + tenancy + business tables).
-- ----------------------------------------------------------------------------
alter table users                     enable row level security;
alter table organizations             enable row level security;
alter table user_profiles             enable row level security;
alter table organization_memberships  enable row level security;
alter table audit_logs                enable row level security;
alter table drivers                   enable row level security;
alter table vehicles                  enable row level security;
alter table customers                 enable row level security;
alter table shipments                 enable row level security;
alter table routes                    enable row level security;
alter table route_stops               enable row level security;
alter table driver_locations          enable row level security;
alter table optimization_jobs         enable row level security;
alter table proof_of_delivery_assets  enable row level security;
alter table analytics_snapshots       enable row level security;

-- ============================================================================
-- Identity
-- ============================================================================

-- users — a user may read only their own identity row. Account management runs
-- through Supabase Auth / the service path, never the authenticated client.
create policy users_select_self on users
  for select to authenticated
  using (id = auth.uid());

-- user_profiles — self read/update; dispatchers/admins read profiles of people
-- in an org they manage; admins may update them (e.g. suspend).
create policy user_profiles_select_self on user_profiles
  for select to authenticated
  using (id = auth.uid());

create policy user_profiles_update_self on user_profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy user_profiles_select_org on user_profiles
  for select to authenticated
  using (
    exists (
      select 1 from organization_memberships m
      where m.user_id = user_profiles.id
        and private.has_org_role(m.organization_id, array['admin', 'dispatcher'])
    )
  );

create policy user_profiles_admin_update on user_profiles
  for update to authenticated
  using (
    exists (
      select 1 from organization_memberships m
      where m.user_id = user_profiles.id
        and private.has_org_role(m.organization_id, array['admin'])
    )
  )
  with check (
    exists (
      select 1 from organization_memberships m
      where m.user_id = user_profiles.id
        and private.has_org_role(m.organization_id, array['admin'])
    )
  );

-- ============================================================================
-- Tenancy
-- ============================================================================

-- organizations — members read their org; admins may update it. Creating or
-- deleting organizations is a platform/service action (no authenticated policy).
create policy organizations_member_select on organizations
  for select to authenticated
  using (private.is_org_member(id));

create policy organizations_admin_update on organizations
  for update to authenticated
  using (private.has_org_role(id, array['admin']))
  with check (private.has_org_role(id, array['admin']));

-- organization_memberships — a user reads their own membership; admins and
-- dispatchers read the org roster; only admins mutate it. Because every mutate
-- check is `has_org_role(organization_id, [admin])`, an admin can only manage
-- memberships in an org they already admin — they cannot add themselves to
-- another org or escalate a role outside their own.
create policy memberships_select_self on organization_memberships
  for select to authenticated
  using (user_id = auth.uid());

create policy memberships_roster_select on organization_memberships
  for select to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy memberships_admin_manage on organization_memberships
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin']))
  with check (private.has_org_role(organization_id, array['admin']));

-- audit_logs — admins read their org's trail. There is intentionally NO
-- insert/update/delete policy for authenticated: the backend service writes the
-- audit trail (owner path), keeping it append-only and tamper-evident here.
create policy audit_logs_admin_select on audit_logs
  for select to authenticated
  using (private.has_org_role(organization_id, array['admin']));

-- ============================================================================
-- Fleet master data
-- ============================================================================

-- drivers — dispatchers/admins manage the roster in their org; a driver reads
-- only their own record. The WITH CHECK on the manage policy blocks inserting
-- or moving a driver into an org the caller does not manage.
create policy drivers_dispatch_manage on drivers
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']))
  with check (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy drivers_self_select on drivers
  for select to authenticated
  using (user_id = auth.uid());

-- vehicles — dispatchers/admins manage; a driver reads only their assigned
-- vehicle.
create policy vehicles_dispatch_manage on vehicles
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']))
  with check (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy vehicles_driver_select on vehicles
  for select to authenticated
  using (private.can_access_vehicle(id));

-- customers — dispatchers/admins manage; a driver reads only customers that
-- appear on one of their assigned routes.
create policy customers_dispatch_manage on customers
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']))
  with check (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy customers_driver_select on customers
  for select to authenticated
  using (private.can_access_customer(id));

-- ============================================================================
-- Operations
-- ============================================================================

-- shipments — dispatchers/admins manage (import + updates); a driver reads only
-- shipments assigned to one of their routes.
create policy shipments_dispatch_manage on shipments
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']))
  with check (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy shipments_driver_select on shipments
  for select to authenticated
  using (private.can_access_shipment(id));

-- routes — dispatchers/admins manage (optimize, publish, assign); a driver
-- reads only routes assigned to them. Driver progress is written through
-- route_stops, not by mutating the route header.
create policy routes_dispatch_manage on routes
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']))
  with check (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy routes_driver_select on routes
  for select to authenticated
  using (driver_id = private.current_driver_id(organization_id));

-- route_stops — no organization_id column; the route is the tenant anchor.
-- Dispatchers/admins manage; a driver reads stops on their routes and may
-- UPDATE them (arrival/completion/status) but never insert, delete, or touch a
-- stop on a route that is not theirs.
create policy route_stops_dispatch_manage on route_stops
  for all to authenticated
  using (
    exists (
      select 1 from routes r
      where r.id = route_stops.route_id
        and private.has_org_role(r.organization_id, array['admin', 'dispatcher'])
    )
  )
  with check (
    exists (
      select 1 from routes r
      where r.id = route_stops.route_id
        and private.has_org_role(r.organization_id, array['admin', 'dispatcher'])
    )
  );

create policy route_stops_driver_select on route_stops
  for select to authenticated
  using (
    exists (
      select 1 from routes r
      where r.id = route_stops.route_id
        and r.driver_id = private.current_driver_id(r.organization_id)
    )
  );

create policy route_stops_driver_update on route_stops
  for update to authenticated
  using (
    exists (
      select 1 from routes r
      where r.id = route_stops.route_id
        and r.driver_id = private.current_driver_id(r.organization_id)
    )
  )
  with check (
    exists (
      select 1 from routes r
      where r.id = route_stops.route_id
        and r.driver_id = private.current_driver_id(r.organization_id)
    )
  );

-- driver_locations — dispatchers/admins read the fleet; a driver reads only
-- their own pings and may INSERT only pings bound to their own driver id (which
-- also forces organization_id to match, since current_driver_id(org) is null in
-- any org where the caller is not that driver). No update/delete for clients.
create policy driver_locations_dispatch_select on driver_locations
  for select to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy driver_locations_driver_select on driver_locations
  for select to authenticated
  using (driver_id = private.current_driver_id(organization_id));

create policy driver_locations_driver_insert on driver_locations
  for insert to authenticated
  with check (driver_id = private.current_driver_id(organization_id));

-- optimization_jobs — dispatchers/admins only. Drivers have no policy and are
-- therefore fully denied (cannot run, save, or read optimization jobs).
create policy optimization_jobs_dispatch_manage on optimization_jobs
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']))
  with check (private.has_org_role(organization_id, array['admin', 'dispatcher']));

-- proof_of_delivery_assets — no organization_id; anchored via route_stop ->
-- route. Dispatchers/admins read; admins manage; a driver reads POD for their
-- own stops, may INSERT POD only for an assigned stop AND only bound to their
-- own driver id (captured_by), and may update only their own drafts.
create policy pod_dispatch_select on proof_of_delivery_assets
  for select to authenticated
  using (
    exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and private.has_org_role(r.organization_id, array['admin', 'dispatcher'])
    )
  );

create policy pod_admin_manage on proof_of_delivery_assets
  for all to authenticated
  using (
    exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and private.has_org_role(r.organization_id, array['admin'])
    )
  )
  with check (
    exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and private.has_org_role(r.organization_id, array['admin'])
    )
  );

create policy pod_driver_select on proof_of_delivery_assets
  for select to authenticated
  using (
    exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and r.driver_id = private.current_driver_id(r.organization_id)
    )
  );

create policy pod_driver_insert on proof_of_delivery_assets
  for insert to authenticated
  with check (
    exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and r.driver_id = private.current_driver_id(r.organization_id)
        and proof_of_delivery_assets.captured_by = private.current_driver_id(r.organization_id)
    )
  );

create policy pod_driver_update_draft on proof_of_delivery_assets
  for update to authenticated
  using (
    is_draft
    and exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and proof_of_delivery_assets.captured_by = private.current_driver_id(r.organization_id)
    )
  )
  with check (
    exists (
      select 1 from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and proof_of_delivery_assets.captured_by = private.current_driver_id(r.organization_id)
    )
  );

-- analytics_snapshots — dispatchers/admins read dashboards; only admins (or the
-- service path) write snapshots.
create policy analytics_dispatch_select on analytics_snapshots
  for select to authenticated
  using (private.has_org_role(organization_id, array['admin', 'dispatcher']));

create policy analytics_admin_manage on analytics_snapshots
  for all to authenticated
  using (private.has_org_role(organization_id, array['admin']))
  with check (private.has_org_role(organization_id, array['admin']));
