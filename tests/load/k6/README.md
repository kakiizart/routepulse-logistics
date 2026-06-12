# tests/load/k6

[k6](https://k6.io/) performance & capacity tests — production layer **L14**.
Full methodology, targets, and capacity model: [`docs/performance-testing.md`](../../../docs/performance-testing.md).

## Setup

```bash
# Install k6: https://grafana.com/docs/k6/latest/set-up/install-k6/
# Windows: winget install k6 --source winget   (or: choco install k6)
# macOS:   brew install k6

# Start the stack the tests target:
pnpm infra:up                                   # Postgres + Redis
cd services/api && uvicorn app.main:app --port 8000
```

Every script reads `BASE_URL` (default `http://localhost:8000`) — nothing hits
production unless you explicitly point it there:

```bash
k6 run tests/load/k6/smoke.test.js
k6 run -e BASE_URL=https://staging.routepulse.example tests/load/k6/smoke.test.js
```

## Scenarios

| Script / `pnpm` alias                                | Workload                                             | Key thresholds                                   |
| ---------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------ |
| `smoke.test.js` · `load:smoke`                       | Health + core reads, 5 VUs × 30 s                    | errors <1%, p95 <500 ms                          |
| `api-load.test.js` · `load:api`                      | Dispatcher dashboard reads, ramp 10 → 50 VUs         | errors <1%, p95 <500 ms                          |
| `shipment-import-load.test.js` · `load:shipments`    | CSV manifest validation (valid / invalid / 124-stop) | 124-stop p95 <2 s, valid errors <1%              |
| `optimization-load.test.js` · `load:optimization`    | OR-Tools VRP solves, 3 VUs × 15 iterations           | create p95 <3 s, errors <1%, calibration applied |
| `gps-ingest.test.js` · `load:gps`                    | Driver GPS pings, 25 → 100 (→ 250) VUs               | errors <1%, p95 <300 ms                          |
| `websocket-live-tracking.test.js` · `load:websocket` | Dispatcher WS sessions, 10 → 25 (→ 50) connections   | connect & snapshot rate >99%                     |
| `analytics-load.test.js` · `load:analytics`          | KPI + overview aggregations, ramp 10 → 30 VUs        | errors <1%, p95 <700 ms                          |

`lib.js` holds the shared config (BASE_URL, seeded driver UUIDs from
`supabase/seed.sql`, Erie jitter). The GPS test posts to the seeded driver
UUIDs (`20000000-0000-4000-a000-00000000000{1..5}` — Marcus Johnson, Sarah
Chen, David Kim, Elena Rodriguez, James Carter) by default; when the API runs
**without** Postgres it serves fixture slug IDs instead, so add
`-e FIXTURE_IDS=true` in that mode.

## Environment flags

| Flag                            | Used by         | Effect                                                                  |
| ------------------------------- | --------------- | ----------------------------------------------------------------------- |
| `BASE_URL`                      | all             | Target API origin (default `http://localhost:8000`).                    |
| `PERSIST=true`                  | shipment import | Adds `?persist=true` — **writes** customers/shipments. Off by default.  |
| `SAVE_RESULTS=true`             | optimization    | Calls `POST /jobs/{id}/save` — **writes** routes/stops. Off by default. |
| `EXPECT_DEMO_CALIBRATION=false` | optimization    | Skip the `demoCalibration: applied` assertion on non-seeded data.       |
| `INCLUDE_PEAK=true`             | gps, websocket  | Adds the 250-driver / 50-dispatcher peak stage.                         |
| `FIXTURE_IDS=true`              | gps             | Use fixture slug driver IDs (API running without Postgres).             |
| `VUS`, `ITERATIONS`             | optimization    | Solver concurrency / total runs (defaults 3 / 15).                      |
| `SESSION_SECONDS`               | websocket       | How long each dispatcher holds the socket (default 30).                 |

## Keeping the demo database clean

- Import and optimization-save **writes are opt-in** (`PERSIST`, `SAVE_RESULTS`).
- Optimization runs always persist an `optimization_jobs` row; GPS pings land in
  Redis + `driver_locations`. Run those against the local Docker stack, then
  `pnpm infra:down` / re-seed if you want a pristine demo.
- The API also runs in fixtures mode (no Postgres/Redis) — fully side-effect-free.

## CI

`.github/workflows/performance-test.yml` runs any of these manually
(`workflow_dispatch` only — never on push, never against production by default).
