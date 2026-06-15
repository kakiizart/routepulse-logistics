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
| `gps-ingest.test.js` · `load:gps`                    | Driver GPS pings — arrival-rate profiles 5 / 20 / →50 req/s | errors <1% (stress <5% safety); p95 <300 / <600 / observed |
| `websocket-live-tracking.test.js` · `load:websocket` | Dispatcher WS sessions, 10 → 25 (→ 50) connections   | connect & snapshot rate >99%                     |
| `analytics-load.test.js` · `load:analytics`          | KPI + overview aggregations, ramp 10 → 30 VUs        | errors <1%, p95 <700 ms                          |

`lib.js` holds the shared config (BASE_URL, seeded driver UUIDs from
`supabase/seed.sql`, Erie jitter). The GPS test posts to the seeded driver
UUIDs (`20000000-0000-4000-a000-00000000000{1..5}` — Marcus Johnson, Sarah
Chen, David Kim, Elena Rodriguez, James Carter) by default; when the API runs
**without** Postgres it serves fixture slug IDs instead, so add
`-e FIXTURE_IDS=true` in that mode.

### GPS ingest profiles

`gps-ingest.test.js` drives a fixed **arrival rate** (constant-arrival-rate
executor) rather than looping VUs, so the request rate matches a fleet pinging
every 5 s — `N drivers ÷ 5 s ≈ N/5 req/s` — instead of "as fast as latency
allows". Select with `-e PROFILE=…` (default `normal`):

| `PROFILE`  | Fleet model                  | Rate       | Duration | Latency threshold | Error budget        |
| ---------- | ---------------------------- | ---------- | -------- | ----------------- | ------------------- |
| `normal`   | 25 drivers /5 s              | ~5 req/s   | ~2 min   | p95 < 300 ms      | < 1%                |
| `capacity` | 100 drivers /5 s             | ~20 req/s  | ~3 min   | p95 < 600 ms      | < 1%                |
| `stress`   | →250 drivers /5 s (ramped)   | →~50 req/s | ~4.5 min | observed (not asserted) | < 5% (safety net) |

```bash
pnpm load:gps                          # normal (default) — 5 req/s, p95 < 300 ms
pnpm load:gps -- -e PROFILE=capacity   # 100-driver capacity — 20 req/s, p95 < 600 ms
pnpm load:gps -- -e PROFILE=stress     # ramp to ~50 req/s — find the knee
# equivalent dedicated aliases:
pnpm load:gps:capacity
pnpm load:gps:stress
```

`normal` and `capacity` are SLO gates (latency **and** error thresholds must
pass). `stress` deliberately pushes past capacity to locate degradation: only
the 5% error-rate safety rail is asserted, and latency / `dropped_iterations`
(k6 could not hold the target rate) are read as **observed** breaking-point
signals, not a production SLO.

## Environment flags

| Flag                            | Used by         | Effect                                                                  |
| ------------------------------- | --------------- | ----------------------------------------------------------------------- |
| `BASE_URL`                      | all             | Target API origin (default `http://localhost:8000`).                    |
| `PERSIST=true`                  | shipment import | Adds `?persist=true` — **writes** customers/shipments. Off by default.  |
| `SAVE_RESULTS=true`             | optimization    | Calls `POST /jobs/{id}/save` — **writes** routes/stops. Off by default. |
| `EXPECT_DEMO_CALIBRATION=false` | optimization    | Skip the `demoCalibration: applied` assertion on non-seeded data.       |
| `PROFILE`                       | gps             | `normal` (default, ~5 req/s) · `capacity` (~20 req/s) · `stress` (→~50 req/s). |
| `INCLUDE_PEAK=true`             | websocket       | Adds the 50-dispatcher peak stage. (gps now uses `PROFILE=stress`.)     |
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
