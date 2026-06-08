# Case study — RoutePulse Logistics

> Living document. Each phase appends the decisions, trade-offs, and learnings worth narrating
> to a hiring manager or in a portfolio writeup.

## Problem

A regional last-mile fleet (Erie, PA) ships ~7,500 parcels/day across ~50 drivers. The
dispatcher needs to:

1. Ingest orders.
2. Plan optimal routes that respect vehicle capacity and customer time windows.
3. Track drivers live.
4. Watch KPIs — miles saved, fuel cost saved, on-time delivery %, late-delivery risk, driver
   efficiency, route efficiency.

The driver needs to:

1. See today's stops.
2. Get navigation handoff to their map app.
3. Capture proof of delivery.

## Why this stack

| Choice                            | Why                                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| **Next.js + TS + Tailwind**       | Familiar to reviewers, App Router for streaming KPIs, Tailwind v4 for low-ceremony styling. |
| **Expo + RN + TS**                | One TS codebase shared with the web; Expo Go demos without iOS/Android toolchain.          |
| **FastAPI + Python**              | Python for OR-Tools (no JS port), FastAPI for typed endpoints + auto OpenAPI.              |
| **Plain Postgres in Docker, then Supabase** | Cheap local loop now; Supabase gives auth + RLS later without a rewrite (it's Postgres). |
| **Redis**                         | One tool covers job queue (optimization), pub/sub (live tracking), and rate-limit counters. |
| **OR-Tools (CVRPTW)**             | Industry standard, free, beats hand-rolled heuristics, well-documented.                    |
| **Mapbox**                        | Better free tier than Google Maps for portfolio demos; clean RN + JS SDKs.                 |
| **pnpm + Turborepo**              | Fast monorepo with cached tasks, first-class workspace support.                            |
| **k6**                            | Plain JS scenarios, k6 cloud optional, exports thresholds CI can fail on.                  |

## Phase 0 — Foundation (this commit)

**What landed**
- Monorepo (`apps/web`, `apps/mobile`, `services/api`, `packages/shared`).
- Docker Compose: Postgres 16 + Redis 7.
- FastAPI `/health` (200 / JSON).
- Next.js 15 landing placeholder, Tailwind v4.
- Expo SDK 52 placeholder screen.
- Shared TS types/constants — Erie PA depot, KPI keys, placeholder entities.
- CI placeholder (typecheck + pytest).
- Docs scaffold including this file.

**Trade-offs**
- Hand-rolled scaffolds instead of `create-next-app` / `create-expo-app` — full control over
  monorepo wiring and no opinionated files we'd need to delete.
- Source-first `@routepulse/shared` (no build step) — relies on Next's `transpilePackages` and
  Expo Metro's native TS support. Saves one build step at the cost of slightly stranger
  `package.json` `exports` paths.
- Postgres in Docker instead of Supabase day-one — keeps the local loop offline; we'll migrate
  to Supabase when auth/RLS becomes the focus.

**What I'd say in an interview**
- "I structured this around the 14 production layers, not features, so every commit maps to a
  layer in the case study."
- "Phase 0 only proves the harness — `/health` returns 200, `pnpm typecheck` passes, the docs
  describe what's coming. That keeps the first commit small and explainable."
