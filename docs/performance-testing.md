# Performance testing & capacity planning (L14)

Tooling: [k6](https://k6.io/). Scenarios live in [`tests/load/k6/`](../tests/load/k6/)
(see its README for flags and the scenario table). This document covers the
methodology, RoutePulse's performance targets, and what each test proves about
logistics production readiness.

## Test taxonomy

| Type       | Question it answers                                                 | In this repo                                                                                               |
| ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Smoke**  | Is the system up and sane under trivial load?                       | `smoke.test.js` — run first, gate for everything else.                                                     |
| **Load**   | Does it meet SLOs at _expected_ traffic?                            | `api-load.test.js`, `analytics-load.test.js`, import + optimization defaults.                              |
| **Stress** | Where does it break as traffic exceeds expectations?                | `INCLUDE_PEAK=true` stages (250 GPS devices, 50 WS dispatchers); raise `target`s further to find the knee. |
| **Spike**  | Does it survive a sudden burst and recover?                         | Shorten the ramp stages (e.g. `30s` → `5s`) on the gps/api scripts.                                        |
| **Soak**   | Does it degrade over hours (leaks, connection pools, Redis growth)? | Stretch a steady stage to 1–2 h, e.g. `api-load` at 10 VUs; watch memory + `driver_locations` growth.      |

## RoutePulse performance targets

Derived from the dispatcher/driver UX budgets and the capacity model below.

| Workload                                | SLO (p95)    | Error budget | Scenario                  |
| --------------------------------------- | ------------ | ------------ | ------------------------- |
| Core reads (health, drivers, routes)    | < 500 ms     | < 1%         | `smoke`, `api-load`       |
| Dispatcher dashboard at 50 concurrent   | < 500 ms     | < 1%         | `api-load`                |
| CSV manifest validation (124 stops)     | < 2 000 ms   | < 1% (valid) | `shipment-import-load`    |
| OR-Tools optimization run (demo fleet)  | < 3 000 ms   | < 1%         | `optimization-load`       |
| GPS ping ingest at 100 devices          | < 300 ms     | < 1%         | `gps-ingest`              |
| WS connect + fleet snapshot             | connect >99% | —            | `websocket-live-tracking` |
| Analytics aggregations at 30 concurrent | < 700 ms     | < 1%         | `analytics-load`          |

WS event fan-out latency (`driver_location_updated` arrival after a ping) is
not asserted as a threshold yet: it needs a GPS publisher running alongside the
WS test. Measure it by running `load:gps` and `load:websocket` together and
reading the `ws_location_events_received` counter; a per-event latency trend is
a future improvement (timestamp inside the ping payload echoed in the event).

## What each test proves for production readiness

- **Smoke** — the deploy is alive: API process, fixture/DB wiring, and the five
  endpoints every client touches first.
- **Dispatcher API load** — a dispatch office (up to 50 concurrent dashboard
  sessions) can work the morning rush without read latency breaking the UI.
- **Shipment import** — a customer can upload a full day's 124-stop manifest
  and get row-level validation back in interactive time; malformed manifests
  produce structured validation output, never a 5xx.
- **Optimization** — repeated OR-Tools solves stay within the planning-screen
  budget and the job lifecycle (`completed` run → `succeeded` job record) holds
  under concurrent requests.
- **GPS ingest** — the write path (Redis cache + Postgres persist + WS fan-out)
  keeps up with a full fleet pinging; 100 VUs at 1 ping/s ≈ a 1 000-driver
  fleet at the real 10 s cadence.
- **WebSocket live tracking** — every dispatcher who opens the map gets a fleet
  snapshot immediately and the server holds N concurrent sockets (heartbeats,
  ping/pong) without dropping them.
- **Analytics** — the heaviest aggregation queries don't starve the rest of the
  API when leadership dashboards are open all day.

## Capacity assumptions

- ~50 drivers per dispatcher; ~150 shipments per driver per day.
- GPS ping every 10 s while on route → ~6 pings/min/driver →
  a 1 000-driver fleet ≈ 100 pings/s sustained (the `gps-ingest` 100-VU stage).
- Peak fan-out: 50 dispatchers × full-fleet event stream (the
  `INCLUDE_PEAK` WS stage).
- One optimization run per dispatcher per planning session; bursts of ~3
  concurrent solves (the `optimization-load` default).

Refine these against real telemetry once available, then size infra with
~2× headroom over the measured knee.

## Running locally

```bash
# 1. Start dependencies
pnpm infra:up                      # Postgres + Redis (docker compose)

# 2. Start the API (separate terminal)
cd services/api
uvicorn app.main:app --port 8000

# 3. Run scenarios (repo root)
pnpm load:smoke
pnpm load:api
pnpm load:shipments
pnpm load:optimization
pnpm load:gps
pnpm load:websocket
pnpm load:analytics
pnpm load:all                      # everything, sequentially (~15 min)
```

Without Docker the API falls back to in-memory fixtures after a 2 s connect
timeout — every scenario still passes and nothing is persisted at all. That
fixtures mode is what the CI workflow uses.

## Avoiding demo-database pollution

| Side effect                          | When                             | Mitigation                                             |
| ------------------------------------ | -------------------------------- | ------------------------------------------------------ |
| Customers/shipments rows             | only with `-e PERSIST=true`      | Off by default; use a disposable DB.                   |
| Routes/route_stops rows              | only with `-e SAVE_RESULTS=true` | Off by default.                                        |
| `optimization_jobs` rows             | every optimization run           | Demo-safe noise; truncate or re-seed afterwards.       |
| Redis keys + `driver_locations` rows | every GPS ping                   | Local stack only; `pnpm infra:down` resets the volume. |

## CI

[`.github/workflows/performance-test.yml`](../.github/workflows/performance-test.yml)
is **manual-only** (`workflow_dispatch`). It boots the API in fixtures mode
inside the runner and aims k6 at `http://localhost:8000`; you may pass a
different `base_url` for a staging environment, but never point it at
production — load tests are indistinguishable from an attack to anything
downstream of them.
