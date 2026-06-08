# infra/

Local development infrastructure for RoutePulse. Currently: Postgres 16 + Redis 7 via Docker
Compose.

## Quickstart

```bash
cp infra/.env.example infra/.env       # one-time
pnpm infra:up                          # docker compose up -d
pnpm infra:logs                        # tail logs
pnpm infra:down                        # stop
```

## Services

| Service  | Host port | Container          | Purpose                                |
| -------- | --------- | ------------------ | -------------------------------------- |
| Postgres | 5432      | `routepulse-postgres` | Application database (will hold drivers, vehicles, shipments, routes, stops). |
| Redis    | 6379      | `routepulse-redis`    | Optimization job queue, GPS cache, pub/sub for live tracking. |

## Connection strings

```
postgres://routepulse:routepulse@localhost:5432/routepulse
redis://localhost:6379/0
```

(Defaults; override via `infra/.env`.)

## Volumes

- `routepulse_postgres_data` — Postgres data dir.
- `routepulse_redis_data`    — Redis AOF.

Wipe with `docker volume rm routepulse_postgres_data routepulse_redis_data` (destructive).

## Migrations

`supabase/migrations/` is mounted into Postgres at `/docker-entrypoint-initdb.d` so SQL files
named `*.sql` run on **first** container start. Once we have schema, that's where it lives.
