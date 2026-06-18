# Deployment & Production Readiness

> Local dev runs entirely on Docker Compose + Expo Go.
> Production targets are planned and listed below.

## Intended targets

| Component       | Target                                | Why                                    |
| --------------- | ------------------------------------- | -------------------------------------- |
| `apps/web`      | Vercel                                | First-class Next.js host, edge CDN.    |
| `apps/mobile`   | Expo EAS Build + EAS Update           | OTA updates, app-store delivery.       |
| `services/api`  | Fly.io or Render                      | Docker image, easy multi-region, Redis/Postgres add-ons. |
| Postgres        | Supabase (managed)                    | Auth + RLS + PITR for free.            |
| Redis           | Upstash or provider-managed Redis     | Pay-per-use, low-cost dev tier.        |
| Maps            | Mapbox                                | Used by both web and mobile.           |
| Error tracking  | Sentry                                | Web + RN + Python all supported.       |

## Environments

| Env     | Web                              | API                                    | DB                |
| ------- | -------------------------------- | -------------------------------------- | ----------------- |
| local   | `localhost:3000`                 | `localhost:8000`                       | Docker Postgres   |
| staging | `staging.routepulse.example`     | `api-staging.routepulse.example`       | Supabase project  |
| prod    | `routepulse.example`             | `api.routepulse.example`               | Supabase project  |

## Local dev stack

```bash
cp infra/.env.example infra/.env   # first time only
pnpm infra:up                      # starts postgres + redis + api (docker compose)
```

All three services (`routepulse-postgres`, `routepulse-redis`, `routepulse-api`) come
up in dependency order. The API waits for both stores to pass their healthchecks before
accepting traffic.

## Environment variable matrix

All variables below are consumed by `infra/docker-compose.yml` (via `infra/.env`) or
directly by the services.

| Variable                       | local         | staging     | prod        | Notes |
| ------------------------------ | ------------- | ----------- | ----------- | ----- |
| `AUTH_ENABLED`                 | `false`       | `true`      | `true`      | Never `false` outside local/CI |
| `JWT_SECRET`                   | _(empty)_     | required    | required    | Supabase Settings → API → JWT Secret |
| `DATABASE_URL`                 | docker        | Supabase    | Supabase    | asyncpg DSN |
| `REDIS_URL`                    | docker        | Upstash     | Upstash     | |
| `ENVIRONMENT`                  | `local`       | `staging`   | `prod`      | Controls startup guards |
| `LOG_JSON`                     | `false`       | `true`      | `true`      | JSON logs for aggregation |
| `CORS_ORIGINS`                 | localhost     | staging URL | prod URL    | JSON array |
| `SERVICE_ACCOUNT_KEY`          | _(empty)_     | optional    | set+rotate  | M2M API access |
| `NEXT_PUBLIC_SUPABASE_URL`     | _(empty)_     | required    | required    | Web — Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`| _(empty)_     | required    | required    | Web — public anon key |
| `NEXT_PUBLIC_API_BASE_URL`     | localhost:8000| staging API | prod API    | Web |
| `NEXT_PUBLIC_MAPBOX_TOKEN`     | _(empty)_     | required    | required    | Web — restrict to production domain |
| `EXPO_PUBLIC_SUPABASE_URL`     | _(empty)_     | required    | required    | Mobile |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`| _(empty)_     | required    | required    | Mobile |
| `EXPO_PUBLIC_AUTH_ENABLED`     | `false`       | `true`      | `true`      | Mobile — never `false` in prod |
| `EXPO_PUBLIC_API_BASE_URL`     | localhost:8000| staging API | prod API    | Mobile — use LAN IP for physical device |
| `EXPO_PUBLIC_MAPBOX_TOKEN`     | _(empty)_     | required    | required    | Mobile |

## Production readiness checklist

Run through this before promoting any deployment to production or staging.

### Infrastructure
- [ ] `ENVIRONMENT` set to `staging` or `prod` — activates startup guards
- [ ] `AUTH_ENABLED=true` and `JWT_SECRET` populated from Supabase
- [ ] `CORS_ORIGINS` restricted to the actual domain(s) — not `localhost`
- [ ] `DATABASE_URL` and `REDIS_URL` point to managed services, not Docker containers
- [ ] `LOG_JSON=true` so container logs are structured for aggregation
- [ ] `SERVICE_ACCOUNT_KEY` set and kept out of source control

### Database
- [ ] Migrations applied in order: `0001` → `0002` → `0003` → `0004` → `0005`
- [ ] Erie demo seed **NOT** loaded in production (fixture data only)
- [ ] Automated backups configured (Supabase PITR on Pro, or scheduled `backup.sh`)
- [ ] Restore procedure tested at least once before first production traffic

### Security
- [ ] Supabase RLS policies active — `tests/test_rls.py` passes against the live DB
- [ ] `/docs` (Swagger UI) disabled in production: set `docs_url=None` in `create_app()`
- [ ] JWT audience locked to `"authenticated"` (`jwt_audience` setting)
- [ ] Mapbox tokens scoped to allowed URLs (Mapbox access-token restrictions)

### Health & observability
- [ ] Container liveness probe hits `GET /health/live` (always 200 while process is up)
- [ ] Container readiness probe hits `GET /health` (returns 503 when DB unreachable)
- [ ] Structured logs (`LOG_JSON=true`) flowing into aggregator (Datadog, Grafana Loki, etc.)
- [ ] Uptime alert configured on `GET /health`
- [ ] Error tracking DSN configured (Sentry or equivalent) in API and web

### Web (Vercel / Next.js)
- [ ] `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` set
- [ ] `NEXT_PUBLIC_API_BASE_URL` points to production API
- [ ] `NEXT_PUBLIC_MAPBOX_TOKEN` set with URL restrictions

### Mobile (Expo EAS)
- [ ] `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` set
- [ ] `EXPO_PUBLIC_AUTH_ENABLED=true` (never `false` in production builds)
- [ ] `EXPO_PUBLIC_API_BASE_URL` points to production API (not `localhost`)
- [ ] `EXPO_PUBLIC_MAPBOX_TOKEN` set

## Database backup & recovery

### Local backup (Docker)

```bash
# While infra stack is running:
./services/api/scripts/backup.sh ./backups
# → ./backups/routepulse-20260617T120000.sql.gz
```

### Local restore

```bash
gunzip -c backups/routepulse-20260617T120000.sql.gz | \
  docker compose -f infra/docker-compose.yml exec -T postgres \
  psql -U routepulse -d routepulse
```

### Production

Use **Supabase PITR** (Point-in-Time Recovery) — enabled by default on the Pro plan.
For self-hosted Postgres, schedule `backup.sh` via cron or a cloud scheduler and ship
the output to object storage (S3-compatible bucket).

## CI/CD outline

Sketched workflows — none are implemented yet.

- `.github/workflows/ci.yml` — typecheck, lint, `pytest` on every PR.
- `.github/workflows/deploy-web.yml` — push to `main` triggers Vercel deploy.
- `.github/workflows/deploy-api.yml` — push to `main` builds Docker image, deploys to Fly.io.
- `.github/workflows/eas-update.yml` — manual trigger publishes OTA bundle to staging channel.
