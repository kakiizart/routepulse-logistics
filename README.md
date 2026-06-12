# RoutePulse Logistics

> Portfolio-grade last-mile logistics intelligence suite — dispatcher web app, driver mobile app,
> FastAPI backend, Google OR-Tools optimization, live tracking. Built around realistic
> Erie, Pennsylvania sample data.

This is **not** a toy CRUD app. The codebase is structured around the 14 production layers
(frontend, backend, database, auth, hosting, cloud, CI/CD, security, rate limiting, caching,
load balancing, observability, availability, performance) so every architectural decision can
be narrated in a portfolio case study. See [`docs/case-study.md`](docs/case-study.md).

## Status

**Phase 0 — Foundation only.** The monorepo, infrastructure, and placeholder apps boot. No
business logic, no real database schema, no optimization yet. See the phase plan in
[`docs/architecture.md`](docs/architecture.md).

## Repository layout

```
routepulse-logistics/
├── apps/
│   ├── web/             # Next.js + TypeScript + Tailwind — dispatcher dashboard
│   └── mobile/          # Expo + React Native + TypeScript — driver app
├── services/
│   └── api/             # FastAPI + Python — backend API
├── packages/
│   └── shared/          # Shared TypeScript types & constants (web + mobile)
├── infra/               # Docker Compose for Postgres + Redis (local dev)
├── supabase/            # Migrations, seed data, RLS policies (used later)
├── tests/
│   └── load/k6/         # k6 performance & capacity tests
├── docs/                # Architecture, API, DB, optimization, perf, deploy, case-study
├── .github/workflows/   # CI placeholders
├── package.json         # Root scripts (turbo)
├── pnpm-workspace.yaml  # JS workspaces (apps/* and packages/*)
└── turbo.json           # Turborepo task pipeline
```

## Prerequisites

| Tool            | Version   | Notes                                 |
| --------------- | --------- | ------------------------------------- |
| Node.js         | `>= 22`   | Use `nvm use` (see `.nvmrc`).         |
| pnpm            | `>= 9`    | `npm i -g pnpm` or `corepack enable`. |
| Python          | `>= 3.11` | For `services/api`.                   |
| Docker          | `>= 24`   | For Postgres + Redis via Compose.     |
| (later) Expo Go | latest    | To run the mobile app on a device.    |

## Local dev — quickstart

```bash
# 1. Install JS workspace deps
pnpm install

# 2. Start Postgres + Redis
pnpm infra:up

# 3. Start the FastAPI backend (in a separate terminal)
cd services/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1     # PowerShell on Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 4. Start the Next.js dispatcher web app (separate terminal)
pnpm --filter @routepulse/web dev

# 5. Start the Expo driver app (separate terminal)
pnpm --filter @routepulse/mobile start
```

Verify the backend is up:

```bash
curl http://localhost:8000/health
# -> {"status":"ok","service":"routepulse-api","version":"0.0.0"}
```

## Workspace scripts

Run from the repo root — Turborepo will fan out across all workspaces that implement the task.

```bash
pnpm build         # build all JS workspaces
pnpm lint          # lint all JS workspaces
pnpm typecheck     # tsc --noEmit across workspaces
pnpm test          # run tests where defined
pnpm format        # prettier write
pnpm format:check  # prettier check (used by CI)
pnpm infra:up      # docker compose up Postgres + Redis
pnpm infra:down    # docker compose down
pnpm infra:logs    # tail compose logs
pnpm load:smoke    # k6 smoke test (requires k6 + the API running on :8000)
pnpm load:all      # full k6 performance suite — see docs/performance-testing.md
```

Other `load:*` scenarios: `load:api`, `load:shipments`, `load:optimization`, `load:gps`,
`load:websocket`, `load:analytics`. All target `BASE_URL` (default `http://localhost:8000`).

## Env files

Each app has a committed `.env.example`. Copy it to `.env` (or `.env.local` for Next.js) and fill
in any local-only values:

- `infra/.env.example`
- `services/api/.env.example`
- `apps/web/.env.example`
- `apps/mobile/.env.example`

Real `.env` files are gitignored.

## Roadmap (high level)

| Phase | Scope                                                            | Layers     |
| ----- | ---------------------------------------------------------------- | ---------- |
| 0     | Monorepo + infra + placeholder apps (this commit)                | L1, L2, L3 |
| 1     | DB schema + Erie PA seed                                         | L3         |
| 2     | Read APIs (drivers, shipments, routes)                           | L2         |
| 3     | Dispatcher dashboard (real data)                                 | L1         |
| 4     | Driver mobile app (real data)                                    | L1         |
| 5     | Route optimization (OR-Tools)                                    | L2, L6     |
| 6     | Live tracking (WebSockets + Redis pub/sub)                       | L2, L11    |
| 7+    | Auth/RLS, rate limiting, caching, observability, k6 perf, deploy | L4, L8–L14 |

See [`docs/architecture.md`](docs/architecture.md) for the full plan.

## License

Portfolio project — no license granted. All rights reserved.
