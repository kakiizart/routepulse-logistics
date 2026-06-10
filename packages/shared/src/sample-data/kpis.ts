import type { KpiSnapshot } from '../kpis';
import { SEED_OPERATING_DATE } from './ids';

/**
 * Headline KPIs the dispatcher dashboard renders for the demo date.
 * Values match the case-study targets:
 *  - 124 deliveries today
 *  - 91–94% on-time rate (point value: 92.6%)
 *  - 42.8 miles saved vs. naive routing
 *  - $68.40 fuel cost saved (≈ 42.8 mi × FUEL_COST_USD_PER_MILE of $1.60/mi, as reported by the optimizer)
 *  - 22% late-risk reduction vs. yesterday
 */
export const SAMPLE_KPI_SNAPSHOT: KpiSnapshot = {
  generatedAt: `${SEED_OPERATING_DATE}T07:00:00-04:00`,
  values: {
    deliveriesToday: 124,
    onTimeDeliveryPct: 92.6,
    milesSaved: 42.8,
    fuelCostSavedUsd: 68.4,
    lateRiskReductionPct: 22,
    driverEfficiencyPct: 89.3,
    routeEfficiencyPct: 81.7,
    avgStopsPerHour: 4.1,
  },
  ranges: {
    onTimeDeliveryPct: '91–94%',
  },
};
