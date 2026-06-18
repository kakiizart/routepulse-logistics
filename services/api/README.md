# services/api — FastAPI backend

## Local database (Postgres + Redis)

```powershell
# From the repo root — first start auto-applies supabase/migrations/ in order
# (0001 schema → 0002 → 0003 auth shim → 0004 tenancy → 0005 RLS).
docker compose -f infra/docker-compose.yml up -d

# Load the Erie demo seed (fresh volume only). Copy-then-run keeps UTF-8 intact —
# on Windows PowerShell, piping the file can mangle non-ASCII (e.g. "91–94%").
docker cp supabase/seed.sql routepulse-postgres:/tmp/seed.sql
docker exec routepulse-postgres psql -U routepulse -d routepulse -v ON_ERROR_STOP=1 -f /tmp/seed.sql

# Sanity check
docker exec routepulse-postgres psql -U routepulse -d routepulse -c "select code, status from routes order by code;"
```

With the containers up, the API serves reads from Postgres (`/health` shows
`"database": "connected"`). Without them it falls back to bundled fixtures —
same response shapes, fixture slugs instead of seed UUIDs. To force fixture
mode explicitly, set `DATABASE_ENABLED=false` / `REDIS_ENABLED=false`.

`pnpm infra:up` now also starts the `api` container (`routepulse-api`, port 8000) in
addition to postgres and redis — the full stack is one command.

## Run locally (without Docker)

```bash
cd services/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # PowerShell on Windows
# source .venv/bin/activate           # macOS / Linux
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Then:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"routepulse-api","version":"0.0.0","environment":"local","database":"unavailable (fixtures)","redis":"unavailable"}
curl http://localhost:8000/api/v1/drivers
curl http://localhost:8000/api/v1/analytics/kpis
```

Postgres/Redis are optional in development: the API tries to connect at startup and
falls back to bundled Erie fixture data (mirroring `supabase/seed.sql`) when they are
not running. See `docs/api.md` for the full endpoint list.

Interactive docs: <http://localhost:8000/docs>.

## Health endpoints

| Endpoint | Purpose | Notes |
|---|---|---|
| `GET /health/live` | Liveness probe | Always 200 while the process is running |
| `GET /health` | Readiness probe | 200 when ready, **503** when Postgres is required but unreachable |

```bash
curl http://localhost:8000/health/live
# {"status":"ok"}

curl http://localhost:8000/health
# {"status":"ok","service":"routepulse-api","version":"0.0.0",
#  "environment":"local","database":"connected","redis":"connected"}
```

Wire the liveness probe to `/health/live` and the readiness probe to `/health` in
your container orchestrator or load-balancer health-check config.

## Logging

The API logs to stdout. Two formats are available:

| `LOG_JSON` | Format | Use for |
|---|---|---|
| `false` (default) | Human-readable `%(asctime)s %(levelname)s …` | Local dev |
| `true` | Newline-delimited JSON `{"ts":…,"level":…,"logger":…,"msg":…}` | Staging / prod aggregators |

Set `LOG_JSON=true` (and `LOG_LEVEL=INFO` or `WARNING`) in the container environment
for structured log shipping.

## Auth

The API uses Supabase JWT auth (HS256). Set these in `.env`:

| Variable | Default | Description |
|---|---|---|
| `AUTH_ENABLED` | `true` | `false` → skip JWT; every request runs as the dev principal |
| `JWT_SECRET` | _(empty)_ | Supabase project → Settings → API → JWT Secret |
| `DEV_AUTH_ROLE` | `dispatcher` | Role for the dev principal when `AUTH_ENABLED=false` |
| `SERVICE_ACCOUNT_KEY` | _(empty)_ | M2M secret; a bearer token equal to this bypasses JWT |

For local dev **without** a real Supabase project set `AUTH_ENABLED=false` in `.env`
(the `.env.example` already has this). The app then uses a hardcoded dev principal
(Erie Demo org, dispatcher role) for every request.

In `staging` and `production` the startup guard rejects the process if `AUTH_ENABLED`
is `false` or `JWT_SECRET` is empty, so misconfigured deployments fail before they
accept traffic.

`GET /api/v1/auth/me` returns the resolved `Principal` for the current bearer token:

```bash
curl -H "Authorization: Bearer <supabase-access-token>" http://localhost:8000/api/v1/auth/me
# {"userId":"…","orgId":"…","role":"dispatcher","isServiceAccount":false,"driverId":null}
```

## Test

```bash
pytest
```

Endpoint tests always run against fixtures (conftest pins `DATABASE_ENABLED=false`
and `AUTH_ENABLED=false` so assertions are deterministic). `tests/test_db_integration.py`
runs the repository layer against the real seeded Postgres and is skipped automatically
when the database is not running. `tests/test_rls.py` validates the RLS policies and
requires a live Postgres with the full migration stack applied.

## Lint / typecheck

```bash
ruff check .
mypy app
```

## Build container image

```bash
# Build standalone (useful for CI image push):
docker build -t routepulse-api .
docker run --rm -p 8000:8000 --env-file .env routepulse-api

# Or use docker compose (builds + starts the full stack):
docker compose -f infra/docker-compose.yml up --build
```

## Database backup

While the Docker stack is running:

```bash
./services/api/scripts/backup.sh ./backups
# → ./backups/routepulse-20260617T120000.sql.gz
```

See `docs/deployment.md` for restore instructions and the production backup strategy.

## Structure

```
services/api/
├── app/
│   ├── main.py            # FastAPI app factory, lifespan, middleware
│   ├── core/              # settings (env-driven), logging (JSON + human-readable)
│   ├── db/                # Postgres pool, Redis client, fixtures/ (Erie seed data)
│   ├── models/            # DB table mappings (filled in when live reads land)
│   ├── schemas/           # Pydantic wire format — camelCase, mirrors packages/shared
│   ├── routers/           # health (/health, /health/live) + /api/v1: auth, drivers,
│   │                      #   vehicles, shipments, routes, optimization, analytics, tracking
│   ├── services/          # business reads behind the routers (fixtures today, SQL later)
│   ├── optimization/      # OR-Tools VRP solver
│   ├── websocket/         # live fleet/driver streams
│   └── workers/           # background jobs
├── scripts/
│   └── backup.sh          # pg_dump via docker compose exec → gzipped timestamped file
├── tests/                 # pytest suite, one file per router
├── requirements.txt       # runtime deps
├── requirements-dev.txt   # + test/lint deps
├── pyproject.toml         # ruff / mypy / pytest config
├── Dockerfile
└── .env.example
```
