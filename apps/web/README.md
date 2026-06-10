# @routepulse/web — Dispatcher web app

Next.js 15 (App Router) + TypeScript + Tailwind v4.

## Dev

```bash
# from repo root
pnpm install
pnpm --filter @routepulse/web dev
# -> http://localhost:3000
```

### Run with the live backend

The dispatcher pages fetch from the FastAPI backend and fall back to bundled
demo data (with an on-page notice) when it is unreachable:

```powershell
# 1. Database + Redis
docker compose -f infra/docker-compose.yml up -d

# 2. API (separate terminal)
cd services/api
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000

# 3. Web (separate terminal, from repo root)
pnpm --filter @routepulse/web dev
```

`NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`) points the web app
at the API; see `.env.example`.

## Scripts

| Command       | What it does                |
| ------------- | --------------------------- |
| `pnpm dev`       | `next dev` on port 3000     |
| `pnpm build`     | Production build            |
| `pnpm start`     | Serve the production build  |
| `pnpm lint`      | `next lint`                 |
| `pnpm typecheck` | `tsc --noEmit`              |

## Env

Copy `.env.example` to `.env.local`. `NEXT_PUBLIC_*` vars are exposed to the browser.

## Structure

```
apps/web/
├── app/
│   ├── (dispatcher)/      # dashboard, tracking, analytics, optimization, import
│   │   └── loading.tsx    # shared loading skeleton while pages fetch
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css        # Tailwind entry
├── components/            # presentational building blocks (Panel, MetricCard, …)
├── lib/
│   ├── config.ts          # API base URL + timeouts from env
│   ├── api-client.ts      # typed fetch helpers for the FastAPI backend
│   ├── live-data.ts       # server-side page loaders with demo-data fallback
│   └── demo-data.ts       # bundled fallback view models
├── next.config.mjs
├── postcss.config.mjs
├── eslint.config.mjs
├── tsconfig.json
└── .env.example
```
