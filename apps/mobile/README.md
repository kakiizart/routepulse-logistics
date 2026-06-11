# @routepulse/mobile — Driver app

Expo SDK 54 + React Native 0.81 + TypeScript. Connects to the FastAPI backend
for the driver's route, stop actions, proof of delivery, and simulated GPS
pings — and falls back to a bundled Erie demo day when the API is unreachable.

## Dev

```bash
pnpm install
pnpm --filter @routepulse/mobile start
```

Then press `w` for web (fastest sanity check), or scan the QR code with **Expo Go** on a
physical device.

Run the API alongside (see `docs/driver-workflow.md` for the full walkthrough):

```bash
cd services/api && uvicorn app.main:app --reload --port 8000
```

## Scripts

| Command         | What it does                          |
| --------------- | ------------------------------------- |
| `pnpm start`       | `expo start` (dev server + QR)        |
| `pnpm android`     | Start + open Android emulator         |
| `pnpm ios`         | Start + open iOS simulator (macOS)    |
| `pnpm web`         | Start + open web preview              |
| `pnpm lint`        | `expo lint`                           |
| `pnpm typecheck`   | `tsc --noEmit`                        |

## Env

Copy `.env.example` to `.env.local`. Only `EXPO_PUBLIC_*` vars are exposed to the JS bundle.

- `EXPO_PUBLIC_API_BASE_URL` — FastAPI base URL. Default `http://localhost:8000`
  works for simulator / web preview. **On a physical phone (Expo Go),
  `localhost` is the phone itself** — use your PC's LAN IP instead, e.g.
  `http://192.168.1.70:8000` (`ipconfig` shows it; phone and PC on the same
  Wi-Fi; start uvicorn with `--host 0.0.0.0`). Restart `expo start` after
  changing env vars.

## API integration

- `src/lib/config.ts` — env-driven base URL + demo driver identity.
- `src/lib/api-client.ts` — typed client for the driver-app endpoints
  (`/routes/driver/{id}/today`, `/stops/{shipmentId}/…` actions,
  `/drivers/{id}/location`).
- `src/lib/live-data.ts` — maps API payloads onto the screen view models.
- `src/lib/driver-data.tsx` — provider/hook: load, loading/error states,
  retry, offline-demo fallback to `src/data.ts`, stop actions, test GPS ping.
- `src/data.ts` — the locked demo day; serves as the offline fallback.

## Monorepo notes

`metro.config.js` is set up for pnpm workspaces — Metro watches the workspace root and resolves
hoisted modules. If you add a new workspace dep, restart the dev server with `--clear`.

## Structure

```
apps/mobile/
├── App.tsx              # Navigation + DriverDataProvider
├── src/
│   ├── screens/         # Home, Stop Details, Proof of Delivery, Route Map
│   ├── components/      # Presentational building blocks
│   ├── lib/             # config, api-client, live-data, driver-data, gps
│   ├── data.ts          # Demo-day view models (offline fallback)
│   ├── navigation.tsx   # Minimal state-based navigator
│   └── theme.ts
├── index.ts             # Expo root registration
├── app.json             # Expo config
├── babel.config.js
├── metro.config.js      # pnpm-monorepo aware
├── tsconfig.json
└── .env.example
```
