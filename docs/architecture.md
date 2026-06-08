# Architecture

> **Phase 0 — Foundation.** This document tracks the *intended* architecture. Sections marked
> _(planned)_ are not implemented yet.

## High-level diagram

```
┌─────────────────────┐   ┌─────────────────────┐
│  Dispatcher Web     │   │  Driver Mobile      │
│  Next.js 15 (TS)    │   │  Expo / RN (TS)     │
│  apps/web           │   │  apps/mobile        │
└──────────┬──────────┘   └──────────┬──────────┘
           │ HTTPS / WSS              │ HTTPS / WSS
           ▼                          ▼
        ┌───────────────────────────────────┐
        │           FastAPI API             │
        │       services/api (Python)       │
        └───────┬───────────────────┬───────┘
                │                   │
        ┌───────▼──────┐    ┌───────▼──────┐
        │  PostgreSQL  │    │    Redis     │
        │   (data)     │    │ cache / jobs │
        └──────────────┘    │  pub/sub     │
                            └──────────────┘
```

## Phase plan

| Phase | Scope                                                                                | Layers       | Status   |
| ----- | ------------------------------------------------------------------------------------ | ------------ | -------- |
| 0     | Monorepo + Docker Compose (Postgres + Redis) + FastAPI `/health` + placeholder apps. | L1, L2, L3   | **done** |
| 1     | Postgres schema + Erie PA seed (drivers, vehicles, shipments, stops, routes).        | L3           | planned  |
| 2     | Read APIs (drivers/shipments/routes) with SQLAlchemy + asyncpg.                      | L2           | planned  |
| 3     | Dispatcher dashboard wired to real data, shipment CSV import.                        | L1           | planned  |
| 4     | Driver mobile: today's route, stop details, proof of delivery.                       | L1           | planned  |
| 5     | Route optimization service (OR-Tools) + jobs queue (Redis).                          | L2, L6       | planned  |
| 6     | Live tracking — driver app → API → Redis pub/sub → dispatcher WebSocket.             | L2, L11      | planned  |
| 7     | Supabase auth + RLS, rate limiting, caching/CDN, observability, k6 perf, deploy.     | L4, L8–L14   | planned  |

## Component responsibilities

### apps/web — dispatcher dashboard
- Login + role selection
- Operations dashboard (KPIs, fleet status)
- Shipment import (CSV)
- Route optimization trigger + result view
- Live fleet tracking map (Mapbox GL JS)
- Fleet performance analytics

### apps/mobile — driver app
- Today's route list
- Stop detail + navigation handoff
- Proof of delivery (photo + signature)
- Route map (Mapbox `@rnmapbox/maps`)

### services/api — FastAPI backend
- Auth & permissions (Phase 7)
- CRUD endpoints (drivers, vehicles, shipments, routes)
- CSV ingestion
- Optimization job orchestration (OR-Tools worker; Redis queue)
- Live-tracking ingestion + WebSocket fan-out
- KPI rollup queries

### Postgres
- Source of truth for drivers, vehicles, shipments, stops, routes, deliveries.
- Migrations in `supabase/migrations/`. RLS policies in `supabase/policies/` (Phase 7).

### Redis
- Optimization job queue (Phase 5)
- GPS location cache for live tracking (Phase 6)
- Pub/sub channel for dispatcher WebSocket fan-out (Phase 6)
- Rate-limit counters (Phase 7)

## Production-layer mapping

| Layer                                  | Where it lives                                                  |
| -------------------------------------- | --------------------------------------------------------------- |
| L1 Frontend Foundation                 | `apps/web`, `apps/mobile`                                       |
| L2 APIs & Backend Logic                | `services/api`                                                  |
| L3 Database & Storage                  | `supabase/migrations`, Postgres via `infra/docker-compose.yml`  |
| L4 Auth & Permissions                  | Supabase Auth (planned, Phase 7)                                |
| L5 Hosting & Deployments               | Vercel (web), EAS (mobile), Fly.io or Render (API) — planned    |
| L6 Cloud & Computing                   | OR-Tools worker — planned, Phase 5                              |
| L7 CI/CD & Version Control             | `.github/workflows/ci.yml`                                      |
| L8 Security & Row Level Security       | `supabase/policies/` — planned, Phase 7                         |
| L9 Rate Limiting                       | API middleware + Redis counters — planned, Phase 7              |
| L10 Caching & CDN                      | Vercel CDN + Redis read-through — planned                       |
| L11 Load Balancing & Scaling           | Hosting providers + Redis pub/sub for WS fan-out — planned      |
| L12 Error Tracking & Logs              | Sentry + structured JSON logs — planned                         |
| L13 Availability & Recovery            | Postgres PITR + runbook — planned                               |
| L14 Performance, Load & Capacity       | `tests/load/k6/`                                                |
