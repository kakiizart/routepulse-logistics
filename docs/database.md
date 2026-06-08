# Database

> Phase 0: empty Postgres 16 container running in Docker. Schema is **planned** for Phase 1.

## Local connection

```
postgres://routepulse:routepulse@localhost:5432/routepulse
```

(See `infra/.env.example`.)

## Planned entities (Phase 1)

| Table          | Purpose                                                       |
| -------------- | ------------------------------------------------------------- |
| `drivers`      | Driver profile + current status (`off_duty`/`available`/…).   |
| `vehicles`     | Fleet vehicle, capacity, fuel-economy assumption.             |
| `shipments`    | A parcel to deliver — address, geocode, time window.          |
| `routes`       | A driver+vehicle's assigned route for a date.                 |
| `route_stops`  | Ordered stops on a route (FK to `shipments`).                 |
| `deliveries`   | POD record per stop (timestamp, signature/photo refs).        |
| `gps_pings`    | Optional rolling GPS log; live state lives in Redis.          |
| `kpi_snapshots`| Pre-aggregated dashboard numbers (refreshed periodically).    |

All tables get `id uuid pk default gen_random_uuid()`, `created_at timestamptz`, `updated_at
timestamptz`. Geocodes stored as `numeric(9,6)` for lat/lng (PostGIS is overkill for the
distances we care about).

## Migration workflow

- SQL files in `supabase/migrations/`, named `NNNN_description.sql`.
- Mounted into the Postgres container at `/docker-entrypoint-initdb.d` → run on first start.
- Once we move to Supabase (Phase 7), we'll use `supabase db push` against the same files.

## RLS (Phase 7)

Drivers may only see their own assigned routes / shipments. Dispatchers see everything in their
org. Policies will live in `supabase/policies/`.
