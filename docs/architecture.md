# Architecture

RoutePulse is a multi-tenant last-mile logistics platform with three client surfaces sharing one FastAPI backend. This document covers the system topology, auth flow, and multi-tenant isolation model.

---

## System topology

```mermaid
graph TD
    subgraph Clients
        WEB["Dispatcher Web\nNext.js 15 · App Router\napps/web"]
        MOB["Driver / Customer Mobile\nExpo SDK 54 · React Native\napps/mobile"]
    end

    subgraph Backend ["Backend — services/api"]
        GW["FastAPI\nHTTP REST + WebSocket"]
        AUTH["JWT middleware\nPrincipal resolution"]
        OPT["OR-Tools\nCVRPTW optimizer"]
        WS["WebSocket manager\nlive fleet tracking"]
    end

    subgraph Data
        PG["PostgreSQL 16\nvia Supabase\n5 migrations · RLS"]
        RD["Redis 7\npub/sub · job queue\nrate-limit counters"]
    end

    subgraph SupaAuth ["Supabase Auth (external)"]
        SA["Supabase Auth service\nHS256 JWT issuer"]
    end

    WEB -->|"HTTPS"| GW
    MOB -->|"HTTPS"| GW
    WEB -->|"WSS"| WS
    MOB -->|"WSS"| WS
    GW --> AUTH
    AUTH -->|"org membership lookup"| PG
    GW --> OPT
    OPT -->|"write results"| PG
    GW -->|"SQL queries\n(org_id scoped)"| PG
    WS -->|"subscribe / publish"| RD
    OPT -->|"job queue"| RD
    SA -->|"issues JWT"| WEB
    SA -->|"issues JWT"| MOB
```

### Component responsibilities

| Component | Responsibility |
|---|---|
| **Dispatcher web** (`apps/web`) | Operations dashboard, shipment import (CSV), route optimization trigger, live fleet tracking map (Mapbox GL JS + WebSocket), analytics |
| **Driver/customer mobile** (`apps/mobile`) | Today's route list, stop actions, proof of delivery, native maps (Apple Maps), GPS ping, offline demo fallback |
| **FastAPI** (`services/api`) | REST + WebSocket endpoints, JWT verification, RBAC enforcement, OR-Tools job orchestration, structured logging |
| **PostgreSQL + RLS** | Source of truth — drivers, vehicles, shipments, routes, stops, deliveries, audit_logs; row-level security on every tenant table |
| **Redis** | Optimization job queue, GPS location pub/sub for dispatcher WebSocket fan-out, rate-limit counters |
| **Supabase Auth** | HS256 JWT issuer; membership table provides `org_id` and `role` for the Principal |

---

## Auth flow

```mermaid
sequenceDiagram
    participant C as Client<br/>(browser / mobile)
    participant SA as Supabase Auth
    participant API as FastAPI
    participant DB as PostgreSQL

    Note over C,SA: Login
    C->>SA: POST /auth/v1/token (email + password)
    SA-->>C: access_token (HS256 JWT)<br/>payload: sub=user_id, exp, aud=authenticated

    Note over C,API: Authenticated request
    C->>API: GET /api/v1/... + Authorization: Bearer <token>
    API->>API: HTTPBearer extracts token
    API->>API: jwt.decode(token, JWT_SECRET, algorithms=["HS256"])

    alt token valid
        API->>DB: SELECT org_id, role FROM organization_memberships<br/>WHERE user_id = $1
        DB-->>API: {org_id, role}
        API->>API: Principal(user_id, org_id, role) — frozen dataclass
        API->>API: handler runs with Principal injected
        API->>DB: SELECT ... WHERE org_id = principal.org_id
        DB-->>API: rows filtered by RLS + app query
        API-->>C: 200 response
    else token invalid / expired
        API-->>C: 401 Unauthorized
    end
```

### Auth configuration

| `AUTH_ENABLED` | Environment | Behaviour |
|---|---|---|
| `false` | local dev / CI | Every request uses a hardcoded Erie Demo principal (dispatcher role). No JWT required. |
| `true` | staging / production | JWT verification is enforced. Startup fails if `JWT_SECRET` is empty. |

A `SERVICE_ACCOUNT_KEY` bearer token provides M2M bypass for internal workers without going through Supabase Auth.

---

## Multi-tenant isolation

Tenant data is isolated at **three independent layers**. A data leak requires all three to fail simultaneously.

```mermaid
graph LR
    subgraph "Layer 1 — Database (RLS)"
        RLS["PostgreSQL RLS\n0005_rls.sql\nPolicies on every table\nscoped TO authenticated"]
    end

    subgraph "Layer 2 — Application (org_id threading)"
        APP["Principal.org_id\ninjected into every handler\nvia FastAPI dependency"]
        QRY["All SQL queries carry\nWHERE org_id = :org_id"]
    end

    subgraph "Layer 3 — API (Principal)"
        DEP["get_principal() dependency\nResolves identity before\nany handler runs"]
        RBAC["Role check\nadmin / dispatcher / driver\nper-endpoint guards"]
    end

    DEP --> APP
    APP --> QRY
    QRY --> RLS
```

### RLS role matrix

| Role | Drivers | Routes / Stops | Shipments | GPS pings | Users / Memberships |
|---|---|---|---|---|---|
| `admin` | Full CRUD in own org | Full CRUD in own org | Full CRUD in own org | Read all in org | Full CRUD in own org |
| `dispatcher` | Read all in org | Full CRUD in own org | Full CRUD in own org | Read all in org | Read only |
| `driver` | Own record only | Own assigned routes/stops | Own assigned shipments | Own pings + own location | None |
| `anon` | — | — | — | — | — |

The FastAPI service connects as the database owner (bypasses RLS by design). RLS is defence-in-depth for direct Supabase-client / PostgREST access.

---

## Infrastructure

```mermaid
graph LR
    subgraph "Docker Compose (local dev)"
        PG2["routepulse-postgres\nPostgres 16-alpine\nport 5432\nauto-applies migrations on init"]
        RD2["routepulse-redis\nRedis 7-alpine\nport 6379\nappend-only persistence"]
        API2["routepulse-api\nFastAPI container\nport 8000\n/health/live + /health probes"]
    end

    subgraph "Production targets (planned)"
        VER["Vercel\nNext.js web app"]
        EAS["EAS Build\nExpo mobile (iOS + Android)"]
        FLY["Fly.io / Render\nFastAPI container"]
        SB["Supabase\nPostgres (managed) + Auth"]
    end
```

### Health probes

| Endpoint | Purpose | Returns |
|---|---|---|
| `GET /health/live` | Liveness — process is alive | `{"status":"ok"}` always |
| `GET /health` | Readiness — DB + Redis connected | `{"status":"ok", "database":"connected", "redis":"connected"}` or 503 |

### Production startup guard

The API process terminates at startup in `staging`/`production` environments if:

- `AUTH_ENABLED=false` (would bypass JWT verification)
- `JWT_SECRET` is empty (would accept any token)

This makes misconfigured deployments fail before they accept traffic.

---

## Migration history

| File | What it adds |
|---|---|
| `0001_initial_schema.sql` | Core tables: drivers, vehicles, customers, shipments, routes, route_stops, deliveries |
| `0002_optimization_result_json.sql` | JSON column for OR-Tools result storage |
| `0003_auth_compat.sql` | Users, organizations, user_profiles, organization_memberships, audit_logs |
| `0004_tenancy.sql` | `private.*` helper functions for `org_id` resolution used by RLS |
| `0005_rls.sql` | RLS enabled on every table; admin/dispatcher/driver policy set |

All migrations run automatically when Postgres initialises from the Docker Compose volume mount.
