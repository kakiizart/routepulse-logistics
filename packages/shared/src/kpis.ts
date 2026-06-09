import type { ISODateString } from './types';

/**
 * KPI keys surfaced on the dispatcher dashboard. Values are computed server-side from
 * `routes`, `route_stops`, and `deliveries` data; see `docs/optimization.md` for the
 * derivations of `milesSaved` and `fuelCostSavedUsd`.
 */
export const KPI_KEYS = [
  'deliveriesToday',
  'onTimeDeliveryPct',
  'milesSaved',
  'fuelCostSavedUsd',
  'lateRiskReductionPct',
  'driverEfficiencyPct',
  'routeEfficiencyPct',
  'avgStopsPerHour',
] as const;

export type KpiKey = (typeof KPI_KEYS)[number];

export type KpiUnit = 'count' | 'percent' | 'miles' | 'usd' | 'rate';

export interface KpiMetric {
  key: KpiKey;
  label: string;
  unit: KpiUnit;
  description: string;
}

export const KPI_METRICS: Record<KpiKey, KpiMetric> = {
  deliveriesToday: {
    key: 'deliveriesToday',
    label: 'Deliveries today',
    unit: 'count',
    description: 'Stops scheduled across all active routes for the current operating day.',
  },
  onTimeDeliveryPct: {
    key: 'onTimeDeliveryPct',
    label: 'On-time rate',
    unit: 'percent',
    description:
      'Share of completed stops whose arrival fell inside the customer time window. Rolling for the day.',
  },
  milesSaved: {
    key: 'milesSaved',
    label: 'Miles saved',
    unit: 'miles',
    description:
      'Optimized total mileage subtracted from a naive nearest-neighbour baseline across the same shipments.',
  },
  fuelCostSavedUsd: {
    key: 'fuelCostSavedUsd',
    label: 'Fuel cost saved',
    unit: 'usd',
    description: '`milesSaved` × `FUEL_COST_USD_PER_MILE` (see `constants.ts`).',
  },
  lateRiskReductionPct: {
    key: 'lateRiskReductionPct',
    label: 'Late-risk reduction',
    unit: 'percent',
    description:
      'Drop in projected late-delivery probability vs. yesterday, weighted by shipment priority.',
  },
  driverEfficiencyPct: {
    key: 'driverEfficiencyPct',
    label: 'Driver efficiency',
    unit: 'percent',
    description:
      'Stops completed ÷ stops planned across all active drivers (productivity vs. plan).',
  },
  routeEfficiencyPct: {
    key: 'routeEfficiencyPct',
    label: 'Route efficiency',
    unit: 'percent',
    description: 'Optimized mileage ÷ naive baseline mileage (lower is better).',
  },
  avgStopsPerHour: {
    key: 'avgStopsPerHour',
    label: 'Stops per hour',
    unit: 'rate',
    description: 'Fleet-wide completed stops per active driver-hour.',
  },
};

export interface KpiSnapshot {
  generatedAt: ISODateString;
  values: Record<KpiKey, number>;
  /** Optional human-friendly range string (e.g. "91–94%") for headline numbers. */
  ranges?: Partial<Record<KpiKey, string>>;
}
