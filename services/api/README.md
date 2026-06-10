# services/api — FastAPI backend

## Local database (Postgres + Redis)

```powershell
# From the repo root — first start auto-applies supabase/migrations/
docker compose -f infra/docker-compose.yml up -d

# Load the Erie demo seed (idempotent only on a fresh volume)
Get-Content supabase/seed.sql | docker exec -i routepulse-postgres psql -U routepulse -d routepulse -v ON_ERROR_STOP=1

# Sanity check
docker exec routepulse-postgres psql -U routepulse -d routepulse -c "select code, status from routes order by code;"
```

With the containers up, the API serves reads from Postgres (`/health` shows
`"database": "connected"`). Without them it falls back to bundled fixtures —
same response shapes, fixture slugs instead of seed UUIDs. To force fixture
mode explicitly, set `DATABASE_ENABLED=false` / `REDIS_ENABLED=false`.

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

## Test

```bash
pytest
```

Endpoint tests always run against fixtures (conftest pins `DATABASE_ENABLED=false`
so assertions are deterministic). `tests/test_db_integration.py` runs the
repository layer against the real seeded Postgres and is skipped automatically
when the database is not running.

## Lint / typecheck

```bash
ruff check .
mypy app
```

## Build container image

```bash
docker build -t routepulse-api .
docker run --rm -p 8000:8000 --env-file .env routepulse-api
```

## Structure

```
services/api/
├── app/
│   ├── main.py            # FastAPI app factory, lifespan, middleware
│   ├── core/              # settings (env-driven), logging
│   ├── db/                # Postgres pool, Redis client, fixtures/ (Erie seed data)
│   ├── models/            # DB table mappings (filled in when live reads land)
│   ├── schemas/           # Pydantic wire format — camelCase, mirrors packages/shared
│   ├── routers/           # health + /api/v1: auth, drivers, vehicles, shipments,
│   │                      #   routes, optimization, analytics, tracking
│   ├── services/          # business reads behind the routers (fixtures today, SQL later)
│   ├── optimization/      # OR-Tools VRP solver (later task)
│   ├── websocket/         # live fleet/driver streams (later task)
│   └── workers/           # background jobs (later task)
├── tests/                 # pytest suite, one file per router
├── requirements.txt       # runtime deps
├── requirements-dev.txt   # + test/lint deps
├── pyproject.toml         # ruff / mypy / pytest config
├── Dockerfile
└── .env.example
```
