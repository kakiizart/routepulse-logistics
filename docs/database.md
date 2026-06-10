# Database

PostgreSQL 16 schema for RoutePulse Logistics. The SQL lives in `supabase/` and runs
unchanged on the local Docker container and on Supabase:

| File | Purpose |
| --- | --- |
| `supabase/migrations/0001_initial_schema.sql` | Tables, constraints, indexes, `updated_at` triggers |
| `supabase/seed.sql` | Erie, PA demo data matching the locked web + mobile screens |
| `supabase/policies.sql` | Supabase RLS policies (admin / dispatcher / driver) |

The schema mirrors `packages/shared/src/types.ts` 1:1 — every shared TypeScript enum
becomes a `CHECK` constraint, every entity becomes a table.

## Entity relationship overview

```
users 1──0..1 drivers ──currently assigned──▶ vehicles
                │  ▲
                │  └────────────┐
                ▼               │
driver_locations          routes (code, route_date, status)
                            │  driver_id ─▶ drivers
                            │  vehicle_id ─▶ vehicles
                            ▼
                       route_stops (sequence, delivery_status, at_risk, eta)
                            │  shipment_id ─▶ shipments ─▶ customers
                            ▼
                proof_of_delivery_assets (photo | signature | checklist | note)

optimization_jobs (requested_by ─▶ users; shipment/vehicle/route id arrays)
analytics_snapshots (no FKs — pre-aggregated KPI rows)
```

How the pieces connect:

- **users** are application accounts with a role (`admin`, `dispatcher`, `driver`). On
  Supabase, `users.id` equals `auth.users.id`, which is what the RLS policies key on.
- **drivers** optionally link to a user account (`user_id`) and to the **vehicle** they're
  driving this shift (`vehicle_id`, e.g. Marcus Johnson → Truck 04). Performance fields
  (`on_time_rate_pct`, `avg_stops_per_hour`) are rolling 30-day aggregates.
- **customers** hold the Erie delivery locations (address + lat/lng + receiving contact).
- **shipments** are individual parcels to deliver: tracking number, customer, time window,
  weight, priority, and risk level. A shipment exists independently of routing.
- **routes** are one driver + one vehicle + one date (ERP-104 = Marcus/Truck 04 on
  2026-06-08), with both `baseline_distance_mi` (naive plan) and `total_distance_mi`
  (optimized) so the analytics screen can show planned-vs-actual (46.4 → 40.2).
- **route_stops** is the ordered join between routes and shipments: `sequence` within the
  route (unique per route), live `delivery_status` (`pending → en_route → arrived →
  delivered | failed | skipped`), an `at_risk` flag + reason, ETA, and actual
  arrival/completion timestamps. This is the table both dashboards and the driver app
  read for progress.
- **driver_locations** is the cold GPS ping log (the hot path will live in Redis). Each
  ping carries position, heading, speed, battery, and `recorded_at`.
- **optimization_jobs** records each OR-Tools solver run: inputs (shipment/vehicle id
  arrays), outputs (route ids, baseline vs optimized miles, fuel saved, runtime), status.
- **proof_of_delivery_assets** and **analytics_snapshots** are covered below.

## Why these indexes

| Index | Query it serves |
| --- | --- |
| `routes (route_date)` | "Today's routes" — the root query of every dispatcher screen |
| `routes (driver_id)`, `routes (vehicle_id)` | Driver app home ("my route today"), per-vehicle history |
| `routes (status)`, `shipments (status)` | Dashboard counts (active routes, pending/in-transit shipments) |
| `route_stops (route_id)` | Loading a route's ordered stop list (driver app + dispatch) |
| `route_stops (shipment_id)` | "Which route carries this shipment?" (tracking number lookup) |
| `driver_locations (driver_id)`, `(route_id)`, `(recorded_at desc)` | Live-tracking lookups and time-windowed pruning of the ping log |
| `driver_locations (driver_id, recorded_at desc)` | The hot live-map query: latest ping per driver |
| `optimization_jobs (status)` | Worker polling for `queued` jobs; dashboard showing the active run |
| `drivers (vehicle_id)`, `(status)` | Fleet status board (who's on route / available) |
| `proof_of_delivery_assets (route_stop_id)` | Fetching the POD bundle for one stop |
| `analytics_snapshots (snapshot_date desc)` + unique `(snapshot_date, period)` | "Latest snapshot per period" + idempotent refresh upserts |

Uniqueness constraints double as integrity guards: `route_stops (route_id, sequence)`
prevents two stops with the same position, and `route_stops (route_id, shipment_id)`
prevents the same shipment appearing twice on a route.

## Proof of delivery

POD is modeled as **one row per artifact** in `proof_of_delivery_assets`, attached to a
`route_stop` (not the shipment — the same shipment could be re-attempted on a later route,
and each attempt gets its own evidence):

- `photo` / `signature` rows must carry a `storage_path` (object-storage key; enforced by
  a CHECK constraint). Files themselves go to Supabase Storage / S3 later.
- `checklist` rows store the item list in a `payload` jsonb column.
- `note` rows carry free text in `notes`.
- `is_draft = true` means the artifact is staged on-device but not submitted — exactly the
  state of the mobile POD screen for Stop 7 (Bayfront Medical Supply): photo, signature,
  5-item checklist, and the note "Left with receiving department." Submitting the POD
  flips the drafts to `false` and sets the stop's `delivery_status` to `delivered`.

## Analytics snapshots

`analytics_snapshots` stores **pre-aggregated KPI rows** so dashboards never scan the
operational tables: one row per `(snapshot_date, period)` with the headline metrics as
typed columns (deliveries, on-time %, miles saved, fuel saved, late-risk reduction,
efficiency rates) and an `extras` jsonb for chart payloads (e.g. `milesSavedByWeek`).

- `period = 'daily'` feeds the dispatcher dashboard KPI row (124 deliveries, 92.6% in the
  91–94% band, 42.8 mi, $68.40, 22% late-risk reduction).
- `period = 'rolling_30d'` feeds Fleet Performance Analytics (2,486 deliveries, 93.2%,
  87% route efficiency, 1,284 mi, $2,186).

A scheduled job (later phase) recomputes the current row from `routes`/`route_stops` and
upserts on the unique key, so refreshes are idempotent.

## Seed data (`supabase/seed.sql`)

Identities come from `packages/shared` (5 drivers, 5 trucks, 10 Erie customers, sample
shipments `RPL-2026-0001…0022`); the live operating-day state matches the locked UI
reference. Fixed, readable UUIDs are grouped by entity (`2…` drivers, `3…` vehicles,
`6…` routes, etc.) so cross-references are greppable.

The locked demo flow it guarantees:

- Marcus Johnson drives **Truck 04** on **ERP-104** (in progress, 46.4 → 40.2 mi),
  an **18-stop** route with 6 delivered:
  - Stop 6 — Erie Dental Group, **delivered** 10:38 AM (with submitted POD photo + signature)
  - Stop 7 — Bayfront Medical Supply, **en route**, ETA 11:18 AM, window 11:00–12:00,
    with the **draft POD bundle** (photo, signature, checklist, note)
  - Stop 8 — Presque Isle Pharmacy, pending
  - Stop 9 — Lakeview Clinic, pending + **at risk** (window closes 12:32, projected +8 min)
  - Stop 10 — Harbor Logistics, pending
- ERP-112/118/121 (Sarah Chen, David Kim, Elena Rodriguez) carry their shared sample
  stops with live statuses; ERP-127 (James Carter, Truck 27) is assigned but not started.
- Five GPS pings match the live-tracking event stream (10:42:15 Truck 04, 10:40:02
  Truck 18, 10:38:45 Truck 21 …).
- One **succeeded optimization job** (Google OR-Tools, requested by dispatcher Alex
  Rivera): 238.4 → 195.6 mi, 42.8 mi / $68.40 saved, 2,340 ms runtime.
- Two analytics snapshots with the locked KPI values (see above).

## RLS policies (`supabase/policies.sql`)

Supabase-only (they reference `auth.uid()`); the local plain-Postgres container skips
them. Helper functions `app_role()` / `app_driver_id()` (SECURITY DEFINER to avoid
policy recursion) drive three tiers:

- **admin** — full access to every table.
- **dispatcher** — manages shipments, routes, route stops, drivers, vehicles, customers,
  optimization jobs; reads locations, POD, analytics.
- **driver** — reads only routes/stops/shipments assigned to them; inserts only their own
  GPS pings; updates only their own stops' delivery state and their own draft POD assets.

## Applying locally

```powershell
# 1. Start Postgres + Redis (first start auto-runs everything in supabase/migrations/)
docker compose -f infra/docker-compose.yml up -d

# If the volume already exists from an earlier run, recreate it so the
# migration re-runs:
#   docker compose -f infra/docker-compose.yml down
#   docker volume rm routepulse_postgres_data
#   docker compose -f infra/docker-compose.yml up -d postgres

# 2. Load the demo seed
Get-Content supabase/seed.sql | docker exec -i routepulse-postgres psql -U routepulse -d routepulse -v ON_ERROR_STOP=1

# 3. Sanity check
docker exec routepulse-postgres psql -U routepulse -d routepulse -c "select code, status from routes order by code;"
```

Against Supabase (later phase): `supabase db push` for the migration, then run `seed.sql`
and `policies.sql` via the SQL editor or `psql` against the project connection string.

Connection string for local tools: `postgres://routepulse:routepulse@localhost:5432/routepulse`.

## How the API uses it

`services/api` connects on startup using `DATABASE_URL` / `REDIS_URL` (see
`services/api/.env.example`). When Postgres is reachable, the repository layer
(`services/api/app/repositories/`) serves all entity reads with async SQL; when it
isn't (or `DATABASE_ENABLED=false`), the service layer falls back to bundled fixture
data with identical response shapes. `GET /health` reports the live status of both
connections. Repository behavior against the seeded database is covered by
`services/api/tests/test_db_integration.py`, which skips itself when the
containers are down.
