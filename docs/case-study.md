# Case Study — RoutePulse Logistics

**By Kim Kakiiza**

---

## Problem

Regional last-mile fleets carry a coordination problem that scales poorly: a dispatcher sitting behind a dashboard needs to ingest hundreds of orders, produce optimised driver routes that respect vehicle capacity and customer time windows, watch the fleet move in real time, and flag late-delivery risk — all before the first truck rolls. Meanwhile, each driver needs a focused mobile experience: today's stops, turn-by-turn handoff to their map app, and a way to capture proof of delivery.

The standard approach is to buy a $400/month SaaS tool. The engineering challenge is to understand what that tool actually does, then build an equivalent that demonstrates every production layer: multi-tenant auth, row-level security, route optimisation, live tracking over WebSocket, structured observability, and a CI/CD-ready container stack.

RoutePulse is that project. It simulates a 50-driver fleet operating out of Erie, Pennsylvania, shipping roughly 7,500 parcels a day. The data is realistic enough that the OR-Tools solver produces routes worth narrating, and the auth model is strict enough that a driver cannot read another driver's stops.

---

## Architecture decisions

**One backend, three surfaces.** The FastAPI service is the single source of truth. The Next.js dispatcher web app, the Expo React Native mobile app, and any future integrations are all plain API consumers. This keeps the backend testable in isolation (122 pytest tests, no browser required) and lets the mobile and web teams evolve their UIs without coordinating schema changes.

**Expo for the dual mobile UX.** Rather than two separate codebases — one for customers, one for drivers — the mobile app carries both experiences in a single Expo project. The screens conditionally render based on the authenticated role returned by the API. Sharing one TypeScript codebase with the web layer (via `packages/shared`) means the `Shipment` and `Route` types are defined once and validated everywhere. For token storage, `expo-secure-store` wraps the iOS Keychain and Android Keystore rather than AsyncStorage, so auth credentials survive app restarts without ever touching the JS heap in plaintext.

**PostgreSQL + Supabase with a migration-first discipline.** The database schema is defined in five ordered SQL migrations checked into the repository. Every environment — local Docker Compose, CI, staging, production — runs the same migrations in the same order, so "works on my machine" is not a possible excuse. Supabase provides the managed Postgres host and the auth JWT issuer; it is Postgres underneath, so the migration files are portable.

**Multi-tenant isolation at three layers.** Tenant data isolation is the hardest correctness property to retrofit, so it was designed in from migration 0004. The approach has three independent enforcement points: PostgreSQL row-level security policies (migration 0005) constrain what the `authenticated` role can see at the DB level; every SQL query in the application carries a `WHERE org_id = :org_id` clause derived from the resolved `Principal`; and the FastAPI `get_principal()` dependency resolves the caller's organisation membership before any handler runs. A data leak requires all three layers to fail simultaneously.

---

## Key technical challenges

**Principal resolution without leaking the org_id.** Supabase JWTs carry a `sub` (user UUID) but not an `org_id`. The auth dependency must look up the user's organisation membership from the database on every request. Doing this inside a FastAPI `Depends()` keeps the resolution transparent to handlers — they receive a frozen `Principal(user_id, org_id, role, is_service_account, driver_id)` dataclass and never touch the JWT directly. The lookup runs as the database owner, which bypasses RLS by design: the owner role is the trusted service path; RLS is defence-in-depth for direct Supabase-client access.

**Startup guards for misconfigurations.** Local development runs with `AUTH_ENABLED=false`, which hardcodes a dev principal and skips JWT verification. The risk is that this flag gets deployed to production by accident. The solution is a production startup guard: when the environment is `staging` or `production`, the process refuses to start if `AUTH_ENABLED` is not `true` or if `JWT_SECRET` is empty. A misconfigured deploy fails before it ever accepts traffic, which is the right failure mode.

**Dev/prod parity on a Windows-first dev machine.** The API, Postgres, and Redis all run inside Docker Compose containers, so the runtime environment is identical regardless of whether the developer is on Windows, macOS, or Linux. The API container itself runs the same image used in production (`python:3.11-slim`, multi-stage build). Structured JSON logging is opt-in (`LOG_JSON=true`) so local terminals stay readable while production log aggregators get newline-delimited JSON.

**Native maps without a Google API key.** The mobile app uses `react-native-maps`, which defaults to Apple Maps on iOS — no Google Maps API key, no per-load billing, and it runs inside Expo Go without a custom dev client. The same components provide a static SVG fallback for the Expo web preview. Navigation handoff uses a deep-link to the device's default map app.

---

## What was built

The completed system includes:

- **FastAPI backend** with 12 routers (auth, drivers, vehicles, shipments, routes, stops, tracking, optimization, analytics, WebSocket, health), 122 pytest tests across 15 files, Pydantic v2 schemas mirrored to TypeScript types in `packages/shared`, and a pg_dump backup script.
- **Next.js 15 dispatcher app** with App Router, protected routes behind Supabase SSR middleware, a Mapbox GL JS live fleet tracking map fed by WebSocket, a route optimization trigger page, shipment CSV import, and a KPI analytics dashboard.
- **Expo React Native mobile app** with a dual driver/customer UX, native maps, proof-of-delivery flow, `expo-secure-store` token persistence, and an offline demo fallback to bundled Erie fixture data.
- **PostgreSQL schema** with 5 migrations (initial schema → optimization JSON → auth tables → tenancy helpers → RLS policies), seed data covering the full Erie demo fleet, and RLS policies enforcing the admin/dispatcher/driver role matrix.
- **Docker Compose stack** that starts the full environment in one command, with health probes wired for container orchestrators, structured JSON logging for production aggregators, and k6 load test scenarios for smoke, capacity, WebSocket, and analytics endpoints.

The project demonstrates that a solo engineer can reason about and implement all 14 production layers — frontend, backend, database, auth, hosting, cloud, CI/CD, security, rate limiting, caching, load balancing, observability, availability, and performance — without collapsing under the complexity, because the discipline is in the layering, not the headcount.
