# Maps

> **Dispatcher web app:** `/tracking/live` renders a real Mapbox GL map with
> live truck markers when `NEXT_PUBLIC_MAPBOX_TOKEN` is set, and the static
> RoutePulse demo map otherwise (documented first, below).
>
> **Driver mobile app:** the Expo app uses `react-native-maps` (Apple Maps on
> iPhone) on the Route Map and Stop Details screens — see
> [Driver mobile app (react-native-maps)](#driver-mobile-app-react-native-maps).

## How Mapbox is integrated

- **Library**: [`mapbox-gl`](https://docs.mapbox.com/mapbox-gl-js/) v3 (official
  Mapbox GL JS, bundled TypeScript types), installed in `apps/web` only.
- **SSR safety**: Mapbox GL touches `window` at runtime, so
  `components/map/LiveFleetMap.tsx` loads it with a dynamic
  `await import('mapbox-gl')` inside a `useEffect` — the library is never
  evaluated during server rendering or the production build. The CSS
  (`mapbox-gl/dist/mapbox-gl.css`) is a plain global import, which the App
  Router allows from client components.
- **One map instance**: the map is created once on mount. Fleet updates only
  call `marker.setLngLat`, refresh popup HTML, and `setData` the route-lines
  GeoJSON source — the map is never recreated per event.

### Component map (`apps/web/components/map/`)

| File | Responsibility |
| ---- | -------------- |
| `LiveFleetMap.tsx` | Map lifecycle, markers, route-lines source/layer, controls, failure fallback |
| `markers.ts` | DOM factories: truck chip markers, depot marker, popup HTML, status colors |
| `MapLegend.tsx` | Status legend overlay (On Time / At Risk / Delayed / Unavailable) |
| `MapFallback.tsx` | Static demo map + notice, used when Mapbox cannot run |

### What the map shows

- Erie, PA centered (`FLEET_HQ` from `@routepulse/shared`, zoom ≈ 11.3).
- A navy **Depot** chip at the Erie Distribution Center.
- A white pill **marker per truck** (Truck 04/12/18/21/27) with a status dot:
  emerald = on time, amber = at risk, red = delayed, slate = unavailable
  (driver not on route). Trucks appear once they have a recorded ping — run
  the GPS simulator with `--all` to see all five.
- Dashed **route lines** from the depot to each truck's latest position
  (straight-line placeholders until real route geometry lands), colored by the
  same status.
- **Click a marker** for a popup with driver name, truck number, route code,
  speed, heading, last-updated time, completed/total stops, and risk level.
- **Controls** (RoutePulse-styled, top right): zoom in/out, recenter on Erie,
  fit all trucks, toggle route lines.

## Setting the token

```bash
# apps/web/.env.local
NEXT_PUBLIC_MAPBOX_TOKEN=pk.your-public-token
```

Create a public token (`pk.…`) at <https://account.mapbox.com/access-tokens/>.
Restart `next dev` (or rebuild) after changing it — `NEXT_PUBLIC_*` values are
inlined at build time.

## Live updates

The map consumes the same state the Live Tracking board already maintains:

1. `GET /api/v1/tracking/fleet` seeds initial positions.
2. `WS /api/v1/ws/dispatch/live-tracking` delivers `driver_location_updated`
   events; the board updates its fleet state, and `LiveFleetMap` moves the
   matching marker, refreshes its popup, and redraws its route line. The
   event stream and route cards keep working exactly as before.

### Watch it move

```bash
# 1. API
cd services/api && .venv/Scripts/python -m uvicorn app.main:app --reload --port 8000
# 2. Web (from repo root)
pnpm --filter @routepulse/web dev
# 3. Simulator (another terminal, from services/api)
.venv/Scripts/python scripts/simulate_gps.py --all --interval 2
```

Open <http://localhost:3000/tracking/live>: markers glide around Erie as pings
arrive.

## Why the static fallback exists

The demo must work with zero external accounts and zero network access — at a
desk, in CI, or offline. When the token is missing the page shows the original
stylized Erie SVG with a notice ("Mapbox token missing — showing RoutePulse
demo map."), and if Mapbox GL fails to load or the token is rejected before
the style loads, `LiveFleetMap` swaps to the same fallback instead of crashing.
Cards, KPIs, and the live event stream work identically in both modes.

---

# Driver mobile app (react-native-maps)

The Expo driver app renders **native** maps on the Driver Route Map and Stop
Details screens (replacing the earlier static SVG placeholders), and keeps the
styled static map as the web-preview fallback.

## Why react-native-maps (not Mapbox React Native)

- **Works in Expo Go.** `react-native-maps` ships inside the Expo Go runtime, so
  the app keeps running on a physical iPhone through Expo Go — no custom dev
  client, no native rebuild.
- **Apple Maps on iOS, no API key.** Leaving the `MapView` `provider` unset uses
  the platform default — **Apple Maps** on iOS — so the demo needs **no Google
  Maps API key**. (Android's default is Google Maps; this task targets the
  iPhone/Apple Maps path and never sets `PROVIDER_GOOGLE`.)
- Installed with `npx expo install react-native-maps` so the version matches
  Expo SDK 54 (currently `1.20.1`). No map token or key lives in committed
  source.

## Native vs. web (platform-split components)

`react-native-maps` is native-only, so every component that imports it lives in
a `*.native.tsx` file. Metro resolves `.native` on iOS/Android and `.web` on
web; TypeScript resolves the same pair via `moduleSuffixes: [".native", ""]` in
`apps/mobile/tsconfig.json`. The **web bundle never imports or evaluates**
`react-native-maps`, so the Expo web preview builds without any native-module or
SSR error.

| Component (`src/components/maps/`) | Native | Web |
| --- | --- | --- |
| `DriverRouteMap` | full `MapView` + markers + polyline + legend | styled static SVG map + "Native map available in Expo Go" dev note |
| `StopMapPreview` | compact non-interactive `MapView` | styled static SVG thumbnail |
| `markers.native` | `DepotMarker` / `DeliveryStopMarker` / `DriverMarker` (markers + callouts) | — |
| `RoutePolyline.native` | route line(s) | — |
| `MapStatusLegend`, `MapControls` | shared pure-RN overlays (no map import) | shared |

Screens import the bare specifier (e.g. `../components/maps/DriverRouteMap`) and
never branch on platform — both implementations satisfy the shared prop/handle
types in `maps/types.ts`. The coordinate layer (`src/lib/coordinates.ts`) is
also map-import-free, so it is safe on web.

## What the Driver Route Map shows

- Erie, PA region, **fit once** on open to include the depot, driver, and all
  stops, with edge padding so markers clear the floating next-stop card (top)
  and progress sheet (bottom). The camera is **not** reset on later data/GPS
  updates — a ping moves only the driver marker; the `MapView` is never
  recreated.
- Markers: navy **depot** (Erie Distribution Center, `FLEET_HQ`), a blue
  **driver** dot, and **numbered stop pins** colored by status — green
  delivered, navy next, amber at-risk, red failed, slate pending. A stop callout
  shows number, customer, address, window, ETA, priority, and status; the driver
  callout shows name, truck, route code, latest speed, and last-updated time.
- **Controls:** recenter on driver, fit route, toggle the route line,
  standard/satellite, the existing Dispatch action, and (dev only) Test Ping.

## Route polylines

Built **from ordered stop coordinates only** — depot → stops in sequence — with
**no Google/Mapbox Directions call**. The line is split at the last delivered
stop (`splitRouteByProgress`) so the completed leg draws green and the remaining
leg navy. Road-following geometry is a future enhancement (below).

## Current driver location

`useDriverLocation` reads the backend-tracked position from
`GET /api/v1/tracking/drivers/{driverId}` (the Redis hot path). It fetches once
when the Route Map opens and polls every ~7 s **only while the screen is
mounted**; polling stops on unmount. A 404 (no ping yet) or offline mode
resolves to `null`, and the map falls back to the Erie demo coordinate with a
small "Using demo location" notice. It **never requests location permission and
never reads device GPS.**

## Test Ping → marker update

In dev builds the Route Map's **Test Ping** posts one simulated Erie ping to
`POST /api/v1/drivers/{driverId}/location`, then calls the hook's `refresh()` so
the driver marker jumps to the new position (the ping also reaches the
dispatcher web live map). For continuous movement use
`services/api/scripts/simulate_gps.py --all`.

## Open Navigation

Stop Details' **Open Navigation** validates the destination coordinate
(`isValidCoordinate`) and then `Linking.openURL` with a deep link from
`buildNavigationUrl`: Apple Maps driving directions
(`http://maps.apple.com/?daddr=<lat>,<lng>&dirflg=d`) on iOS, the universal
Google Maps directions URL (`destination=<lat>,<lng>`) on Android. The
destination coordinate is authoritative — the Apple Maps link carries **no `q=`
search term**, which Apple Maps would otherwise treat as a place query and could
resolve to the wrong location (e.g. searching "Bayfront Medical Supply" opens
Presque Isle Bay instead of 235 W Bayfront Pkwy). Missing/invalid coordinates
show an alert instead of crashing. The destination is the currently displayed
stop's normalized coordinate — API `stop.location`, or the matching offline-demo
stop coordinate as a fallback — and is never the driver, depot, or map-center
coordinate.

## Future path

- **Foreground device GPS** — replace simulated pings with `expo-location`
  foreground updates (requests `whenInUse` permission), feeding the same
  `POST /drivers/{id}/location`.
- **Background GPS** — `expo-location` background task + iOS `UIBackgroundModes`,
  gated behind explicit driver consent; not available in Expo Go (needs a
  dev/standalone build).
- **Real route geometry** — Google/Mapbox **Directions API** to replace the
  straight-line polyline with road-following paths.
- **Turn-by-turn** — hand off to the native maps app, or an in-app navigation
  SDK.
- **App-store map config** — for a standalone build, add the `react-native-maps`
  Expo config plugin and iOS location-usage strings; Android Google Maps would
  need an API key supplied via EAS secrets (never committed).
