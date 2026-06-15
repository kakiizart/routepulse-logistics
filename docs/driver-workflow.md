# Driver workflow (mobile app ↔ API)

How the Expo driver app (`apps/mobile`) talks to the FastAPI backend, and how
to demo the full delivery flow. All demo data is Erie, Pennsylvania.

## How the app connects

On launch the app:

1. Resolves its driver by name — `GET /api/v1/drivers`, picks **Marcus Johnson**
   (`DEMO_DRIVER_NAME` in `apps/mobile/src/lib/config.ts`). Name-based lookup
   works against both fixture slugs (`drv-marcus-johnson`) and seeded Postgres
   UUIDs. Real auth lands in a later phase.
2. Loads the day — `GET /api/v1/routes/driver/{driverId}/today` returns the
   route (ERP-104), progress, and every stop enriched with customer name,
   address, contact, delivery window, ETA, priority, parcels, weight, and
   special instructions.
3. Maps the payload onto the screen view models (`src/lib/live-data.ts`).

**Offline demo mode:** if the API is unreachable, the app falls back to the
bundled demo day (`src/data.ts` — the locked 18-stop Stitch reference) and
shows a small "Offline demo mode" banner with a Retry button. Note the live
fixture route is smaller than the locked demo day (5 seeded stops vs. 18), so
stop counts differ between modes by design — same as the dispatcher web app.

| Screen            | Live data used                                                        |
| ----------------- | --------------------------------------------------------------------- |
| Driver Home       | Greeting (driver, truck), route summary, next-stop card, stop sequence, at-risk alert |
| Stop Details      | Customer/contact/window/ETA/packages/weight/priority/instructions + the four status actions |
| Proof of Delivery | Confirmation grid + submit (placeholder photo/signature, checklist, notes) |
| Route Map         | Native map (Apple Maps on iPhone): depot, driver, ordered stop markers + route line; next-stop card + progress sheet; driver location polled from the tracking endpoint |

## Run API + mobile together

```powershell
# 1. (Optional) Postgres + Redis — actions then persist; otherwise fixture mode
docker compose -f infra/docker-compose.yml up -d

# 2. API
cd services/api
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000

# 3. Mobile (new terminal, repo root)
pnpm --filter @routepulse/mobile start
# press w for web preview, i/a for simulator, or scan the QR with Expo Go
```

### Expo Go on a real iPhone

`localhost` on the phone is the phone itself, not your PC. Put your PC's LAN
IP in `apps/mobile/.env.local` (phone and PC on the same Wi-Fi):

```bash
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.70:8000
```

Find the IP with `ipconfig` (Windows). Restart `expo start` after changing
env vars, and start uvicorn with `--host 0.0.0.0` so it accepts LAN
connections (also allow port 8000 through the Windows firewall the first
time). Keep `localhost` as the default for simulator/web preview.

## Test the driver workflow

1. **Home** — shows Marcus Johnson · Truck 04, ERP-104 summary, stop sequence
   from the API (2 of 5 done in fixture mode), and the next stop.
2. **Stop Details** (tap the next stop) — tap **Arrived** →
   `PATCH /api/v1/stops/{shipmentId}/arrived`. **Report Delay** flags the stop
   at-risk (an alert card appears on Home). **Failed Attempt** marks it failed
   and advances the route.
3. **Delivered** → opens **Proof of Delivery** — submit posts
   `POST /api/v1/stops/{shipmentId}/proof-of-delivery` with a placeholder
   photo/signature, the checklist, and your notes, marks the stop delivered,
   and returns Home with progress advanced.
4. Verify on the dispatcher web app or directly:
   `curl http://localhost:8000/api/v1/routes/driver/drv-marcus-johnson/today`.

With Docker up, actions persist (`route_stops`, `shipments`,
`proof_of_delivery_assets`). In fixture mode they're held in-process and reset
when the API restarts.

## Simulated GPS ping

The Route Map screen shows a **Test Ping** control in dev builds (`__DEV__`
only). Tapping it POSTs one simulated Erie ping to
`POST /api/v1/drivers/{driverId}/location`, then refreshes the on-map **driver
marker** to the new position — and the ping also lands on the dispatcher
live-tracking map. The mobile map reads the latest position from
`GET /api/v1/tracking/drivers/{driverId}` and polls every ~7 s while the Route
Map is open; it never requests device-location permission. No real device GPS or
background location is used yet — see [`docs/maps.md`](maps.md) for the mobile
map design and the future device-GPS path.

For continuous movement, use the backend simulator instead:
`python services/api/scripts/simulate_gps.py --all`.
