# Maps

> Implemented for the dispatcher web app. `/tracking/live` renders a real
> Mapbox GL map with live truck markers when `NEXT_PUBLIC_MAPBOX_TOKEN` is set,
> and the static RoutePulse demo map otherwise.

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
