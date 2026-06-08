# @routepulse/shared

Shared TypeScript types and constants consumed by `@routepulse/web` and `@routepulse/mobile`.

Source-first: no build step. Consumers must transpile from source (Next.js does this via
`transpilePackages`; Expo/Metro does it natively).

## Modules

- `@routepulse/shared` — re-exports everything below.
- `@routepulse/shared/constants` — `APP_NAME`, `FLEET_HQ` (Erie PA depot), fuel/capacity defaults.
- `@routepulse/shared/types` — placeholder domain types (`Driver`, `Shipment`, `Route`, ...).
- `@routepulse/shared/kpis` — KPI key registry + snapshot shape.

The real entity types will be regenerated from the Postgres schema in Phase 1; treat the
current `types.ts` as a scaffold.
