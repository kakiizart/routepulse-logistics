# API

> Phase 0 only has `GET /health`. This document grows as endpoints land.

## Conventions

- JSON in/out. UTF-8.
- Timestamps are ISO-8601 with timezone (`2026-06-08T13:45:00-04:00`).
- IDs are UUID v4.
- Errors follow RFC 7807 problem details (planned, Phase 2).
- Pagination uses `?limit=` + `?cursor=` (planned, Phase 2).

## Live endpoints

### `GET /health` — liveness

```json
{
  "status": "ok",
  "service": "routepulse-api",
  "version": "0.0.0",
  "environment": "local"
}
```

200 = up. Used by Docker healthcheck, k6 smoke test, and uptime monitors later.

## Planned endpoints (Phase 2+)

| Method | Path                                | Phase | Purpose                              |
| ------ | ----------------------------------- | ----- | ------------------------------------ |
| GET    | `/drivers`                          | 2     | List drivers + current status        |
| GET    | `/drivers/{id}`                     | 2     | Driver detail                        |
| GET    | `/vehicles`                         | 2     | List vehicles                        |
| POST   | `/shipments/import`                 | 3     | CSV ingestion                        |
| GET    | `/shipments`                        | 2     | List shipments                       |
| POST   | `/routes/optimize`                  | 5     | Kick off optimization job (returns job id) |
| GET    | `/routes/jobs/{id}`                 | 5     | Optimization job status              |
| GET    | `/routes/today`                     | 3     | Today's assigned routes              |
| GET    | `/routes/{id}/stops`                | 3     | Stops for a route                    |
| POST   | `/routes/{id}/stops/{stopId}/pod`   | 4     | Proof of delivery upload             |
| WS     | `/ws/fleet`                         | 6     | Dispatcher live fleet stream         |
| WS     | `/ws/driver/{id}/location`          | 6     | Driver location upstream             |
| GET    | `/kpis/today`                       | 3     | KPI snapshot                         |

OpenAPI is served at `/docs` (Swagger) and `/redoc` once endpoints exist.
