/**
 * KPI keys the dashboard surfaces. Values are computed server-side in later phases.
 */
export const KPI_KEYS = [
  'milesSaved',
  'fuelCostSavedUsd',
  'onTimeDeliveryPct',
  'lateDeliveryRiskPct',
  'driverEfficiencyPct',
  'routeEfficiencyPct',
] as const;

export type KpiKey = (typeof KPI_KEYS)[number];

export interface KpiSnapshot {
  generatedAt: string;
  values: Record<KpiKey, number>;
}
