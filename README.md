# RoutePulse Logistics

A production-structured last-mile logistics platform built as a portfolio project — three surfaces, one FastAPI backend, full multi-tenant auth and RLS, real-world Erie PA demo data.

```
Dispatcher Web (Next.js 15)   Customer/Driver Mobile (Expo RN)
         │                               │
         └──────────────┬────────────────┘
                        │ HTTPS / WSS
                 ┌──────▼───────┐
                 │  FastAPI API  │  JWT auth · RBAC · org isolation
                 └──────┬───────┘
              ┌─────────┴──────────┐
       ┌──────▼──────┐      ┌──────▼──────┐
       │  PostgreSQL  │      │    Redis    │
       │  + RLS (5    │      │  pub/sub ·  │
       │  migrations) │      │  job queue  │
       └─────────────┘      └─────────────┘
```

## What's built

| Surface | Stack | Key features |
|---|---|---|
| **Dispatcher web** | Next.js 15 App Router · TypeScript · Tailwind v4 | Dashboard KPIs, live fleet tracking (WebSocket + Mapbox), route optimization trigger, shipment import, analytics |
| **Driver/customer mobile** | Expo SDK 54 · React Native 0.81 · TypeScript | Today's route, stop actions, proof of delivery, native maps (Apple Maps / Google Maps), GPS ping |
| **Backend API** | FastAPI · Python 3.11 · asyncpg · SQLAlchemy | REST + WebSocket, JWT/RBAC auth, OR-Tools VRP optimizer, structured logging, health probes |
| **Database** | PostgreSQL 16 via Supabase | 5 migrations, RLS on every tenant table, pg_dump backup script |
| **Infra** | Docker Compose · Redis 7 | Local dev parity — one `docker compose up` starts the full stack |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend (web) | Next.js 15, TypeScript, Tailwind CSS v4, Supabase SSR |
| Frontend (mobile) | Expo SDK 54, React Native 0.81, expo-secure-store, react-native-maps |
| Backend | FastAPI, Python 3.11, Pydantic v2, SQLAlchemy 2.x, asyncpg |
| Auth | Supabase Auth (HS256 JWTs), FastAPI `Principal` dependency, RBAC |
| Database | PostgreSQL 16, Row-Level Security, Redis 7 |
| Optimization | Google OR-Tools CVRPTW solver |
| Maps | Mapbox GL JS (web), react-native-maps / Apple Maps (mobile) |
| Dev tooling | pnpm workspaces, Turborepo, Docker Compose, ruff, mypy, pytest, k6 |

## Repository layout

```
routepulse-logistics/
├── apps/
│   ├── web/              # Next.js dispatcher dashboard  →  apps/web/README.md
│   └── mobile/           # Expo driver/customer app     →  apps/mobile/README.md
├── services/
│   └── api/              # FastAPI backend               →  services/api/README.md
├── packages/
│   └── shared/           # Shared TS types + constants
├── supabase/
│   ├── migrations/       # 0001 schema → 0005 RLS
│   └── seed.sql          # Erie PA demo data (~50 drivers, ~7 500 shipments)
├── infra/
│   └── docker-compose.yml  # postgres + redis + api
├── tests/
│   └── load/k6/          # k6 smoke / capacity / WebSocket scenarios
├── docs/                 # Architecture, API, DB, case study, deployment
├── pnpm-workspace.yaml
└── turbo.json
```

## Quickstart

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 22 |
| pnpm | ≥ 9 (`npm i -g pnpm`) |
| Python | ≥ 3.11 |
| Docker | ≥ 24 |

### 1 — Environment files

```bash
cp infra/.env.example         infra/.env
cp services/api/.env.example  services/api/.env
cp apps/web/.env.example      apps/web/.env.local
cp apps/mobile/.env.example   apps/mobile/.env.local
```

Key variables:

| File | Variable | Default | Notes |
|---|---|---|---|
| `services/api/.env` | `AUTH_ENABLED` | `false` | Skip JWT in local dev |
| `services/api/.env` | `JWT_SECRET` | _(empty)_ | Required in production |
| `apps/web/.env.local` | `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Points web at the API |
| `apps/web/.env.local` | `NEXT_PUBLIC_MAPBOX_TOKEN` | _(empty)_ | `pk.…` token from mapbox.com — leave empty for demo map |
| `apps/mobile/.env.local` | `EXPO_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Use LAN IP for physical device |

### 2 — Start the full stack

```bash
pnpm install                                          # install JS deps
docker compose -f infra/docker-compose.yml up -d     # postgres + redis + api
```

That's it — `pnpm infra:up` is a shorthand alias. The API starts on port 8000.

Verify:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"routepulse-api","database":"connected","redis":"connected"}
```

### 3 — Load the demo seed

```bash
docker cp supabase/seed.sql routepulse-postgres:/tmp/seed.sql
docker exec routepulse-postgres psql -U routepulse -d routepulse -v ON_ERROR_STOP=1 -f /tmp/seed.sql
```

### 4 — Start the web and mobile apps

```bash
# Dispatcher web app (separate terminal)
pnpm --filter @routepulse/web dev
# → http://localhost:3000

# Driver/customer mobile app (separate terminal)
pnpm --filter @routepulse/mobile start
# → scan QR with Expo Go, or press w for web preview
```

## Development workflow

```bash
pnpm build          # build all JS workspaces (Turborepo cached)
pnpm lint           # ESLint + Next lint across workspaces
pnpm typecheck      # tsc --noEmit across all TS packages
pnpm test           # pytest (backend) + any JS tests
pnpm format         # Prettier write
pnpm infra:up       # docker compose up (postgres + redis + api)
pnpm infra:down     # docker compose down
pnpm load:smoke     # k6 smoke test against http://localhost:8000
```

Backend only:

```bash
cd services/api
pytest                      # 122 tests (unit + integration, fixtures mode)
ruff check .                # linter
mypy app                    # type checker
```

## Service READMEs

- [services/api/README.md](services/api/README.md) — auth config, health probes, logging, backup, Docker image
- [apps/web/README.md](apps/web/README.md) — Next.js dev setup, Mapbox live map, env vars
- [apps/mobile/README.md](apps/mobile/README.md) — Expo dev, physical device setup, native maps, API integration
- [supabase/README.md](supabase/README.md) — migration order, RLS design, seed data
- [infra/README.md](infra/README.md) — Docker Compose services, volumes, env overrides

## Docs

- [docs/architecture.md](docs/architecture.md) — system diagram, auth flow, multi-tenant design
- [docs/api.md](docs/api.md) — full endpoint reference
- [docs/database.md](docs/database.md) — schema, migrations, RLS policies
- [docs/case-study.md](docs/case-study.md) — portfolio case study
- [docs/deployment.md](docs/deployment.md) — production deploy (Fly.io / Vercel / EAS), backup/restore
- [docs/live-tracking.md](docs/live-tracking.md) — WebSocket architecture, GPS simulation
- [docs/optimization.md](docs/optimization.md) — OR-Tools CVRPTW solver design

## Auth model

The API uses three-layer authorization:

1. **Database** — PostgreSQL RLS policies on every tenant table (5 migrations, `0005_rls.sql`)
2. **Application** — `org_id` threaded through every query via a frozen `Principal` dataclass
3. **API** — `get_principal` FastAPI dependency resolves the caller's identity from the Supabase JWT (HS256) before any handler runs

Roles: `admin`, `dispatcher`, `driver`. Drivers can only see their own routes and stops.

Local dev uses `AUTH_ENABLED=false` (hardcoded Erie Demo principal). Production startup
fails fast if `AUTH_ENABLED=false` or `JWT_SECRET` is unset.

---

Portfolio project — all rights reserved.
