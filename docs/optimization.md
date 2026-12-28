# Route optimization

> Implemented. `POST /api/v1/optimization/jobs` runs a real Google OR-Tools solve
> over the plannable shipments and active fleet, stores the result in
> `optimization_jobs.result_json`, and the dispatcher web app renders it live.

## The problem (Vehicle Routing Problem)

Every morning RoutePulse has N shipments to deliver across Erie, PA and M trucks
to deliver them with. A **Vehicle Routing Problem (VRP)** asks: which shipments
go on which truck, and in what order, so total driving is minimized? Ours is the
**CVRPTW** variant — *capacitated* (trucks have parcel/weight limits) *with time
windows* (each shipment must arrive inside its delivery window):

- **Depot**: RoutePulse Erie Distribution Center (`FLEET_HQ` in
  `@routepulse/shared`, 42.1292 / −80.0851). Every route starts and ends there.
- **Stops**: shipments with status `pending`, `assigned`, or `in_transit`
  (the "plannable" set), geocoded via their customer record. Customers imported
  from CSV without coordinates get a deterministic demo geocode near Erie
  (hash of name+address → ±0.03°), so runs are reproducible.
- **Vehicles**: active vehicles that have an on-shift driver assigned.
- **One operating day at a time**: the run plans the latest manifest date in the
  selection — a fresh CSV import plans today; the seeded dataset plans 2026-06-08.

## How OR-Tools is used

`services/api/app/optimization/solver.py` builds a
`pywrapcp.RoutingModel` (OR-Tools routing library):

1. **Arc costs** — the inter-stop mileage matrix (hundredths of a mile as
   integers; OR-Tools needs integer costs).
2. **Capacity dimensions** — two `AddDimensionWithVehicleCapacity` dimensions
   (parcels and pounds). The running load on a route can never exceed the
   truck's `capacity_parcels` / `capacity_weight_lb`. Toggled by
   `avoidOverloadedVehicles`.
3. **Time dimension** — transit time = drive minutes (miles ÷ 28 mph blended
   urban speed) + service minutes at the departing stop. Each stop's cumulative
   time variable is constrained to its delivery window (`respectTimeWindows`);
   slack lets a driver wait for a window to open. Vehicle start/end are bounded
   to the 7:00–18:00 shift, and `SetSpanUpperBoundForVehicle` caps route length
   at `maxRouteDurationHours` (driver shift limit).
4. **Priority handling** — every stop gets an `AddDisjunction` with a
   priority-weighted drop penalty (critical/express ≫ priority ≫ standard).
   Penalties dwarf any travel cost, so stops are only dropped when constraints
   make them infeasible — and high-priority stops are dropped last. Dropped
   stops are reported in `unassignedShipmentIds`.
5. **Workload balancing** — `SetGlobalSpanCostCoefficient` on the distance
   dimension penalizes lopsided plans (`balanceWorkload`, or the
   `balance_workload` objective).
6. **Deterministic search** — `PATH_CHEAPEST_ARC` first solution +
   `GREEDY_DESCENT` local search. Greedy descent terminates at a local minimum
   rather than a wall-clock limit, so the same inputs always produce the same
   plan (tests and the demo stay stable). A 10 s time limit is a safety net only.

## Distance matrix

`app/optimization/distance.py` builds an (N+1)×(N+1) symmetric matrix over
depot + stops using **Haversine** (great-circle) distance scaled by a 1.3
road-circuity factor. The builder sits behind a `DistanceProvider` protocol so
the Mapbox Matrix API or Google Distance Matrix can replace it later without
touching the solver. Travel time is derived as `miles ÷ 28 mph`.

## Baseline vs optimized miles

- **Baseline** — the naive plan a dispatcher hand-assigning the manifest would
  roughly produce: stops in manifest order, split into contiguous chunks across
  the fleet, each truck driving depot → chunk in order → depot.
- **Optimized** — total miles of the OR-Tools solution.
- **Miles saved** = baseline − optimized. **Fuel saved** = miles saved ×
  `fuelCostPerMile` (default $1.60/mi blended operating cost, matching
  `FUEL_COST_USD_PER_MILE` in `@routepulse/shared`).

## Reported numbers are the solver's own

Every run reports the computed baseline and optimized miles; nothing is pinned
to display targets (`solverStatus.demoCalibration` is always `"off"`). For the
22 bundled fixture shipments the solver returns:

| Metric            | Value    |
| ----------------- | -------- |
| Baseline miles    | 92.0 mi  |
| Optimized miles   | 39.3 mi  |
| Miles saved       | 52.7 mi  |
| Fuel saved        | $84.32   |
| Time saved        | 1h 53m   |
| Late risk reduced | 35% (estimate) |

"Late risk reduced" is a rough estimate that scales with the share of distance
saved, capped at 35%; the solver does not model the baseline plan's ETAs, so it
is not a measured value. Miles are road-adjusted straight-line distances, not
turn-by-turn routing.

The dashboard KPI fixture and the seeded morning job mirror these numbers, and
`test_fixture_numbers_match_a_fresh_solver_run` fails if they drift apart.
With a seeded Postgres (35 shipments) the solver's output differs; the
`kpi_snapshots` and `optimization_jobs` rows in `supabase/seed.sql` still carry
older display values and should be regenerated from a real run.

## Job lifecycle

| Step | What happens |
| ---- | ------------ |
| `POST /api/v1/optimization/jobs` | Creates an `optimization_jobs` row (`running`), solves synchronously, stores the full result in `result_json`, marks `succeeded`/`failed`, returns the run summary. `POST /api/v1/optimization/run` is a legacy alias. |
| `GET /api/v1/optimization/jobs/{id}` | Job status; `resultJson` when succeeded, `errorMessage` when failed. |
| `POST /api/v1/optimization/jobs/{id}/save` | Persists the plan as `routes` + `route_stops`, assigns drivers/vehicles, flips `pending` shipments to `assigned`. Route codes follow the seed convention (`Truck 04` → `ERP-104`); taken codes roll to the next free number. Idempotent: saving again returns the existing routes. |

Failures (no plannable shipments, no available vehicles, infeasible model) are
**graceful**: the job is marked `failed` with an `errorMessage`, and the POST
response reports `status: "failed"` — not an HTTP 5xx.

**Status vocabularies are intentionally distinct.** The POST run payload (and
`resultJson`) uses the run-outcome vocabulary `completed | failed` — the locked
UI's language ("Optimization completed"). The job record returned by
`GET /jobs/{id}` uses the lifecycle vocabulary
`queued | running | succeeded | failed`, which mirrors the `optimization_jobs`
CHECK constraint and `packages/shared` types. A run *completes*; the job that
tracked it *succeeded*.

Without Postgres the API runs in fixture mode: the same solve happens over the
bundled sample data, jobs live in-process, and save is simulated
(`persistedToDatabase: false`).

## Running it locally

```bash
# 1. (optional) start Postgres/Redis and seed — fixture mode works without this
docker compose up -d
# apply migrations incl. 0002_optimization_result_json.sql, then seed.sql

# 2. start the API
cd services/api
.venv/Scripts/python -m uvicorn app.main:app --reload --port 8000

# 3. run an optimization
curl -X POST http://localhost:8000/api/v1/optimization/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "objective": "minimize_distance",
    "respectTimeWindows": true,
    "balanceWorkload": true,
    "avoidOverloadedVehicles": true,
    "prioritizeHighPriority": true,
    "fuelCostPerMile": 0.72,
    "maxRouteDurationHours": 8
  }'

# 4. read it back (use the jobId from step 3)
curl http://localhost:8000/api/v1/optimization/jobs/<jobId>

# 5. persist the routes
curl -X POST http://localhost:8000/api/v1/optimization/jobs/<jobId>/save
```

Or click **Run Optimization** on the dispatcher web app's Route Optimization
page — it calls the same endpoint and renders solver progress, metrics, and the
optimized route cards from the response (falling back to demo data if the API
is down).

## Tests

`services/api/tests/test_optimizer_engine.py` covers the Haversine helper,
matrix shape/symmetry, solver correctness (every stop exactly once), capacity
and time-window enforcement, and empty-input errors.
`services/api/tests/test_optimization.py` covers the endpoints: real solver totals
(and that the fixtures match them), response shape, the `/run` alias, job readback, idempotent save, and
graceful no-shipments / no-vehicles failures. All run in fixture mode — no
database needed — and are deterministic.
