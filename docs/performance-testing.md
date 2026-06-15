# Performance testing & capacity planning (L14)

Tooling: [k6](https://k6.io/). Scenarios live in [`tests/load/k6/`](../tests/load/k6/)
(see its README for flags and the scenario table). This document covers the
methodology, RoutePulse's performance targets, and what each test proves about
logistics production readiness.

## Test taxonomy

| Type       | Question it answers                                                 | In this repo                                                                                               |
| ---------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Smoke**  | Is the system up and sane under trivial load?                       | `smoke.test.js` — run first, gate for everything else.                                                     |
| **Load**   | Does it meet SLOs at _expected_ traffic?                            | `api-load.test.js`, `analytics-load.test.js`, `gps-ingest` `normal`/`capacity`, import + optimization defaults. |
| **Stress** | Where does it break as traffic exceeds expectations?                | `gps-ingest PROFILE=stress` (→50 GPS req/s ≈ 250 drivers), WS `INCLUDE_PEAK=true` (50 dispatchers); raise rates / `target`s further to find the knee. |
| **Spike**  | Does it survive a sudden burst and recover?                         | Shorten the ramp on `api-load` (e.g. `30s` → `5s`); on `gps-ingest` jump the arrival rate sharply (steepen the `stress` `ramping-arrival-rate` stages). |
| **Soak**   | Does it degrade over hours (leaks, connection pools, Redis growth)? | Stretch a steady stage to 1–2 h, e.g. `api-load` at 10 VUs; watch memory + `driver_locations` growth.      |

## RoutePulse performance targets

Derived from the dispatcher/driver UX budgets and the capacity model below.

| Workload                                | SLO (p95)    | Error budget | Scenario                  |
| --------------------------------------- | ------------ | ------------ | ------------------------- |
| Core reads (health, drivers, routes)    | < 500 ms     | < 1%         | `smoke`, `api-load`       |
| Dispatcher dashboard at 50 concurrent   | < 500 ms     | < 1%         | `api-load`                |
| CSV manifest validation (124 stops)     | < 2 000 ms   | < 1% (valid) | `shipment-import-load`    |
| OR-Tools optimization run (demo fleet)  | < 3 000 ms   | < 1%         | `optimization-load`       |
| GPS ingest — normal (25 drv ≈ 5 req/s)  | < 300 ms     | < 1%         | `gps-ingest` (default)    |
| GPS ingest — capacity (100 drv ≈ 20 req/s) | < 600 ms  | < 1%         | `gps-ingest PROFILE=capacity` |
| GPS ingest — stress (→250 drv ≈ 50 req/s) | observed¹  | < 5% (safety) | `gps-ingest PROFILE=stress`  |
| WS connect + fleet snapshot             | connect >99% | —            | `websocket-live-tracking` |
| Analytics aggregations at 30 concurrent | < 700 ms     | < 1%         | `analytics-load`          |

¹ **stress** is a degradation probe, not an SLO: it ramps the arrival rate past
the 100-driver capacity to find the knee, so latency is recorded as an observed
result and only a 5% error-rate safety rail is asserted. See the capacity model
and the GPS profiles in [`tests/load/k6/README.md`](../tests/load/k6/README.md).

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
  keeps up with the fleet pinging at its real 5 s cadence. The `capacity`
  profile holds the planned 100-driver operating point (~20 req/s) under its
  p95 < 600 ms budget; `normal` (~5 req/s) is the everyday gate; `stress`
  (→~50 req/s ≈ 250 drivers) probes for the knee. Rate is fixed by an
  arrival-rate executor, so it reflects fleet cadence rather than how fast a VU
  can loop.
- **WebSocket live tracking** — every dispatcher who opens the map gets a fleet
  snapshot immediately and the server holds N concurrent sockets (heartbeats,
  ping/pong) without dropping them.
- **Analytics** — the heaviest aggregation queries don't starve the rest of the
  API when leadership dashboards are open all day.

## Capacity assumptions

- ~50 drivers per dispatcher; ~150 shipments per driver per day.
- GPS ping every **5 s** while on route → 12 pings/min/driver → fleet GPS load
  scales linearly at `drivers ÷ 5` req/s. So a 100-driver fleet ≈ **20 req/s**
  sustained — the `gps-ingest` `capacity` profile, the planned operating point.
- Peak fan-out: 50 dispatchers × full-fleet event stream (the
  `INCLUDE_PEAK` WS stage).
- One optimization run per dispatcher per planning session; bursts of ~3
  concurrent solves (the `optimization-load` default).

### GPS capacity model

The `gps-ingest` profiles drive a fixed **arrival rate** (`drivers ÷ 5 s`) with
a constant/ramping-arrival-rate executor, so each profile reproduces a fleet
size directly rather than depending on how fast a VU loops:

| Profile    | Fleet (drivers @ 5 s) | Arrival rate | Latency target          | Error budget       | Role                          |
| ---------- | --------------------- | ------------ | ----------------------- | ------------------ | ----------------------------- |
| `normal`   | 25                    | ~5 req/s     | p95 < 300 ms            | < 1%               | everyday SLO gate             |
| `capacity` | 100                   | ~20 req/s    | p95 < 600 ms            | < 1%               | **planned operating capacity** |
| `stress`   | →250 (ramped)         | →~50 req/s   | observed (not asserted) | < 5% (safety rail) | find the degradation knee     |

**Prior 45 req/s benchmark (context, not a fleet simulation).** An earlier
looping-VU run (each VU pinging as fast as latency allowed) peaked near
**45 req/s** — 9,469 requests, 0.07% HTTP failures, 99.92% checks passing, avg
197 ms, p95 560 ms. It tripped the old global `p95 < 300 ms` threshold not
because the fleet was overloaded but because the model generated **~2.25× the
real cadence**: 100 drivers at a 5 s cadence is 20 req/s, not 45. That run is
retained as a **high-pressure local benchmark** (headroom evidence — the box
absorbed 45 req/s with a sub-1% error rate), **not** a normal fleet simulation.
The arrival-rate profiles above replace it for capacity sign-off; its p95 of
560 ms is consistent with the `capacity` profile's < 600 ms budget at the more
realistic 20 req/s.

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
pnpm load:gps                           # GPS normal profile (~5 req/s, p95 < 300 ms)
pnpm load:gps -- -e PROFILE=capacity    # 100-driver capacity (~20 req/s, p95 < 600 ms)
pnpm load:gps -- -e PROFILE=stress      # ramp to ~50 req/s, observe the knee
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
