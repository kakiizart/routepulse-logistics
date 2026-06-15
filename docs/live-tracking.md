# Live tracking

> Implemented. Drivers post GPS pings, the backend caches the latest position
> in Redis and persists to Postgres, and dispatcher dashboards receive
> `driver_location_updated` events over WebSockets in real time.

## Architecture

```
driver device / simulator
        │  POST /api/v1/drivers/{id}/location
        ▼
   FastAPI ingest ──► Redis SET   routepulse:drivers:{id}:latest_location  (6 h TTL)
        │        ──► Postgres INSERT driver_locations                      (cold store)
        │        ──► Redis PUBLISH routepulse:tracking:events              (fanout)
        ▼                              │
  per-process pub/sub listener ◄───────┘
        │  broadcast
        ▼
  WS /api/v1/ws/dispatch/live-tracking ──► dispatcher web app
```

## GPS ingest — `POST /api/v1/drivers/{id}/location`

```json
{
  "routeId": "60000000-0000-4000-a000-000000000104",
  "lat": 42.1258,
  "lng": -80.0831,
  "speed": 28,
  "heading": 94,
  "recordedAt": "2026-06-08T11:22:10-04:00"
}
```

- The driver must exist (404 otherwise); `routeId`, if provided, must exist
  (400 otherwise). `speed` (mph), `heading` (0–359°), and `recordedAt`
  (defaults to the server clock, Eastern) are optional.
- The ping is written to the **Redis latest-location cache**
  (`routepulse:drivers:{driver_id}:latest_location`, JSON, 6-hour TTL so
  offline drivers age off the live map), appended to the **`driver_locations`
  table** when Postgres is up, and **published** to the
  `routepulse:tracking:events` pub/sub channel.
- The response echoes the saved `DriverLocation` payload.

## Redis cache + pub/sub

- **Latest-location cache**: one key per driver, overwritten on every ping.
  Reads check Redis first, then the in-process store, then the newest
  `driver_locations` row, then the bundled fixtures — so
  `GET /tracking/drivers/{id}` always answers with the freshest source available.
  The mobile **Route Map** (`react-native-maps`) polls this endpoint (~7 s while
  the screen is open) for its live driver marker — see [`docs/maps.md`](maps.md).
- **Pub/sub fanout**: each API process runs one listener task (started in the
  app lifespan when Redis connects) that subscribes to
  `routepulse:tracking:events` and forwards messages to its local WebSocket
  connections. This makes fanout correct across multiple API workers.
- **Degradation**: with Redis down, pings still land in the in-process store
  (and Postgres when available) and events broadcast directly to this
  process's sockets — single-process but fully live. With neither Redis nor
  Postgres, the API serves the bundled Erie fixtures. `/health` reports
  `database` and `redis` connectivity truthfully throughout.

## Fleet status — `GET /api/v1/tracking/fleet`

One row per driver with a known location: `driverId`, `driverName`,
`truckNumber`, `routeId`, `routeCode`, `lat`, `lng`, `speed`, `heading`,
`status` (driver duty status), `lastUpdated`, `completedStops`, `totalStops`,
and `riskLevel` (`on_time | at_risk | delayed`). Route progress comes from
today's route per driver; risk is currently the locked demo presentation by
route code (a projection-based risk engine is a later phase).

## WebSocket — `WS /api/v1/ws/dispatch/live-tracking`

1. Dispatcher connects; the server immediately sends a snapshot:
   `{"event": "fleet_snapshot", "fleet": [ ...fleet rows... ]}`.
2. Every ingested ping arrives as:

   ```json
   {
     "event": "driver_location_updated",
     "driverId": "20000000-0000-4000-a000-000000000001",
     "driverName": "Marcus Johnson",
     "routeId": "60000000-0000-4000-a000-000000000104",
     "routeCode": "ERP-104",
     "truckNumber": "Truck 04",
     "lat": 42.1258, "lng": -80.0831,
     "speed": 28, "heading": 94,
     "riskLevel": "on_time",
     "recordedAt": "2026-06-08T11:22:10-04:00"
   }
   ```

3. Keep-alive: the server sends `{"event": "heartbeat"}` after 30 s of
   silence and answers a literal `ping` text frame with `{"event": "pong"}`.
4. Disconnects are handled safely — dead sockets are dropped from the fanout
   set without affecting other connections.

## Dispatcher dashboard flow

The Live Fleet Tracking page (`apps/web/components/LiveTrackingBoard.tsx`):

1. Server-renders with bundled demo cards (instant paint, works offline).
2. On mount, fetches `GET /tracking/fleet` to seed real positions.
3. Opens the WebSocket; the `fleet_snapshot` replaces the board and each
   `driver_location_updated` event updates the matching route card, moves the
   truck's marker on the live Mapbox map, and prepends a line to the Live
   Event Stream.
4. Connection chip states: **Live** (socket open) → **Reconnecting…**
   (retrying every 3 s) → **Offline — demo data** (after 4 failed attempts,
   retrying every 10 s).
5. The map area renders Mapbox GL when `NEXT_PUBLIC_MAPBOX_TOKEN` is set and
   the static RoutePulse demo map otherwise — see `docs/maps.md`.

## Running the GPS simulator locally

```bash
# 1. start the API (Docker optional — fixture mode works too)
cd services/api
.venv/Scripts/python -m uvicorn app.main:app --reload --port 8000

# 2. in another terminal, stream pings
.venv/Scripts/python scripts/simulate_gps.py                # Marcus Johnson / Truck 04
.venv/Scripts/python scripts/simulate_gps.py --all          # all five seeded drivers
.venv/Scripts/python scripts/simulate_gps.py --interval 1.5 --rounds 20
```

The simulator discovers driver/route ids from the running API (so it works
against fixtures or a seeded database), starts each driver near their seeded
Erie zone, and random-walks them inside the Erie service area at 8–38 mph.
Open http://localhost:3000/tracking/live to watch the cards and event stream
move.

## Tests

`services/api/tests/test_tracking.py` covers the fleet endpoint shape, the
latest-location read, the ingest round-trip (POST → GET → fleet), validation
failures (unknown driver 404, unknown route 400, out-of-range coordinates
422), and the WebSocket flow (snapshot on connect, ping/pong, and the
`driver_location_updated` payload after a POST). The suite runs with Redis and
Postgres disabled, which doubles as the graceful-degradation test.
