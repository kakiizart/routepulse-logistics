-- ============================================================================
-- RoutePulse Logistics — initial schema
-- Mirrors packages/shared/src/types.ts 1:1 (enums become CHECK constraints).
-- Runs on plain Postgres 16 (local Docker) and on Supabase unchanged.
-- ============================================================================

create extension if not exists pgcrypto; -- gen_random_uuid()

-- ----------------------------------------------------------------------------
-- updated_at maintenance
-- ----------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- users — application accounts (on Supabase, id matches auth.users.id)
-- ----------------------------------------------------------------------------
create table users (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,
  full_name   text not null,
  role        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint users_role_check
    check (role in ('admin', 'dispatcher', 'driver'))
);

create trigger users_set_updated_at
  before update on users
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- vehicles
-- ----------------------------------------------------------------------------
create table vehicles (
  id                  uuid primary key default gen_random_uuid(),
  label               text not null unique,          -- "Truck 04"
  type                text not null,
  make                text not null,
  model               text not null,
  year                integer not null,
  capacity_parcels    integer not null,
  capacity_weight_lb  integer not null,
  fuel_economy_mpg    numeric(5, 1) not null,
  status              text not null default 'active',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint vehicles_type_check
    check (type in ('cargo_van', 'box_truck', 'sprinter_van', 'pickup')),
  constraint vehicles_status_check
    check (status in ('active', 'maintenance', 'retired'))
);

create trigger vehicles_set_updated_at
  before update on vehicles
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- drivers
-- ----------------------------------------------------------------------------
create table drivers (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references users (id) on delete set null,
  full_name           text not null,
  email               text not null unique,
  phone               text not null,
  status              text not null default 'off_duty',
  vehicle_id          uuid references vehicles (id) on delete set null, -- current shift assignment
  hired_on            date not null,
  on_time_rate_pct    numeric(5, 2) not null default 0,  -- rolling 30 days
  avg_stops_per_hour  numeric(4, 1) not null default 0,  -- rolling 30 days
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint drivers_status_check
    check (status in ('off_duty', 'available', 'on_route', 'on_break'))
);

create index drivers_vehicle_id_idx on drivers (vehicle_id);
create index drivers_status_idx on drivers (status);

create trigger drivers_set_updated_at
  before update on drivers
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- customers
-- ----------------------------------------------------------------------------
create table customers (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  address_line1          text not null,
  address_line2          text,
  city                   text not null,
  state                  text not null,
  postal_code            text not null,
  country                text not null default 'US',
  latitude               numeric(9, 6) not null,
  longitude              numeric(9, 6) not null,
  contact_name           text,
  contact_phone          text not null,
  contact_email          text,
  delivery_instructions  text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create trigger customers_set_updated_at
  before update on customers
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- shipments
-- ----------------------------------------------------------------------------
create table shipments (
  id                    uuid primary key default gen_random_uuid(),
  tracking_number       text not null unique,          -- "RPL-2026-0001"
  customer_id           uuid not null references customers (id) on delete restrict,
  status                text not null default 'pending',
  priority              text not null default 'standard',
  risk_level            text not null default 'low',
  parcels               integer not null check (parcels > 0),
  weight_lb             numeric(7, 1) not null check (weight_lb > 0),
  service_time_minutes  integer not null default 5,
  window_start          timestamptz not null,
  window_end            timestamptz not null,
  delivery_notes        text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  constraint shipments_status_check
    check (status in ('pending', 'assigned', 'in_transit', 'delivered', 'failed', 'cancelled')),
  constraint shipments_priority_check
    check (priority in ('standard', 'priority', 'express', 'critical')),
  constraint shipments_risk_level_check
    check (risk_level in ('low', 'moderate', 'elevated', 'high')),
  constraint shipments_window_check
    check (window_end > window_start)
);

create index shipments_status_idx on shipments (status);
create index shipments_customer_id_idx on shipments (customer_id);

create trigger shipments_set_updated_at
  before update on shipments
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- routes
-- ----------------------------------------------------------------------------
create table routes (
  id                          uuid primary key default gen_random_uuid(),
  code                        text not null unique,    -- "ERP-104"
  route_date                  date not null,
  driver_id                   uuid not null references drivers (id) on delete restrict,
  vehicle_id                  uuid not null references vehicles (id) on delete restrict,
  status                      text not null default 'draft',
  baseline_distance_mi        numeric(6, 1),           -- naive plan, before optimization
  total_distance_mi           numeric(6, 1),           -- optimized plan
  estimated_duration_minutes  integer,
  start_time                  timestamptz,
  end_time                    timestamptz,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now(),

  constraint routes_status_check
    check (status in ('draft', 'optimized', 'assigned', 'in_progress', 'completed', 'cancelled'))
);

create index routes_route_date_idx on routes (route_date);
create index routes_driver_id_idx on routes (driver_id);
create index routes_vehicle_id_idx on routes (vehicle_id);
create index routes_status_idx on routes (status);

create trigger routes_set_updated_at
  before update on routes
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- route_stops — ordered stops on a route, one shipment each
-- ----------------------------------------------------------------------------
create table route_stops (
  id                        uuid primary key default gen_random_uuid(),
  route_id                  uuid not null references routes (id) on delete cascade,
  shipment_id               uuid not null references shipments (id) on delete restrict,
  sequence                  integer not null check (sequence >= 1),
  delivery_status           text not null default 'pending',
  at_risk                   boolean not null default false,
  risk_reason               text,
  eta                       timestamptz,
  arrived_at                timestamptz,
  completed_at              timestamptz,
  distance_from_previous_mi numeric(5, 1),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),

  constraint route_stops_delivery_status_check
    check (delivery_status in ('pending', 'en_route', 'arrived', 'delivered', 'failed', 'skipped')),
  constraint route_stops_route_sequence_unique
    unique (route_id, sequence),
  constraint route_stops_shipment_unique
    unique (route_id, shipment_id)
);

create index route_stops_route_id_idx on route_stops (route_id);
create index route_stops_shipment_id_idx on route_stops (shipment_id);

create trigger route_stops_set_updated_at
  before update on route_stops
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- driver_locations — GPS ping log (hot path lives in Redis; this is the cold store)
-- ----------------------------------------------------------------------------
create table driver_locations (
  id           uuid primary key default gen_random_uuid(),
  driver_id    uuid not null references drivers (id) on delete cascade,
  route_id     uuid references routes (id) on delete set null,
  latitude     numeric(9, 6) not null,
  longitude    numeric(9, 6) not null,
  heading_deg  smallint not null check (heading_deg between 0 and 359),
  speed_mph    numeric(5, 1) not null default 0,
  battery_pct  smallint check (battery_pct between 0 and 100),
  recorded_at  timestamptz not null,
  created_at   timestamptz not null default now()
);

create index driver_locations_driver_id_idx on driver_locations (driver_id);
create index driver_locations_route_id_idx on driver_locations (route_id);
create index driver_locations_recorded_at_idx on driver_locations (recorded_at desc);
-- Live-tracking query shape: "latest ping per driver"
create index driver_locations_driver_recorded_idx on driver_locations (driver_id, recorded_at desc);

-- ----------------------------------------------------------------------------
-- optimization_jobs — OR-Tools solver runs
-- ----------------------------------------------------------------------------
create table optimization_jobs (
  id                     uuid primary key default gen_random_uuid(),
  status                 text not null default 'queued',
  solver                 text not null default 'google-or-tools',
  requested_by           uuid not null references users (id) on delete restrict,
  requested_at           timestamptz not null default now(),
  started_at             timestamptz,
  completed_at           timestamptz,
  shipment_ids           uuid[] not null default '{}',
  vehicle_ids            uuid[] not null default '{}',
  route_ids              uuid[] not null default '{}',  -- populated on success
  baseline_distance_mi   numeric(7, 1),
  optimized_distance_mi  numeric(7, 1),
  total_miles_saved      numeric(6, 1),
  fuel_cost_saved_usd    numeric(8, 2),
  runtime_ms             integer,
  error_message          text,                          -- populated on failure
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint optimization_jobs_status_check
    check (status in ('queued', 'running', 'succeeded', 'failed'))
);

create index optimization_jobs_status_idx on optimization_jobs (status);

create trigger optimization_jobs_set_updated_at
  before update on optimization_jobs
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- proof_of_delivery_assets — photo / signature / checklist / note per stop
-- ----------------------------------------------------------------------------
create table proof_of_delivery_assets (
  id             uuid primary key default gen_random_uuid(),
  route_stop_id  uuid not null references route_stops (id) on delete cascade,
  asset_type     text not null,
  storage_path   text,            -- object-storage key for photo/signature files
  payload        jsonb,           -- checklist items, structured metadata
  notes          text,            -- free text for asset_type = 'note'
  is_draft       boolean not null default false,  -- staged on-device, not yet submitted
  captured_by    uuid references drivers (id) on delete set null,
  captured_at    timestamptz not null default now(),
  created_at     timestamptz not null default now(),

  constraint pod_assets_type_check
    check (asset_type in ('photo', 'signature', 'checklist', 'note')),
  constraint pod_assets_file_path_check
    check (asset_type not in ('photo', 'signature') or storage_path is not null)
);

create index pod_assets_route_stop_id_idx on proof_of_delivery_assets (route_stop_id);

-- ----------------------------------------------------------------------------
-- analytics_snapshots — pre-aggregated KPI rows for the dashboards
-- ----------------------------------------------------------------------------
create table analytics_snapshots (
  id                       uuid primary key default gen_random_uuid(),
  snapshot_date            date not null,
  period                   text not null,
  total_deliveries         integer not null,
  on_time_rate_pct         numeric(5, 2) not null,
  on_time_rate_range       text,                   -- display band, e.g. "91–94%"
  miles_saved              numeric(7, 1) not null,
  fuel_cost_saved_usd      numeric(9, 2) not null,
  late_risk_reduction_pct  numeric(5, 2) not null,
  driver_efficiency_pct    numeric(5, 2),
  route_efficiency_pct     numeric(5, 2),
  avg_stops_per_hour       numeric(4, 1),
  extras                   jsonb,                  -- forward-compatible metrics
  created_at               timestamptz not null default now(),

  constraint analytics_snapshots_period_check
    check (period in ('daily', 'weekly', 'monthly', 'rolling_30d')),
  constraint analytics_snapshots_unique
    unique (snapshot_date, period)
);

create index analytics_snapshots_date_idx on analytics_snapshots (snapshot_date desc);
