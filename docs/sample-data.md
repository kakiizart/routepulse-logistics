# Sample data — Erie, Pennsylvania

This document describes the demo dataset bundled with `@routepulse/shared/sample-data`. The
fleet is fictional but the geography, address formats, and operational shapes are all
plausible for a real Erie, PA last-mile carrier.

The Phase 1 Postgres seed (`supabase/seed/erie_pa.sql`) will materialize this same data into
the database so the web and mobile apps render real records, not mocks.

## What's in it

| Entity      | Count | Source                                                |
| ----------- | ----- | ----------------------------------------------------- |
| Drivers     | 5     | `packages/shared/src/sample-data/drivers.ts`          |
| Vehicles    | 5     | `packages/shared/src/sample-data/vehicles.ts`         |
| Customers   | 10    | `packages/shared/src/sample-data/customers.ts`        |
| Shipments   | 22    | `packages/shared/src/sample-data/shipments.ts`        |
| Routes      | 5     | `packages/shared/src/sample-data/routes.ts`           |
| KPI snapshot| 1     | `packages/shared/src/sample-data/kpis.ts`             |

Operating date for all timestamps: **2026-06-08** (`SEED_OPERATING_DATE`). Erie observes EDT
in June, so all ISO timestamps use the `-04:00` offset.

## Geographic footprint

All deliveries originate at the **RoutePulse Erie Distribution Center** (`FLEET_HQ` in
`@routepulse/shared/constants`) at approximately `(42.1292, -80.0851)` near the Erie
waterfront. Customer coordinates are placed at plausible centroids for these neighborhoods:

| Zone             | Customers                                                                  |
| ---------------- | -------------------------------------------------------------------------- |
| Downtown / waterfront | Bayfront Medical Supply, Harbor Logistics, Edinboro Office Solutions  |
| Peninsula / west bay  | Presque Isle Pharmacy, Lakeview Clinic, Lakeshore Veterinary          |
| South Peach corridor  | Erie Dental Group, Millcreek Family Practice                          |
| East Erie / Wesleyville | Eastside Auto Parts, Northcoast Restaurant Supply                   |

## Drivers

| Name             | Vehicle   | Status     | On-time | Stops/hr |
| ---------------- | --------- | ---------- | ------- | -------- |
| Marcus Johnson   | Truck 04  | on_route   | 94.2 %  | 4.6      |
| Sarah Chen       | Truck 12  | on_route   | 95.8 %  | 4.9      |
| David Kim        | Truck 18  | on_route   | 91.4 %  | 4.1      |
| Elena Rodriguez  | Truck 21  | on_route   | 93.0 %  | 4.4      |
| James Carter     | Truck 27  | available  | 88.7 %  | 3.7      |

## Vehicles

| Label    | Type         | Make / Model           | Capacity (parcels / lb) | MPG |
| -------- | ------------ | ---------------------- | ----------------------- | --- |
| Truck 04 | Cargo van    | Ford Transit 250       | 80 / 3 500              | 18  |
| Truck 12 | Box truck    | Ford E-450 Box         | 140 / 7 500             | 11  |
| Truck 18 | Sprinter van | Mercedes-Benz Sprinter | 110 / 5 500             | 16  |
| Truck 21 | Box truck    | Isuzu NPR-HD           | 160 / 9 000             | 12  |
| Truck 27 | Cargo van    | Ford Transit Connect   | 55 / 1 500              | 22  |

## Routes

| Code     | Driver           | Vehicle  | Stops | Distance | Window         | Status      |
| -------- | ---------------- | -------- | ----- | -------- | -------------- | ----------- |
| ERP-104  | Marcus Johnson   | Truck 04 | 5     | 28.4 mi  | 07:45 → 12:35  | in_progress |
| ERP-112  | Sarah Chen       | Truck 12 | 4     | 22.1 mi  | 07:30 → 11:35  | in_progress |
| ERP-118  | David Kim        | Truck 18 | 5     | 34.2 mi  | 07:15 → 12:35  | in_progress |
| ERP-121  | Elena Rodriguez  | Truck 21 | 4     | 31.7 mi  | 07:30 → 12:35  | in_progress |
| ERP-127  | James Carter     | Truck 27 | 4     | 24.0 mi  | 08:15 → 12:45  | assigned    |

Each `RouteStop` references a `Shipment` by id, carries a planned `etaIso`, and for completed
stops, the `arrivedAtIso` / `completedAtIso` timestamps actually used to compute the on-time
KPI.

## Shipments

22 shipments numbered `RPL-2026-0001` … `RPL-2026-0022`. Each carries:

- `priority` — `standard` | `priority` | `express` | `critical`
- `riskLevel` — `low` | `moderate` | `elevated` | `high` (drives the dashboard's late-risk
  signal)
- `windowStart` / `windowEnd` — a 1–4 hour customer-acceptable arrival window
- `serviceTimeMinutes` — unload + signoff buffer (4–12 minutes)
- `deliveryNotes` — short, plain-language hints for the driver app

Distribution by priority: ~50% standard, ~30% priority, ~10% express, ~10% critical.
Distribution by risk: most low, two moderate-to-elevated, one high (a Schedule II
prescription drop with a hard 09:30 cutoff).

## KPI snapshot

`SAMPLE_KPI_SNAPSHOT` matches the case-study targets the dispatcher dashboard renders:

| Metric                       | Value     |
| ---------------------------- | --------- |
| Deliveries today             | 124       |
| On-time rate                 | 92.6 % (range 91–94 %) |
| Miles saved                  | 42.8 mi   |
| Fuel cost saved              | $68.40    |
| Late-risk reduction          | 22 %      |
| Driver efficiency            | 89.3 %    |
| Route efficiency             | 81.7 %    |
| Avg stops / driver-hour      | 4.1       |

The `deliveriesToday: 124` number is fleet-wide for the day — bigger than the 22 sample
shipments because the snapshot represents the whole operating day across many routes, not
just the in-progress demo set.

## Identifier scheme

Demo data uses **readable kebab-case identifiers** (`drv-marcus-johnson`, `cust-erie-dental`,
`rt-erp-104`) so cross-references stay obvious in JSON dumps. The type system treats both
demo slugs and production UUIDs as the same `UUID` string alias — see
`packages/shared/src/sample-data/ids.ts` for the registry.

## Why this dataset

- **Five drivers / five routes** is small enough to render every entity on a single dashboard
  view but large enough to make OR-Tools optimization (Phase 5) non-trivial.
- **Erie-specific addresses** lets the case study point to a real metro and give reviewers
  something to verify on a map.
- **A mix of priorities and risk levels** is what makes the "late-risk reduction" KPI
  meaningful — without urgency variance, the metric collapses to a constant.
- **One Schedule II prescription drop** gives us a believable "critical / high-risk" record
  to demo edge-case UI states.

## Next phases

- **Phase 1** — Generate `supabase/migrations/0001_initial.sql` from these types, then
  `supabase/seed/erie_pa.sql` from this data. The TypeScript values become Postgres rows.
- **Phase 3** — Web dashboard renders `SAMPLE_KPI_SNAPSHOT` until the API is wired.
- **Phase 5** — Optimization tests will use this dataset as a fixture to assert
  `milesSaved >= 42.8` after solving.
