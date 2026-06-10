-- ============================================================================
-- RoutePulse Logistics — Row Level Security policies (Supabase)
--
-- NOTE: these policies assume Supabase, where `auth.uid()` returns the
-- authenticated user's UUID and `users.id` equals `auth.users.id`. Apply with
-- `supabase db push` / the SQL editor after the schema migration. They are
-- NOT loaded by the local plain-Postgres container (no `auth` schema there).
--
-- Role model:
--   admin       full access to everything
--   dispatcher  manages fleet operations (shipments, routes, drivers,
--               vehicles, customers, optimization jobs); reads analytics
--   driver      sees only their own assigned routes/stops/shipments; may
--               update their own location, stop delivery statuses, and POD
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------

-- Role of the calling user. SECURITY DEFINER so it can read `users`
-- without recursing through that table's own RLS policies.
create or replace function app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from users where id = auth.uid();
$$;

-- The drivers.id owned by the calling user (null for non-drivers).
create or replace function app_driver_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from drivers where user_id = auth.uid();
$$;

create or replace function is_admin()
returns boolean language sql stable as $$ select app_role() = 'admin' $$;

create or replace function is_dispatcher_or_admin()
returns boolean language sql stable as $$ select app_role() in ('admin', 'dispatcher') $$;

-- ----------------------------------------------------------------------------
-- Enable RLS everywhere
-- ----------------------------------------------------------------------------
alter table users                     enable row level security;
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

-- ----------------------------------------------------------------------------
-- users — admins manage accounts; everyone may read their own row
-- ----------------------------------------------------------------------------
create policy users_admin_all on users
  for all using (is_admin()) with check (is_admin());

create policy users_read_self on users
  for select using (id = auth.uid());

-- ----------------------------------------------------------------------------
-- Fleet master data — dispatcher/admin manage; drivers read
-- (drivers need customer addresses, vehicle labels, and peer names to render
-- their route screens)
-- ----------------------------------------------------------------------------
create policy drivers_dispatcher_manage on drivers
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

create policy drivers_read_self on drivers
  for select using (user_id = auth.uid());

create policy vehicles_dispatcher_manage on vehicles
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

create policy vehicles_driver_read on vehicles
  for select using (app_role() = 'driver');

create policy customers_dispatcher_manage on customers
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

create policy customers_driver_read on customers
  for select using (app_role() = 'driver');

-- ----------------------------------------------------------------------------
-- shipments — dispatcher/admin manage; a driver sees only shipments that sit
-- on one of their routes
-- ----------------------------------------------------------------------------
create policy shipments_dispatcher_manage on shipments
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

create policy shipments_driver_read_assigned on shipments
  for select using (
    exists (
      select 1
      from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.shipment_id = shipments.id
        and r.driver_id = app_driver_id()
    )
  );

-- ----------------------------------------------------------------------------
-- routes / route_stops — dispatcher/admin manage; drivers read their own.
-- Drivers may update their own stops (arrival/completion/delivery status);
-- route reassignment stays dispatcher-only.
-- ----------------------------------------------------------------------------
create policy routes_dispatcher_manage on routes
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

create policy routes_driver_read_own on routes
  for select using (driver_id = app_driver_id());

create policy route_stops_dispatcher_manage on route_stops
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

create policy route_stops_driver_read_own on route_stops
  for select using (
    exists (select 1 from routes r where r.id = route_stops.route_id and r.driver_id = app_driver_id())
  );

create policy route_stops_driver_update_own on route_stops
  for update using (
    exists (select 1 from routes r where r.id = route_stops.route_id and r.driver_id = app_driver_id())
  )
  with check (
    exists (select 1 from routes r where r.id = route_stops.route_id and r.driver_id = app_driver_id())
  );

-- ----------------------------------------------------------------------------
-- driver_locations — drivers insert/read only their own pings;
-- dispatcher/admin read the whole fleet
-- ----------------------------------------------------------------------------
create policy driver_locations_dispatcher_read on driver_locations
  for select using (is_dispatcher_or_admin());

create policy driver_locations_driver_insert_own on driver_locations
  for insert with check (driver_id = app_driver_id());

create policy driver_locations_driver_read_own on driver_locations
  for select using (driver_id = app_driver_id());

create policy driver_locations_admin_manage on driver_locations
  for all using (is_admin()) with check (is_admin());

-- ----------------------------------------------------------------------------
-- optimization_jobs — dispatcher/admin only
-- ----------------------------------------------------------------------------
create policy optimization_jobs_dispatcher_manage on optimization_jobs
  for all using (is_dispatcher_or_admin()) with check (is_dispatcher_or_admin());

-- ----------------------------------------------------------------------------
-- proof_of_delivery_assets — drivers create/read POD for their own stops;
-- drivers may update only their own drafts; dispatcher/admin read everything
-- ----------------------------------------------------------------------------
create policy pod_assets_dispatcher_read on proof_of_delivery_assets
  for select using (is_dispatcher_or_admin());

create policy pod_assets_admin_manage on proof_of_delivery_assets
  for all using (is_admin()) with check (is_admin());

create policy pod_assets_driver_read_own on proof_of_delivery_assets
  for select using (
    exists (
      select 1
      from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and r.driver_id = app_driver_id()
    )
  );

create policy pod_assets_driver_insert_own on proof_of_delivery_assets
  for insert with check (
    captured_by = app_driver_id()
    and exists (
      select 1
      from route_stops rs
      join routes r on r.id = rs.route_id
      where rs.id = proof_of_delivery_assets.route_stop_id
        and r.driver_id = app_driver_id()
    )
  );

create policy pod_assets_driver_update_own_draft on proof_of_delivery_assets
  for update using (captured_by = app_driver_id() and is_draft)
  with check (captured_by = app_driver_id());

-- ----------------------------------------------------------------------------
-- analytics_snapshots — dashboards are dispatcher/admin surfaces;
-- only admins (or service jobs) write
-- ----------------------------------------------------------------------------
create policy analytics_dispatcher_read on analytics_snapshots
  for select using (is_dispatcher_or_admin());

create policy analytics_admin_manage on analytics_snapshots
  for all using (is_admin()) with check (is_admin());
