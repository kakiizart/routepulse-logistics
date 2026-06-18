# Resume Bullets — RoutePulse Logistics

Target: senior software engineer roles. Use these as written or adapt the phrasing to your specific resume format.

---

- Architected a multi-tenant logistics SaaS across three surfaces (Next.js 15 dispatcher web, Expo React Native mobile, FastAPI backend), enforcing tenant data isolation at three independent layers: PostgreSQL row-level security policies, application-level `org_id` threading, and a frozen `Principal` dataclass injected via FastAPI dependency injection.

- Designed and implemented a JWT/RBAC auth system on top of Supabase HS256 tokens, including per-request organisation membership resolution, role-scoped endpoint guards (admin / dispatcher / driver), M2M service-account bypass, and production startup guards that terminate the process before accepting traffic if credentials are missing or auth is disabled.

- Built a dual-role Expo React Native app serving both driver and customer experiences from a single TypeScript codebase; used `expo-secure-store` (iOS Keychain / Android Keystore) for credential persistence and `react-native-maps` for native Apple Maps integration without a Google Maps API key.

- Engineered a PostgreSQL schema with five ordered migrations and comprehensive row-level security covering ten tenant tables — admin, dispatcher, and driver policies each with `USING` and `WITH CHECK` clauses — enabling defence-in-depth against direct Supabase-client access bypassing the application layer.

- Implemented a production-parity local development environment using Docker Compose (Postgres 16, Redis 7, FastAPI container) with automatic migration application on first start, structured JSON logging toggled by environment variable, and `/health/live` (liveness) and `/health` (readiness) probes compatible with container orchestrators.

- Wrote 122 pytest tests across 15 files covering all 12 API routers, database integration (skipped automatically when Postgres is unavailable), and RLS policy validation; tests run fully offline against bundled Erie PA fixture data via a conftest that pins `DATABASE_ENABLED=false` and `AUTH_ENABLED=false`.

- Integrated Google OR-Tools CVRPTW solver into the FastAPI backend for vehicle routing with capacity and time-window constraints, with results stored as JSON in Postgres and surfaced to the Next.js dispatcher dashboard via a dedicated optimization router.

- Delivered real-time fleet tracking by combining FastAPI WebSocket endpoints, Redis pub/sub for horizontal fan-out, and Mapbox GL JS on the dispatcher web app; built a GPS simulation script so the full live-tracking stack can be demoed without physical devices.
