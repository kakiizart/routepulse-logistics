# @routepulse/shared

Shared TypeScript types and constants consumed by `@routepulse/web` and `@routepulse/mobile`.

Source-first: no build step. Consumers must transpile from source (Next.js does this via
`transpilePackages`; Expo/Metro does it natively).

## Modules

- `@routepulse/shared` — re-exports everything below.
- `@routepulse/shared/constants` — `APP_NAME`, `FLEET_HQ` (Erie PA depot), fuel/capacity defaults.
- `@routepulse/shared/types` — domain types: `User`/`UserRole`, `Driver`/`DriverStatus`,
  `Vehicle`/`VehicleType`, `Customer`, `Shipment`/`ShipmentStatus`/`DeliveryPriority`/
  `DeliveryRiskLevel`, `Route`/`RouteStatus`/`RouteStop`, `DriverLocation`, `OptimizationJob`.
- `@routepulse/shared/kpis` — KPI key registry, metric metadata (`KPI_METRICS`), snapshot shape.
- `@routepulse/shared/sample-data` — Erie, PA demo data: 5 drivers, 5 vehicles, 10 customers,
  22 shipments, 5 routes (ERP-104/112/118/121/127), and a headline KPI snapshot.
  See [`docs/sample-data.md`](../../docs/sample-data.md) for the full narrative.

Postgres migrations in `supabase/migrations/` will mirror these types 1:1 in Phase 1.
