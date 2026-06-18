-- ============================================================================
-- RoutePulse Logistics — Erie, PA demo seed
--
-- Source of truth: packages/shared/src/sample-data/ (identities: drivers,
-- vehicles, customers, the 22 RPL-2026-XXXX sample shipments) plus the locked
-- UI reference (docs/ui-reference.md) for the live operating-day state:
-- ERP-104 is an 18-stop route, 6 completed, stop 7 = Bayfront Medical Supply
-- next, stop 9 = Lakeview Clinic at risk. Shipments 0023–0035 fill ERP-104's
-- remaining stops, reusing the same ten Erie customers.
--
-- Fixed UUIDs use one hex block per entity for readable cross-references:
--   1xxxxxxx users   2xxxxxxx drivers  3xxxxxxx vehicles  4xxxxxxx customers
--   5xxxxxxx shipments  6xxxxxxx routes  7xxxxxxx route_stops
--   8xxxxxxx driver_locations  9xxxxxxx optimization_jobs
--   axxxxxxx pod_assets  bxxxxxxx analytics_snapshots
-- The demo operating day is 2026-06-08 (EDT, UTC-4).
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- organization (tenant boundary) + transient org defaults
--
-- All seeded business rows belong to the Erie Logistics Demo organization
-- (migration 0004 also creates this row; repeated here so the seed is
-- self-contained). Rather than thread organization_id through every INSERT below
-- — and risk disturbing the locked UI demo values — we set a TRANSIENT column
-- default for the duration of this transaction and drop it before commit, so the
-- committed schema keeps organization_id explicit with no tenant default.
-- Requires migrations 0003–0005 to have run first.
-- ----------------------------------------------------------------------------
insert into organizations (id, name, slug, status) values
  ('c0000000-0000-4000-a000-000000000001', 'Erie Logistics Demo', 'erie-logistics-demo', 'active')
on conflict (id) do nothing;

alter table vehicles            alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table drivers             alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table customers           alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table shipments           alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table routes              alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table driver_locations    alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table optimization_jobs   alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';
alter table analytics_snapshots alter column organization_id set default 'c0000000-0000-4000-a000-000000000001';

-- ----------------------------------------------------------------------------
-- users
-- ----------------------------------------------------------------------------
insert into users (id, email, full_name, role) values
  ('10000000-0000-4000-a000-000000000001', 'admin@routepulse.example',           'RoutePulse Admin', 'admin'),
  ('10000000-0000-4000-a000-000000000002', 'alex.rivera@routepulse.example',     'Alex Rivera',      'dispatcher'),
  ('10000000-0000-4000-a000-000000000011', 'marcus.johnson@routepulse.example',  'Marcus Johnson',   'driver'),
  ('10000000-0000-4000-a000-000000000012', 'sarah.chen@routepulse.example',      'Sarah Chen',       'driver'),
  ('10000000-0000-4000-a000-000000000013', 'david.kim@routepulse.example',       'David Kim',        'driver'),
  ('10000000-0000-4000-a000-000000000014', 'elena.rodriguez@routepulse.example', 'Elena Rodriguez',  'driver'),
  ('10000000-0000-4000-a000-000000000015', 'james.carter@routepulse.example',    'James Carter',     'driver');

-- ----------------------------------------------------------------------------
-- identity mirror — auth.users (Supabase-managed in prod; local stand-in here),
-- user_profiles (1:1 with users), and organization_memberships (every seed user
-- is an active member of the Erie org with their existing role). On real
-- Supabase, auth.users rows are created via the Auth admin API instead; see
-- docs/authentication.md.
-- ----------------------------------------------------------------------------
insert into auth.users (id, email)
  select id, email from users
on conflict (id) do nothing;

insert into user_profiles (id, full_name, email, status)
  select id, full_name, email, 'active' from users
on conflict (id) do nothing;

insert into organization_memberships (organization_id, user_id, role, status)
  select 'c0000000-0000-4000-a000-000000000001', id, role, 'active' from users
on conflict (organization_id, user_id) do nothing;

-- ----------------------------------------------------------------------------
-- vehicles (UUID suffix matches the truck number)
-- ----------------------------------------------------------------------------
insert into vehicles (id, label, type, make, model, year, capacity_parcels, capacity_weight_lb, fuel_economy_mpg, status) values
  ('30000000-0000-4000-a000-000000000004', 'Truck 04', 'cargo_van',    'Ford',          'Transit 250',     2022,  80, 3500, 18, 'active'),
  ('30000000-0000-4000-a000-000000000012', 'Truck 12', 'box_truck',    'Ford',          'E-450 Box',       2021, 140, 7500, 11, 'active'),
  ('30000000-0000-4000-a000-000000000018', 'Truck 18', 'sprinter_van', 'Mercedes-Benz', 'Sprinter 2500',   2023, 110, 5500, 16, 'active'),
  ('30000000-0000-4000-a000-000000000021', 'Truck 21', 'box_truck',    'Isuzu',         'NPR-HD',          2020, 160, 9000, 12, 'active'),
  ('30000000-0000-4000-a000-000000000027', 'Truck 27', 'cargo_van',    'Ford',          'Transit Connect', 2024,  55, 1500, 22, 'active');

-- ----------------------------------------------------------------------------
-- drivers (Marcus Johnson is assigned to Truck 04)
-- ----------------------------------------------------------------------------
insert into drivers (id, user_id, full_name, email, phone, status, vehicle_id, hired_on, on_time_rate_pct, avg_stops_per_hour) values
  ('20000000-0000-4000-a000-000000000001', '10000000-0000-4000-a000-000000000011', 'Marcus Johnson',  'marcus.johnson@routepulse.example',  '+1-814-555-0104', 'on_route',  '30000000-0000-4000-a000-000000000004', '2022-03-14', 94.2, 4.6),
  ('20000000-0000-4000-a000-000000000002', '10000000-0000-4000-a000-000000000012', 'Sarah Chen',      'sarah.chen@routepulse.example',      '+1-814-555-0112', 'on_route',  '30000000-0000-4000-a000-000000000012', '2021-08-02', 95.8, 4.9),
  ('20000000-0000-4000-a000-000000000003', '10000000-0000-4000-a000-000000000013', 'David Kim',       'david.kim@routepulse.example',       '+1-814-555-0118', 'on_route',  '30000000-0000-4000-a000-000000000018', '2023-01-09', 91.4, 4.1),
  ('20000000-0000-4000-a000-000000000004', '10000000-0000-4000-a000-000000000014', 'Elena Rodriguez', 'elena.rodriguez@routepulse.example', '+1-814-555-0121', 'on_route',  '30000000-0000-4000-a000-000000000021', '2020-11-23', 93.0, 4.4),
  ('20000000-0000-4000-a000-000000000005', '10000000-0000-4000-a000-000000000015', 'James Carter',    'james.carter@routepulse.example',    '+1-814-555-0127', 'available', '30000000-0000-4000-a000-000000000027', '2024-05-06', 88.7, 3.7);

-- ----------------------------------------------------------------------------
-- customers (10, from packages/shared — addresses are plausible Erie locations)
-- ----------------------------------------------------------------------------
insert into customers (id, name, address_line1, city, state, postal_code, country, latitude, longitude, contact_name, contact_phone, contact_email, delivery_instructions) values
  ('40000000-0000-4000-a000-000000000001', 'Bayfront Medical Supply',      '235 W Bayfront Pkwy', 'Erie', 'PA', '16507', 'US', 42.1428, -80.0901, 'Sarah Mitchell',  '+1-814-555-2350', 'orders@bayfrontmedical.example',     'Loading dock on the east side. Buzz for the supply coordinator.'),
  ('40000000-0000-4000-a000-000000000002', 'Erie Dental Group',            '4520 Peach St',       'Erie', 'PA', '16509', 'US', 42.0639, -80.0948, 'Dana Whitfield',  '+1-814-555-4520', 'frontdesk@eriedental.example',       'Front entrance only — front desk signs for all packages.'),
  ('40000000-0000-4000-a000-000000000003', 'Presque Isle Pharmacy',        '301 Peninsula Dr',    'Erie', 'PA', '16505', 'US', 42.1493, -80.1078, 'Tom Okafor',      '+1-814-555-0301', 'pharmacist@piepharmacy.example',     'Refrigerated items go straight to the pharmacist on duty.'),
  ('40000000-0000-4000-a000-000000000004', 'Lakeview Clinic',              '1812 W Lake Rd',      'Erie', 'PA', '16505', 'US', 42.1150, -80.1182, 'Renee Caldwell',  '+1-814-555-1812', 'reception@lakeviewclinic.example',   'Side entrance after 11 AM; reception locks the lobby for lunch.'),
  ('40000000-0000-4000-a000-000000000005', 'Harbor Logistics',             '100 E Bayfront Pkwy', 'Erie', 'PA', '16507', 'US', 42.1419, -80.0782, 'Mike Brennan',    '+1-814-555-0100', 'dispatch@harborlogistics.example',   'Bay 4 — driver checks in at the security shed first.'),
  ('40000000-0000-4000-a000-000000000006', 'Millcreek Family Practice',    '3330 Liberty St',     'Erie', 'PA', '16508', 'US', 42.0921, -80.0995, 'Priya Natarajan', '+1-814-555-3330', 'office@millcreekfp.example',         'Lab samples must be handed directly to a nurse — do not leave at desk.'),
  ('40000000-0000-4000-a000-000000000007', 'Lakeshore Veterinary',         '5118 West Ridge Rd',  'Erie', 'PA', '16506', 'US', 42.1212, -80.1654, 'Gail Sorensen',   '+1-814-555-5118', 'admin@lakeshorevet.example',         'Park in client lot, ring after-hours bell if before 8 AM.'),
  ('40000000-0000-4000-a000-000000000008', 'Eastside Auto Parts',          '2901 Buffalo Rd',     'Erie', 'PA', '16510', 'US', 42.1361, -80.0454, 'Ray Dombrowski',  '+1-814-555-2901', null,                                 'Heavy boxes go to the rear roll-up door, not the showroom counter.'),
  ('40000000-0000-4000-a000-000000000009', 'Edinboro Office Solutions',    '412 East 12th St',    'Erie', 'PA', '16503', 'US', 42.1277, -80.0731, 'Lauren Petty',    '+1-814-555-0412', 'receiving@edinborooffice.example',   'Receiving accepts packages 9 AM – 4 PM only.'),
  ('40000000-0000-4000-a000-000000000010', 'Northcoast Restaurant Supply', '1640 East Lake Rd',   'Erie', 'PA', '16511', 'US', 42.1471, -80.0200, 'Carl Janssen',    '+1-814-555-1640', 'orders@northcoastsupply.example',    'Refrigerated drops: walk-in cooler is at the rear of the warehouse.');

-- ----------------------------------------------------------------------------
-- shipments
-- 0001–0022 are the shared sample shipments. 0001 (Bayfront) carries the
-- locked Stop-7 demo values (window 11–12, 4 parcels, 86 lb) used by the web
-- and mobile screens. 0023–0035 fill ERP-104's remaining stops.
-- ----------------------------------------------------------------------------
insert into shipments (id, tracking_number, customer_id, status, priority, risk_level, parcels, weight_lb, service_time_minutes, window_start, window_end, delivery_notes) values
  -- ERP-104 (shared)
  ('50000000-0000-4000-a000-000000000001', 'RPL-2026-0001', '40000000-0000-4000-a000-000000000001', 'in_transit', 'priority', 'moderate', 4, 86, 8, '2026-06-08 11:00:00-04', '2026-06-08 12:00:00-04', 'Use rear loading dock. Ask for the receiving department. Loading dock entrance is behind the building.'),
  ('50000000-0000-4000-a000-000000000002', 'RPL-2026-0002', '40000000-0000-4000-a000-000000000005', 'delivered',  'express',  'moderate', 1,  4, 5, '2026-06-08 09:00:00-04', '2026-06-08 10:00:00-04', 'Time-sensitive customs paperwork.'),
  ('50000000-0000-4000-a000-000000000003', 'RPL-2026-0003', '40000000-0000-4000-a000-000000000009', 'delivered',  'standard', 'low',      6, 41, 9, '2026-06-08 09:30:00-04', '2026-06-08 12:30:00-04', null),
  ('50000000-0000-4000-a000-000000000004', 'RPL-2026-0004', '40000000-0000-4000-a000-000000000008', 'assigned',   'standard', 'low',      4, 88, 12, '2026-06-08 10:00:00-04', '2026-06-08 14:00:00-04', 'Use the rear roll-up door.'),
  ('50000000-0000-4000-a000-000000000005', 'RPL-2026-0005', '40000000-0000-4000-a000-000000000005', 'assigned',   'priority', 'low',      2, 11, 6, '2026-06-08 11:00:00-04', '2026-06-08 13:00:00-04', null),
  -- ERP-112 (shared)
  ('50000000-0000-4000-a000-000000000006', 'RPL-2026-0006', '40000000-0000-4000-a000-000000000002', 'delivered',  'priority', 'low',      2,  9, 5, '2026-06-08 08:30:00-04', '2026-06-08 10:00:00-04', 'Dental impressions — handle with care.'),
  ('50000000-0000-4000-a000-000000000007', 'RPL-2026-0007', '40000000-0000-4000-a000-000000000006', 'assigned',   'critical', 'elevated', 1,  6, 7, '2026-06-08 09:00:00-04', '2026-06-08 10:00:00-04', 'Refrigerated lab samples — hand directly to a nurse.'),
  ('50000000-0000-4000-a000-000000000008', 'RPL-2026-0008', '40000000-0000-4000-a000-000000000002', 'assigned',   'standard', 'low',      5, 18, 8, '2026-06-08 11:00:00-04', '2026-06-08 14:00:00-04', null),
  ('50000000-0000-4000-a000-000000000009', 'RPL-2026-0009', '40000000-0000-4000-a000-000000000006', 'assigned',   'standard', 'low',      4, 33, 7, '2026-06-08 12:30:00-04', '2026-06-08 15:30:00-04', null),
  -- ERP-118 (shared)
  ('50000000-0000-4000-a000-000000000010', 'RPL-2026-0010', '40000000-0000-4000-a000-000000000003', 'delivered',  'critical', 'high',     1,  3, 6, '2026-06-08 08:00:00-04', '2026-06-08 09:30:00-04', 'Schedule II prescription — pharmacist signature required.'),
  ('50000000-0000-4000-a000-000000000011', 'RPL-2026-0011', '40000000-0000-4000-a000-000000000004', 'delivered',  'priority', 'moderate', 2, 14, 8, '2026-06-08 09:00:00-04', '2026-06-08 11:00:00-04', 'Diagnostics kit — temperature-controlled bag.'),
  ('50000000-0000-4000-a000-000000000012', 'RPL-2026-0012', '40000000-0000-4000-a000-000000000007', 'assigned',   'express',  'moderate', 1,  7, 6, '2026-06-08 10:30:00-04', '2026-06-08 12:00:00-04', 'Vaccine cooler — sign-off by vet tech only.'),
  ('50000000-0000-4000-a000-000000000013', 'RPL-2026-0013', '40000000-0000-4000-a000-000000000003', 'assigned',   'standard', 'low',      6, 28, 9, '2026-06-08 12:00:00-04', '2026-06-08 15:00:00-04', null),
  ('50000000-0000-4000-a000-000000000014', 'RPL-2026-0014', '40000000-0000-4000-a000-000000000004', 'assigned',   'standard', 'low',      3, 16, 6, '2026-06-08 13:00:00-04', '2026-06-08 16:00:00-04', null),
  -- ERP-121 (shared)
  ('50000000-0000-4000-a000-000000000015', 'RPL-2026-0015', '40000000-0000-4000-a000-000000000002', 'delivered',  'priority', 'moderate', 1, 47, 11, '2026-06-08 08:45:00-04', '2026-06-08 10:45:00-04', 'Replacement sterilizer — needs both crew members to unload.'),
  ('50000000-0000-4000-a000-000000000016', 'RPL-2026-0016', '40000000-0000-4000-a000-000000000006', 'assigned',   'priority', 'moderate', 2, 12, 7, '2026-06-08 10:00:00-04', '2026-06-08 12:00:00-04', null),
  ('50000000-0000-4000-a000-000000000017', 'RPL-2026-0017', '40000000-0000-4000-a000-000000000001', 'assigned',   'standard', 'low',      5, 24, 8, '2026-06-08 11:30:00-04', '2026-06-08 14:30:00-04', null),
  ('50000000-0000-4000-a000-000000000018', 'RPL-2026-0018', '40000000-0000-4000-a000-000000000007', 'assigned',   'standard', 'low',      4, 55, 10, '2026-06-08 13:00:00-04', '2026-06-08 16:00:00-04', 'Heavy bags of prescription pet food.'),
  -- ERP-127 (shared)
  ('50000000-0000-4000-a000-000000000019', 'RPL-2026-0019', '40000000-0000-4000-a000-000000000010', 'assigned',   'express',  'moderate', 4, 64, 12, '2026-06-08 09:00:00-04', '2026-06-08 10:30:00-04', 'Refrigerated produce — walk-in cooler in the rear.'),
  ('50000000-0000-4000-a000-000000000020', 'RPL-2026-0020', '40000000-0000-4000-a000-000000000008', 'assigned',   'standard', 'low',      2, 38, 7, '2026-06-08 10:30:00-04', '2026-06-08 13:00:00-04', null),
  ('50000000-0000-4000-a000-000000000021', 'RPL-2026-0021', '40000000-0000-4000-a000-000000000010', 'assigned',   'priority', 'low',      6, 71, 11, '2026-06-08 11:30:00-04', '2026-06-08 14:00:00-04', null),
  ('50000000-0000-4000-a000-000000000022', 'RPL-2026-0022', '40000000-0000-4000-a000-000000000005', 'assigned',   'standard', 'low',      3, 19, 6, '2026-06-08 13:00:00-04', '2026-06-08 16:00:00-04', null),
  -- ERP-104 fill stops (new, reusing the same Erie customers)
  ('50000000-0000-4000-a000-000000000023', 'RPL-2026-0023', '40000000-0000-4000-a000-000000000009', 'delivered',  'standard', 'low',      3, 18, 6, '2026-06-08 08:00:00-04', '2026-06-08 09:30:00-04', null),
  ('50000000-0000-4000-a000-000000000024', 'RPL-2026-0024', '40000000-0000-4000-a000-000000000010', 'delivered',  'standard', 'low',      5, 42, 8, '2026-06-08 08:30:00-04', '2026-06-08 10:00:00-04', null),
  ('50000000-0000-4000-a000-000000000035', 'RPL-2026-0035', '40000000-0000-4000-a000-000000000006', 'delivered',  'standard', 'low',      2, 15, 5, '2026-06-08 09:00:00-04', '2026-06-08 10:30:00-04', null),
  ('50000000-0000-4000-a000-000000000025', 'RPL-2026-0025', '40000000-0000-4000-a000-000000000002', 'delivered',  'priority', 'low',      2, 12, 5, '2026-06-08 10:00:00-04', '2026-06-08 11:30:00-04', null),
  ('50000000-0000-4000-a000-000000000026', 'RPL-2026-0026', '40000000-0000-4000-a000-000000000003', 'assigned',   'priority', 'moderate', 3, 14, 6, '2026-06-08 11:00:00-04', '2026-06-08 13:00:00-04', null),
  ('50000000-0000-4000-a000-000000000027', 'RPL-2026-0027', '40000000-0000-4000-a000-000000000004', 'assigned',   'priority', 'elevated', 2,  9, 7, '2026-06-08 11:30:00-04', '2026-06-08 12:32:00-04', 'Side entrance after 11 AM.'),
  ('50000000-0000-4000-a000-000000000028', 'RPL-2026-0028', '40000000-0000-4000-a000-000000000006', 'assigned',   'standard', 'low',      4, 26, 7, '2026-06-08 13:00:00-04', '2026-06-08 15:00:00-04', null),
  ('50000000-0000-4000-a000-000000000029', 'RPL-2026-0029', '40000000-0000-4000-a000-000000000007', 'assigned',   'standard', 'low',      3, 31, 8, '2026-06-08 13:30:00-04', '2026-06-08 15:30:00-04', null),
  ('50000000-0000-4000-a000-000000000030', 'RPL-2026-0030', '40000000-0000-4000-a000-000000000008', 'assigned',   'standard', 'low',      5, 47, 9, '2026-06-08 13:30:00-04', '2026-06-08 16:00:00-04', null),
  ('50000000-0000-4000-a000-000000000031', 'RPL-2026-0031', '40000000-0000-4000-a000-000000000002', 'assigned',   'standard', 'low',      2,  8, 5, '2026-06-08 14:00:00-04', '2026-06-08 16:00:00-04', null),
  ('50000000-0000-4000-a000-000000000032', 'RPL-2026-0032', '40000000-0000-4000-a000-000000000005', 'assigned',   'standard', 'low',      1,  5, 5, '2026-06-08 14:00:00-04', '2026-06-08 16:30:00-04', null),
  ('50000000-0000-4000-a000-000000000033', 'RPL-2026-0033', '40000000-0000-4000-a000-000000000009', 'assigned',   'standard', 'low',      4, 22, 6, '2026-06-08 14:30:00-04', '2026-06-08 16:30:00-04', null),
  ('50000000-0000-4000-a000-000000000034', 'RPL-2026-0034', '40000000-0000-4000-a000-000000000010', 'assigned',   'standard', 'low',      6, 53, 9, '2026-06-08 15:00:00-04', '2026-06-08 17:00:00-04', null);

-- ----------------------------------------------------------------------------
-- routes (planned vs optimized mileage matches the analytics screen)
-- ----------------------------------------------------------------------------
insert into routes (id, code, route_date, driver_id, vehicle_id, status, baseline_distance_mi, total_distance_mi, estimated_duration_minutes, start_time, end_time) values
  ('60000000-0000-4000-a000-000000000104', 'ERP-104', '2026-06-08', '20000000-0000-4000-a000-000000000001', '30000000-0000-4000-a000-000000000004', 'in_progress', 46.4, 40.2, 530, '2026-06-08 07:45:00-04', '2026-06-08 16:35:00-04'),
  ('60000000-0000-4000-a000-000000000112', 'ERP-112', '2026-06-08', '20000000-0000-4000-a000-000000000002', '30000000-0000-4000-a000-000000000012', 'in_progress', 68.5, 56.1, 540, '2026-06-08 07:30:00-04', '2026-06-08 16:30:00-04'),
  ('60000000-0000-4000-a000-000000000118', 'ERP-118', '2026-06-08', '20000000-0000-4000-a000-000000000003', '30000000-0000-4000-a000-000000000018', 'in_progress', 26.9, 22.8, 540, '2026-06-08 07:15:00-04', '2026-06-08 16:15:00-04'),
  ('60000000-0000-4000-a000-000000000121', 'ERP-121', '2026-06-08', '20000000-0000-4000-a000-000000000004', '30000000-0000-4000-a000-000000000021', 'in_progress', 58.4, 51.7, 540, '2026-06-08 07:30:00-04', '2026-06-08 16:30:00-04'),
  ('60000000-0000-4000-a000-000000000127', 'ERP-127', '2026-06-08', '20000000-0000-4000-a000-000000000005', '30000000-0000-4000-a000-000000000027', 'assigned',    28.0, 24.0, 270, '2026-06-08 08:15:00-04', '2026-06-08 12:45:00-04');

-- ----------------------------------------------------------------------------
-- route_stops — ERP-104: the locked 18-stop driver demo
--   6 delivered • stop 7 Bayfront en route (ETA 11:18) • stop 9 Lakeview at
--   risk (window closes 12:32, projected +8 min). Stop UUIDs: 7…-0104NN.
--   Leg distances are demo approximations; route totals are authoritative.
-- ----------------------------------------------------------------------------
insert into route_stops (id, route_id, shipment_id, sequence, delivery_status, at_risk, risk_reason, eta, arrived_at, completed_at, distance_from_previous_mi) values
  ('70000000-0000-4000-a000-000000010401', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000023',  1, 'delivered', false, null, '2026-06-08 08:20:00-04', '2026-06-08 08:18:00-04', '2026-06-08 08:26:00-04', 2.2),
  ('70000000-0000-4000-a000-000000010402', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000024',  2, 'delivered', false, null, '2026-06-08 08:50:00-04', '2026-06-08 08:52:00-04', '2026-06-08 09:01:00-04', 2.4),
  ('70000000-0000-4000-a000-000000010403', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000002',  3, 'delivered', false, null, '2026-06-08 09:08:00-04', '2026-06-08 09:11:00-04', '2026-06-08 09:17:00-04', 1.6),
  ('70000000-0000-4000-a000-000000010404', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000035',  4, 'delivered', false, null, '2026-06-08 09:35:00-04', '2026-06-08 09:33:00-04', '2026-06-08 09:41:00-04', 2.1),
  ('70000000-0000-4000-a000-000000010405', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000003',  5, 'delivered', false, null, '2026-06-08 10:05:00-04', '2026-06-08 10:07:00-04', '2026-06-08 10:16:00-04', 2.2),
  ('70000000-0000-4000-a000-000000010406', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000025',  6, 'delivered', false, null, '2026-06-08 10:30:00-04', '2026-06-08 10:32:00-04', '2026-06-08 10:38:00-04', 1.8),
  ('70000000-0000-4000-a000-000000010407', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000001',  7, 'en_route',  false, null, '2026-06-08 11:18:00-04', null, null, 2.6),
  ('70000000-0000-4000-a000-000000010408', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000026',  8, 'pending',   false, null, '2026-06-08 11:55:00-04', null, null, 2.1),
  ('70000000-0000-4000-a000-000000010409', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000027',  9, 'pending',   true,  'Projected to miss the 12:32 PM window by 8 minutes', '2026-06-08 12:40:00-04', null, null, 3.2),
  ('70000000-0000-4000-a000-000000010410', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000005', 10, 'pending',   false, null, '2026-06-08 12:55:00-04', null, null, 2.9),
  ('70000000-0000-4000-a000-000000010411', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000004', 11, 'pending',   false, null, '2026-06-08 13:25:00-04', null, null, 2.4),
  ('70000000-0000-4000-a000-000000010412', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000028', 12, 'pending',   false, null, '2026-06-08 14:00:00-04', null, null, 2.8),
  ('70000000-0000-4000-a000-000000010413', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000029', 13, 'pending',   false, null, '2026-06-08 14:25:00-04', null, null, 2.6),
  ('70000000-0000-4000-a000-000000010414', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000030', 14, 'pending',   false, null, '2026-06-08 14:50:00-04', null, null, 2.2),
  ('70000000-0000-4000-a000-000000010415', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000031', 15, 'pending',   false, null, '2026-06-08 15:15:00-04', null, null, 2.4),
  ('70000000-0000-4000-a000-000000010416', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000032', 16, 'pending',   false, null, '2026-06-08 15:40:00-04', null, null, 2.0),
  ('70000000-0000-4000-a000-000000010417', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000033', 17, 'pending',   false, null, '2026-06-08 16:00:00-04', null, null, 1.7),
  ('70000000-0000-4000-a000-000000010418', '60000000-0000-4000-a000-000000000104', '50000000-0000-4000-a000-000000000034', 18, 'pending',   false, null, '2026-06-08 16:20:00-04', null, null, 2.0);

-- ERP-112 (Sarah Chen) — Millcreek lab samples flagged at risk
insert into route_stops (id, route_id, shipment_id, sequence, delivery_status, at_risk, risk_reason, eta, arrived_at, completed_at, distance_from_previous_mi) values
  ('70000000-0000-4000-a000-000000011201', '60000000-0000-4000-a000-000000000112', '50000000-0000-4000-a000-000000000006', 1, 'delivered', false, null, '2026-06-08 08:48:00-04', '2026-06-08 08:46:00-04', '2026-06-08 08:53:00-04', 5.7),
  ('70000000-0000-4000-a000-000000011202', '60000000-0000-4000-a000-000000000112', '50000000-0000-4000-a000-000000000007', 2, 'en_route',  true,  'Tight time window — projected to miss the delivery window', '2026-06-08 09:22:00-04', null, null, 3.4),
  ('70000000-0000-4000-a000-000000011203', '60000000-0000-4000-a000-000000000112', '50000000-0000-4000-a000-000000000008', 3, 'pending',   false, null, '2026-06-08 11:11:00-04', null, null, 3.1),
  ('70000000-0000-4000-a000-000000011204', '60000000-0000-4000-a000-000000000112', '50000000-0000-4000-a000-000000000009', 4, 'pending',   false, null, '2026-06-08 12:48:00-04', null, null, 3.4);

-- ERP-118 (David Kim)
insert into route_stops (id, route_id, shipment_id, sequence, delivery_status, at_risk, risk_reason, eta, arrived_at, completed_at, distance_from_previous_mi) values
  ('70000000-0000-4000-a000-000000011801', '60000000-0000-4000-a000-000000000118', '50000000-0000-4000-a000-000000000010', 1, 'delivered', false, null, '2026-06-08 08:18:00-04', '2026-06-08 08:14:00-04', '2026-06-08 08:21:00-04', 6.2),
  ('70000000-0000-4000-a000-000000011802', '60000000-0000-4000-a000-000000000118', '50000000-0000-4000-a000-000000000011', 2, 'delivered', false, null, '2026-06-08 09:43:00-04', '2026-06-08 09:48:00-04', '2026-06-08 09:56:00-04', 3.7),
  ('70000000-0000-4000-a000-000000011803', '60000000-0000-4000-a000-000000000118', '50000000-0000-4000-a000-000000000012', 3, 'en_route',  false, null, '2026-06-08 11:02:00-04', null, null, 5.2),
  ('70000000-0000-4000-a000-000000011804', '60000000-0000-4000-a000-000000000118', '50000000-0000-4000-a000-000000000013', 4, 'pending',   false, null, '2026-06-08 12:21:00-04', null, null, 5.8),
  ('70000000-0000-4000-a000-000000011805', '60000000-0000-4000-a000-000000000118', '50000000-0000-4000-a000-000000000014', 5, 'pending',   false, null, '2026-06-08 13:36:00-04', null, null, 4.4);

-- ERP-121 (Elena Rodriguez) — route running behind (Delayed on the dashboard)
insert into route_stops (id, route_id, shipment_id, sequence, delivery_status, at_risk, risk_reason, eta, arrived_at, completed_at, distance_from_previous_mi) values
  ('70000000-0000-4000-a000-000000012101', '60000000-0000-4000-a000-000000000121', '50000000-0000-4000-a000-000000000015', 1, 'delivered', false, null, '2026-06-08 09:11:00-04', '2026-06-08 09:08:00-04', '2026-06-08 09:23:00-04', 5.9),
  ('70000000-0000-4000-a000-000000012102', '60000000-0000-4000-a000-000000000121', '50000000-0000-4000-a000-000000000016', 2, 'en_route',  false, null, '2026-06-08 10:19:00-04', null, null, 2.8),
  ('70000000-0000-4000-a000-000000012103', '60000000-0000-4000-a000-000000000121', '50000000-0000-4000-a000-000000000017', 3, 'pending',   false, null, '2026-06-08 11:54:00-04', null, null, 6.7),
  ('70000000-0000-4000-a000-000000012104', '60000000-0000-4000-a000-000000000121', '50000000-0000-4000-a000-000000000018', 4, 'pending',   true,  'Route running 12 minutes behind schedule', '2026-06-08 13:48:00-04', null, null, 8.5);

-- ERP-127 (James Carter) — assigned, not yet started
insert into route_stops (id, route_id, shipment_id, sequence, delivery_status, at_risk, risk_reason, eta, arrived_at, completed_at, distance_from_previous_mi) values
  ('70000000-0000-4000-a000-000000012701', '60000000-0000-4000-a000-000000000127', '50000000-0000-4000-a000-000000000019', 1, 'pending', false, null, '2026-06-08 09:21:00-04', null, null, 6.4),
  ('70000000-0000-4000-a000-000000012702', '60000000-0000-4000-a000-000000000127', '50000000-0000-4000-a000-000000000020', 2, 'pending', false, null, '2026-06-08 10:42:00-04', null, null, 3.9),
  ('70000000-0000-4000-a000-000000012703', '60000000-0000-4000-a000-000000000127', '50000000-0000-4000-a000-000000000021', 3, 'pending', false, null, '2026-06-08 11:53:00-04', null, null, 4.1),
  ('70000000-0000-4000-a000-000000012704', '60000000-0000-4000-a000-000000000127', '50000000-0000-4000-a000-000000000022', 4, 'pending', false, null, '2026-06-08 13:12:00-04', null, null, 5.2);

-- ----------------------------------------------------------------------------
-- driver_locations — pings matching the live-tracking event stream
-- ----------------------------------------------------------------------------
insert into driver_locations (id, driver_id, route_id, latitude, longitude, heading_deg, speed_mph, battery_pct, recorded_at) values
  ('80000000-0000-4000-a000-000000000001', '20000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000104', 42.135200, -80.083400, 145, 24.0, 81, '2026-06-08 10:42:15-04'),
  ('80000000-0000-4000-a000-000000000002', '20000000-0000-4000-a000-000000000003', '60000000-0000-4000-a000-000000000118', 42.121800, -80.151200,  92, 31.0, 74, '2026-06-08 10:40:02-04'),
  ('80000000-0000-4000-a000-000000000003', '20000000-0000-4000-a000-000000000004', '60000000-0000-4000-a000-000000000121', 42.089400, -80.102600, 210, 18.0, 66, '2026-06-08 10:38:45-04'),
  ('80000000-0000-4000-a000-000000000004', '20000000-0000-4000-a000-000000000002', '60000000-0000-4000-a000-000000000112', 42.071500, -80.094100, 178, 22.0, 88, '2026-06-08 10:36:10-04'),
  ('80000000-0000-4000-a000-000000000005', '20000000-0000-4000-a000-000000000001', '60000000-0000-4000-a000-000000000104', 42.139900, -80.087700, 130, 27.0, 82, '2026-06-08 10:32:00-04');

-- ----------------------------------------------------------------------------
-- optimization_jobs — the morning OR-Tools run behind the optimization screen
-- (238.4 → 195.6 mi = 42.8 mi saved ≈ 18% less distance, $68.40 fuel saved)
-- ----------------------------------------------------------------------------
insert into optimization_jobs (
  id, status, solver, requested_by, requested_at, started_at, completed_at,
  shipment_ids, vehicle_ids, route_ids,
  baseline_distance_mi, optimized_distance_mi, total_miles_saved, fuel_cost_saved_usd, runtime_ms
) values (
  '90000000-0000-4000-a000-000000000001',
  'succeeded',
  'google-or-tools',
  '10000000-0000-4000-a000-000000000002', -- Alex Rivera (dispatcher)
  '2026-06-08 06:50:00-04',
  '2026-06-08 06:50:05-04',
  '2026-06-08 06:50:07-04',
  (select array_agg(id) from shipments),
  (select array_agg(id) from vehicles),
  (select array_agg(id) from routes),
  238.4, 195.6, 42.8, 68.40, 2340
);

-- ----------------------------------------------------------------------------
-- proof_of_delivery_assets
-- Stop 6 (Erie Dental Group): submitted POD for the completed delivery.
-- Stop 7 (Bayfront Medical Supply): the locked POD-screen state — photo,
-- signature, 5-item checklist, and note staged as a draft (is_draft = true).
-- ----------------------------------------------------------------------------
insert into proof_of_delivery_assets (id, route_stop_id, asset_type, storage_path, payload, notes, is_draft, captured_by, captured_at) values
  -- Stop 6 — submitted
  ('a0000000-0000-4000-a000-000000000001', '70000000-0000-4000-a000-000000010406', 'photo',     'pod/2026-06-08/erp-104/stop-06/package.jpg',   null, null, false, '20000000-0000-4000-a000-000000000001', '2026-06-08 10:37:20-04'),
  ('a0000000-0000-4000-a000-000000000002', '70000000-0000-4000-a000-000000010406', 'signature', 'pod/2026-06-08/erp-104/stop-06/signature.png', null, null, false, '20000000-0000-4000-a000-000000000001', '2026-06-08 10:38:05-04'),
  -- Stop 7 — draft (POD screen demo state, delivered-at 11:22 AM)
  ('a0000000-0000-4000-a000-000000000003', '70000000-0000-4000-a000-000000010407', 'photo',     'pod/2026-06-08/erp-104/stop-07/package.jpg',   null, null, true,  '20000000-0000-4000-a000-000000000001', '2026-06-08 11:22:00-04'),
  ('a0000000-0000-4000-a000-000000000004', '70000000-0000-4000-a000-000000010407', 'signature', 'pod/2026-06-08/erp-104/stop-07/signature.png', null, null, true,  '20000000-0000-4000-a000-000000000001', '2026-06-08 11:22:00-04'),
  ('a0000000-0000-4000-a000-000000000005', '70000000-0000-4000-a000-000000010407', 'checklist', null,
   '{"items": [
      {"label": "Package condition confirmed",  "checked": true},
      {"label": "Customer received delivery",   "checked": true},
      {"label": "Time window met",              "checked": true},
      {"label": "Proof photo attached",         "checked": true},
      {"label": "Signature captured",           "checked": true}
    ]}'::jsonb,
   null, true, '20000000-0000-4000-a000-000000000001', '2026-06-08 11:22:00-04'),
  ('a0000000-0000-4000-a000-000000000006', '70000000-0000-4000-a000-000000010407', 'note', null, null, 'Left with receiving department.', true, '20000000-0000-4000-a000-000000000001', '2026-06-08 11:22:00-04');

-- ----------------------------------------------------------------------------
-- analytics_snapshots — the locked KPI values
-- daily: dispatcher dashboard • rolling_30d: Fleet Performance Analytics
-- ----------------------------------------------------------------------------
insert into analytics_snapshots (
  id, snapshot_date, period, total_deliveries, on_time_rate_pct, on_time_rate_range,
  miles_saved, fuel_cost_saved_usd, late_risk_reduction_pct,
  driver_efficiency_pct, route_efficiency_pct, avg_stops_per_hour, extras
) values
  ('b0000000-0000-4000-a000-000000000001', '2026-06-08', 'daily',       124, 92.6, '91–94%',  42.8,   68.40, 22, 89.3, 81.7, 4.1,
   '{"activeRoutes": 5, "stopsCompleted": 67, "avgDelayMin": 12, "gpsUpdatePct": 98}'::jsonb),
  ('b0000000-0000-4000-a000-000000000002', '2026-06-08', 'rolling_30d', 2486, 93.2, null,    1284.0, 2186.00, 22, null, 87.0, 4.1,
   '{"milesSavedByWeek": [268, 312, 420, 284], "bestRoute": "ERP-104", "mostCommonDelayReason": "traffic_congestion", "delayReasonSharePct": 41}'::jsonb);

-- Drop the transient org defaults so organization_id stays explicit in the
-- committed schema — no row may silently inherit a tenant (multi-tenant safety).
alter table vehicles            alter column organization_id drop default;
alter table drivers             alter column organization_id drop default;
alter table customers           alter column organization_id drop default;
alter table shipments           alter column organization_id drop default;
alter table routes              alter column organization_id drop default;
alter table driver_locations    alter column organization_id drop default;
alter table optimization_jobs   alter column organization_id drop default;
alter table analytics_snapshots alter column organization_id drop default;

commit;
