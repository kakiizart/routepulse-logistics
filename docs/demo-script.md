# RoutePulse live demo script (about 7 minutes)

A walkthrough for showing RoutePulse on a laptop. It runs fully local in
fixture mode: no Docker, no Supabase project and no Mapbox token needed.

## Before the meeting (run it once the day before)

Three terminals from the repo root, on `main`. Commands are PowerShell
(Windows). They call the virtual environment's Python directly, so you don't
need `Activate.ps1`, which PowerShell blocks by default unless its script
policy allows it.

**Terminal 1: API**

```powershell
cd services/api
Copy-Item .env.example .env          # AUTH_ENABLED=false, falls back to fixture data
python -m venv .venv                 # or: py -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

Check it: open http://localhost:8000/health. `"status": "degraded"` with
`"database": "unavailable (fixtures)"` is expected without Docker.

Skipping `Copy-Item .env.example .env` is the most common mistake: the API
then requires a JWT, every page shows "Live API unavailable" and falls back
to bundled demo data.

**Terminal 2: dispatcher web app**

```powershell
pnpm install
cd apps/web
Copy-Item .env.example .env.local
pnpm build
pnpm start                           # http://localhost:3000
```

A production build (`build` + `start`) loads pages much faster than `pnpm dev`
during a live demo.

**Terminal 3: GPS simulator** (start it right before the Live Tracking step)

```powershell
cd services/api
.venv\Scripts\python scripts/simulate_gps.py --all --interval 2
```

## The walkthrough

1. **Sign in** (http://localhost:3000). Demo mode skips sign-in and opens the
   dispatcher dashboard. Mention that with Supabase configured this is real
   email/password auth, and every API call carries the user's JWT.
2. **Overview dashboard.** KPIs, fleet status table and the risk monitor for one
   seeded operating day in Erie, PA.
3. **Shipments → Import Shipments.** Upload
   `docs/sample-data/routepulse-124-stop-demo.csv`: 124 rows, 119 valid,
   5 flagged for review, 2 duplicates. Then upload
   `routepulse-invalid-shipments.csv` to show row-level validation errors.
4. **Route Optimization → Run Optimization.** The API builds a distance matrix
   and solves a capacitated vehicle routing problem with time windows using
   Google OR-Tools, then splits the stops across the trucks.
   The totals are the solver's own for the 22 sample shipments: 92.0 → 39.3 mi
   against a naive "stops in manifest order" baseline. Two things to say
   plainly if asked: miles are road-adjusted straight-line estimates, not
   turn-by-turn routing, and the late-risk figure is a rough estimate from miles
   saved, not a measurement.
5. **Live Tracking.** Start the simulator. The status dot shows Live and pings
   stream into the Live Event Stream over a WebSocket. Scroll down to show the
   stream: without a Mapbox token the map and truck cards stay as they are.
6. **Under the hood (1–2 minutes, in the editor or terminal).**
   - `supabase/migrations/0005_rls.sql`: row-level security per organization.
   - `services/api/app/core/auth.py`: JWT verification and role checks
     (dispatcher, driver, admin).
   - Run `.venv\Scripts\python -m pytest` in `services/api`: unit and API tests pass in fixture mode;
     the database and RLS tests skip unless a local Postgres is running.
7. **Optional: driver app.** `pnpm --filter @routepulse/mobile web` shows the
   Expo driver screens in the browser.

## Talking points (keep them honest)

- It's a portfolio project I'm building to learn full-stack and security
  practices, not a deployed product with real customers.
- What I'd point to: tenant isolation in the database with RLS, a FastAPI
  backend with JWT and role-based access, an OR-Tools optimizer, and a test
  suite that runs in CI.
- What's next: a hosted deployment, and the maps wired to live truck
  positions (today the map is a static demo map and the pings show in the
  Live Event Stream).

## If something goes wrong

- API down: every page still renders bundled demo data with a notice.
- Live Tracking stuck on "Reconnecting": check Terminal 1 is running and
  that `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local` is
  `http://localhost:8000`.
- No moving trucks: Terminal 3 must be running; its output shows each ping.
