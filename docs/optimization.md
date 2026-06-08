# Route optimization

> Planned for **Phase 5**. This document captures intent — no code yet.

## Problem

Given:
- A depot (Erie, PA HQ — see `@routepulse/shared` → `FLEET_HQ`).
- N shipments with geocoded addresses + optional time windows.
- M vehicles with capacity + a single shift per day.

Produce per-driver route plans that minimize total distance subject to:
- Vehicle capacity.
- Stop time windows.
- Shift length.

## Approach

[Google OR-Tools](https://developers.google.com/optimization/routing) `RoutingModel` (CVRPTW):

1. Build a distance/time matrix between depot + all stops (Haversine for v1; switch to a
   road-distance matrix from Mapbox Matrix API in v2).
2. Register capacity and time-window dimensions.
3. Use `PATH_CHEAPEST_ARC` first-solution + guided-local-search metaheuristic with a wall-clock
   limit (e.g. 5s).
4. Persist the solution as `routes` + `route_stops` rows.

## Service shape

- `POST /routes/optimize` enqueues a job (Redis stream).
- A Python worker (separate process) pops the job, solves, writes results.
- `GET /routes/jobs/{id}` returns `queued | running | succeeded | failed` + summary stats
  (total miles, miles saved vs. naive sequential plan, fuel cost saved).

## KPIs derived from optimization

- **Miles saved** = naive sequential miles − optimized miles.
- **Fuel cost saved** = miles saved × `FUEL_COST_USD_PER_MILE` (`@routepulse/shared`).
- **Route efficiency %** = optimized miles ÷ naive miles.
