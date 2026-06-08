# Deployment (planned)

> Phase 0 runs entirely on the developer's machine via Docker Compose + Expo Go.
> Production targets are **planned** and listed here for the case study.

## Intended targets

| Component       | Target                                | Why                                    |
| --------------- | ------------------------------------- | -------------------------------------- |
| `apps/web`      | Vercel                                | First-class Next.js host, edge CDN.    |
| `apps/mobile`   | Expo EAS Build + EAS Update           | OTA updates, app-store delivery.       |
| `services/api`  | Fly.io or Render                      | Docker image, easy multi-region, good Redis/Postgres add-ons. |
| Postgres        | Supabase (managed)                    | Auth + RLS + PITR for free.            |
| Redis           | Upstash or provider-managed Redis     | Pay-per-use, low-cost dev tier.        |
| Maps            | Mapbox                                | Used by both web and mobile.           |
| Error tracking  | Sentry                                | Web + RN + Python all supported.       |

## CI/CD outline

- `.github/workflows/ci.yml` — typecheck, lint, unit tests on PR.
- `.github/workflows/deploy-web.yml` — push to `main` triggers Vercel deploy (Vercel's own GitHub integration may replace this workflow).
- `.github/workflows/deploy-api.yml` — push to `main` builds image, deploys to Fly.io.
- `.github/workflows/eas-update.yml` — manual trigger publishes OTA bundle to staging channel.

All of these are sketches — none exist yet.

## Environments

| Env     | Web                       | API                       | DB                       |
| ------- | ------------------------- | ------------------------- | ------------------------ |
| local   | `localhost:3000`          | `localhost:8000`          | Docker Postgres           |
| staging | `staging.routepulse.example` | `api-staging.routepulse.example` | Supabase project |
| prod    | `routepulse.example`      | `api.routepulse.example`  | Supabase project          |
