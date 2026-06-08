# Performance testing & capacity planning (L14)

Tooling: [k6](https://k6.io/). Scenarios live in `tests/load/k6/`.

## Phase 0 — Smoke

`smoke.js`: 5 VUs × 15s against `/health`. Threshold: error rate <1%, p95 <200ms. Purpose is
to prove the load harness works, not to characterize the API.

## Phase 7 — Real scenarios

| Scenario          | What it answers                                       |
| ----------------- | ----------------------------------------------------- |
| `read-paths.js`   | Steady RPS we can sustain for list endpoints.         |
| `optimize.js`     | Concurrent optimization jobs before SLA breaks.       |
| `live-tracking.js`| WebSocket fan-out ceiling: N drivers × M dispatchers. |

For each scenario we'll document: target SLOs, threshold values, headroom factor, capacity
assumptions per env (local / staging / prod), and the resulting infra sizing.

## Capacity assumptions (placeholder)

- ~50 drivers per dispatcher.
- ~150 shipments per driver per day.
- GPS ping every 10s while on route → ~6 pings/min/driver.
- Peak fan-out: 1 dispatcher watching 50 drivers' live positions.

These will be refined once real numbers come in.
