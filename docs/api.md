# API

> Phase 2 foundation: REST reads under `/api/v1` serve the Erie demo data. Endpoints
> currently read seed-style fixtures (mirroring `supabase/seed.sql`); the service layer
> swaps to live Postgres without changing any path or payload shape.

## Conventions

- JSON in/out. UTF-8.
- All payloads are **camelCase**, matching `packages/shared/src/types.ts` 1:1.
- Timestamps are ISO-8601 with timezone (`2026-06-08T13:45:00-04:00`).
- IDs are UUID v4 in production; demo data uses readable slugs (`drv-marcus-johnson`).
- Errors follow RFC 7807 problem details (planned, later phase). For now: `{"detail": "..."}` with 4xx status.
- Pagination uses `?limit=` + `?cursor=` (planned, later phase).

OpenAPI is served at `/docs` (Swagger) and `/redoc`.

## Live endpoints

### `GET /health` — liveness

```json
{
  "status": "ok",
  "service": "routepulse-api",
  "version": "0.0.0",
  "environment": "local",
  "database": "unavailable (fixtures)",
  "redis": "unavailable"
}
```

200 = up. `database`/`redis` report `connected` when the Docker services are reachable;
the API serves fixture data either way.

### Auth (demo implementation)

| Method | Path                  | Purpose                                                          |
| ------ | --------------------- | ---------------------------------------------------------------- |
| POST   | `/api/v1/auth/login`  | `{email, password}` → demo bearer token + user (any password for a seed account) |
| GET    | `/api/v1/auth/me`     | Current user (mocked to the demo dispatcher until JWT auth lands) |

### Drivers

| Method | Path                          | Purpose                                  |
| ------ | ----------------------------- | ---------------------------------------- |
| GET    | `/api/v1/drivers`             | List drivers. Filter: `?status=on_route` |
| GET    | `/api/v1/drivers/{id}`        | Driver detail                            |

### Vehicles

| Method | Path                          | Purpose                                 |
| ------ | ----------------------------- | --------------------------------------- |
| GET    | `/api/v1/vehicles`            | List vehicles. Filter: `?status=active` |
| GET    | `/api/v1/vehicles/{id}`       | Vehicle detail                          |

### Shipments

| Method | Path                                 | Purpose                                                    |
| ------ | ------------------------------------ | ---------------------------------------------------------- |
| GET    | `/api/v1/shipments`                  | List shipments. Filters: `?status=pending&priority=critical` |
| GET    | `/api/v1/shipments/{id}`             | Shipment detail                                            |
| GET    | `/api/v1/shipments/{id}/customer`    | Delivery customer (address, geo, instructions)             |
| POST   | `/api/v1/shipments/import`           | Validate a CSV manifest (multipart `file`); `?persist=true` saves clean rows. See `docs/shipment-import.md` |

### Routes

| Method | Path                          | Purpose                                                  |
| ------ | ----------------------------- | -------------------------------------------------------- |
| GET    | `/api/v1/routes`              | List routes. Filters: `?status=in_progress&route_date=2026-06-08` |
| GET    | `/api/v1/routes/today`        | Today's routes (fixtures pin "today" to 2026-06-08)      |
| GET    | `/api/v1/routes/driver/{driverId}/today` | The driver app's day in one call: route, progress, and stops enriched with shipment + customer data (`customerName`, `address`, `contactName`, `contactPhone`, `windowStartIso/EndIso`, `priority`, `parcels`, `weightLb`, `specialInstructions`, per-stop `status`). 404 if the driver has no route today |
| GET    | `/api/v1/routes/{id}`         | Route detail incl. ordered stops                         |
| GET    | `/api/v1/routes/{id}/stops`   | Stops only                                               |

### Stops — driver actions (mobile app, see `docs/driver-workflow.md`)

`{stopId}` is the stop's **shipment id** (stops are keyed by shipment within a
route; the wire-format `RouteStop` exposes `shipmentId`, not a row uuid). All
five return the updated stop: `{shipmentId, routeId, sequence, status,
arrivedAtIso, completedAtIso, atRisk, riskReason}`.

| Method | Path                                        | Purpose                                                 |
| ------ | ------------------------------------------- | ------------------------------------------------------- |
| PATCH  | `/api/v1/stops/{stopId}/arrived`            | Driver arrived at the stop (`delivery_status='arrived'`, sets `arrived_at`) |
| PATCH  | `/api/v1/stops/{stopId}/delivered`          | Mark delivered (sets `completed_at`; shipment → `delivered`) |
| PATCH  | `/api/v1/stops/{stopId}/failed`             | Failed delivery attempt (shipment → `failed`)           |
| PATCH  | `/api/v1/stops/{stopId}/delay`              | Report a delay: `{reason?, delayMinutes?}` → flags the stop `at_risk` |
| POST   | `/api/v1/stops/{stopId}/proof-of-delivery`  | `{photoUrl?, signatureName?, checklist?, notes?}` → stores `proof_of_delivery_assets` rows and marks the stop delivered. MVP: photo/signature are placeholder values |

With Postgres up, actions persist to `route_stops` / `shipments` /
`proof_of_delivery_assets`. In fixture mode they live in an in-process overlay
(the bundled fixtures are never mutated), so the demo stays interactive
without Docker but resets on API restart.

### Optimization (Google OR-Tools — see `docs/optimization.md`)

| Method | Path                                  | Purpose                                            |
| ------ | ------------------------------------- | -------------------------------------------------- |
| GET    | `/api/v1/optimization/jobs`           | List solver runs (fixture: the 42.8-mi-saved morning run) |
| GET    | `/api/v1/optimization/jobs/{id}`      | Job status + `resultJson` (succeeded) or `errorMessage` (failed) |
| POST   | `/api/v1/optimization/jobs`           | Run the VRP solver; returns the run summary + optimized routes. Body options: `objective`, `respectTimeWindows`, `balanceWorkload`, `avoidOverloadedVehicles`, `prioritizeHighPriority`, `fuelCostPerMile`, `maxRouteDurationHours`, `shipmentIds`, `vehicleIds` (all optional). Failures return `status: "failed"` in the body, not a 5xx |
| POST   | `/api/v1/optimization/jobs/{id}/save` | Persist the plan as `routes` + `route_stops`, assign drivers/vehicles, mark pending shipments assigned (idempotent) |
| POST   | `/api/v1/optimization/run`            | Legacy alias for `POST /jobs`                      |

`POST /jobs` response shape (camelCase, abridged):

```json
{
  "jobId": "…", "status": "completed", "solver": "Google OR-Tools",
  "baselineMiles": 238.4, "optimizedMiles": 195.6, "milesSaved": 42.8,
  "fuelSaved": 68.4, "timeSavedMinutes": 94, "lateRiskReducedPercent": 22,
  "routes": [{
    "routeCode": "ERP-104", "driverName": "Marcus Johnson", "truckNumber": "Truck 04",
    "stops": 6, "totalMiles": 29.4, "efficiencyScore": 94,
    "stopSequence": [{ "stopOrder": 1, "shipmentId": "…", "customerName": "…",
      "address": "…", "eta": "…", "deliveryWindow": "8:30 AM – 10:30 AM",
      "priority": "priority", "riskLevel": "on_time" }]
  }],
  "solverStatus": { "distanceMatrix": "generated", "timeWindowConstraints": "applied",
    "capacityConstraints": "applied", "optimizationStatus": "completed",
    "demoCalibration": "applied" }
}
```

Status vocabularies: the run payload reports `completed | failed` (run
outcome, the UI's language), while the job record from `GET /jobs/{id}`
reports `queued | running | succeeded | failed` (lifecycle, matching the
`optimization_jobs` CHECK constraint and shared types). Intentional — see
`docs/optimization.md`.

### Analytics

| Method | Path                          | Purpose                                                    |
| ------ | ----------------------------- | ---------------------------------------------------------- |
| GET    | `/api/v1/analytics/kpis`      | Headline KPI snapshot (matches `KpiSnapshot` in shared)    |
| GET    | `/api/v1/analytics/overview`  | Fleet/shipments/routes summaries + KPI snapshot in one call |

### Tracking (REST + WebSocket — see `docs/live-tracking.md`)

| Method | Path                                     | Purpose                              |
| ------ | ---------------------------------------- | ------------------------------------ |
| POST   | `/api/v1/drivers/{driverId}/location`    | Ingest a GPS ping: `{routeId?, lat, lng, speed?, heading?, recordedAt?}`. Caches latest in Redis, persists to `driver_locations`, fans out to dispatchers. 404 unknown driver, 400 unknown route |
| GET    | `/api/v1/tracking/fleet`                 | Latest position + route progress per driver: `driverId`, `driverName`, `truckNumber`, `routeCode`, `lat`, `lng`, `speed`, `heading`, `status`, `lastUpdated`, `completedStops`, `totalStops`, `riskLevel` |
| GET    | `/api/v1/tracking/drivers/{driverId}`    | Latest ping for one driver (404 if none) |
| WS     | `/api/v1/ws/dispatch/live-tracking`      | Dispatcher stream: `fleet_snapshot` on connect, then `driver_location_updated` events; `heartbeat` after 30 s idle, answers `ping` with `pong` |

Dev tool: `services/api/scripts/simulate_gps.py` streams simulated Erie pings
into the ingest endpoint (`--all` for all five seeded drivers).

## Planned endpoints (later phases)

| Method | Path                                | Purpose                              |
| ------ | ----------------------------------- | ------------------------------------ |
| WS     | `/ws/driver/{id}/location`          | Driver location upstream (mobile currently POSTs `/drivers/{id}/location` per ping) |
