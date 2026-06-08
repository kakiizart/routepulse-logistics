# tests/load/k6

[k6](https://k6.io/) performance & capacity tests (production layer **L14**).

## Run

```bash
# Install k6: https://k6.io/docs/get-started/installation/
# Windows: choco install k6   |   macOS: brew install k6

k6 run tests/load/k6/smoke.js
```

Point at a non-local target by overriding `API_BASE_URL`:

```bash
k6 run -e API_BASE_URL=https://staging.routepulse.example tests/load/k6/smoke.js
```

## Scenarios (planned)

| File              | What it exercises                                    | Phase |
| ----------------- | ---------------------------------------------------- | ----- |
| `smoke.js`        | `/health` baseline — sanity that the API is up.      | 0     |
| `read-paths.js`   | Listing drivers, shipments, routes under steady load.| 7     |
| `optimize.js`     | Route-optimization job throughput.                   | 7     |
| `live-tracking.js`| WebSocket fan-out at N concurrent drivers.           | 7     |

Results are written to `tests/load/k6/results/` (gitignored).
