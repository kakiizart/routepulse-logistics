# RoutePulse live demo script (about 9 minutes)

A walkthrough for showing RoutePulse on a laptop. Steps 1 to 5 run fully local
in fixture mode: no Docker, no Supabase project and no Mapbox token needed.
Step 6, the access-rules part, needs Docker Desktop for a local Postgres.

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

**Terminal 4: database for the access-rules step** (needs Docker Desktop)

Start this only after Terminal 1 is already running. The API checks for
Postgres once, when it starts. If it finds this database, the dashboard
switches to the older figures in `supabase/seed.sql` (124 deliveries,
$68.40) and no longer matches the walkthrough.

```powershell
docker compose -f infra/docker-compose.yml up -d --wait postgres
docker cp supabase/seed.sql routepulse-postgres:/tmp/seed.sql
docker exec routepulse-postgres psql -U routepulse -d routepulse -v ON_ERROR_STOP=1 -f /tmp/seed.sql
cd services/api
.venv\Scripts\python -m pytest tests/test_rls.py -rA    # expect 17 passed, not skipped
```

The first command applies the five migrations when the container is created.
Run the seed once; after that, the first command is enough. Docker restarts this database on its own after a reboot, so stop it (`docker compose -f infra/docker-compose.yml stop postgres`) before you start the API on the day.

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
6. **Two users, two views (about 2 minutes, editor and Terminal 4).** This
   is the access-rules part: each company's data stays apart, and a driver
   sees only their own work.
   - Open `services/api/tests/test_rls.py` at
     `test_dispatcher_a_cannot_read_org_b_drivers`. It signs in to the
     database as a dispatcher at company A, the way Supabase does, and reads
     every driver: only company A's 5 drivers come back, and company B's are
     invisible. `test_dispatcher_b_only_sees_org_b` is the same check from
     the other side.
   - Point at `test_driver_a_reads_only_own_route` and
     `test_driver_a_cannot_update_unassigned_stop`: a driver sees only their
     own route and can't change another driver's stop.
   - Open `supabase/migrations/0005_rls.sql` at `drivers_dispatch_manage` and
     `shipments_dispatch_manage`: a row is visible only when
     `private.has_org_role(organization_id, ...)` says the user is an admin or
     dispatcher in that row's company. The `with check` line also stops anyone
     writing a row into another company.
   - Run `.venv\Scripts\python -m pytest tests/test_rls.py -rA` in
     `services/api`. All 17 database checks pass by name, live.
   - Say plainly if asked: these checks run against a real Postgres database
     on the laptop, but GitHub's automatic test run has no database, so they
     skip there. The API also checks the token and role first
     (`services/api/app/core/auth.py`); RLS is the second layer.
   - If he brings up Firestore: the same idea there is a security rule that
     compares `request.auth` with the document's hub or company id. I know the
     idea and I'm still learning the syntax.
7. **Optional: driver app.** `pnpm --filter @routepulse/mobile web` shows the
   Expo driver screens in the browser.

## Talking points (keep them honest)

- It's a portfolio project I'm building to learn full-stack and security
  practices, not a deployed product with real customers.
- What I'd point to: tenant isolation in the database with RLS, a FastAPI
  backend with JWT and role-based access, an OR-Tools optimizer, and a test
  suite that runs in CI (the 17 database checks run locally, not in CI yet).
- What's next: a hosted deployment, and the maps wired to live truck
  positions (today the map is a static demo map and the pings show in the
  Live Event Stream).

## If something goes wrong

- API down: every page still renders bundled demo data with a notice.
- Live Tracking stuck on "Reconnecting": check Terminal 1 is running and
  that `NEXT_PUBLIC_API_BASE_URL` in `apps/web/.env.local` is
  `http://localhost:8000`.
- No moving trucks: Terminal 3 must be running; its output shows each ping.
- RLS tests show "skipped": the database isn't up or wasn't seeded. Check
  `docker ps` lists `routepulse-postgres`, then run the seed command again.
- Dashboard shows 124 deliveries: the API started while Postgres was up.
  Stop Terminal 1 with Ctrl+C, run `docker compose -f infra/docker-compose.yml stop postgres`,
  start the API again, then start Postgres again for step 6.
