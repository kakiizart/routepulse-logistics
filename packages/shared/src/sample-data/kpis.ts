import type { KpiSnapshot } from '../kpis';
import { SEED_OPERATING_DATE } from './ids';

/**
 * Headline KPIs the dispatcher dashboard renders for the demo date. Mirrors
 * services/api/app/db/fixtures/kpis.py:
 *  - 22 deliveries today (the 22 sample shipments)
 *  - 91–94% on-time rate (point value: 92.6%)
 *  - 52.7 miles saved vs. naive routing, $84.32 fuel (52.7 mi × $1.60/mi) and a
 *    35% late-risk estimate: the optimizer's own output for the sample day
 */
export const SAMPLE_KPI_SNAPSHOT: KpiSnapshot = {
  generatedAt: `${SEED_OPERATING_DATE}T07:00:00-04:00`,
  values: {
    deliveriesToday: 22,
    onTimeDeliveryPct: 92.6,
    milesSaved: 52.7,
    fuelCostSavedUsd: 84.32,
    lateRiskReductionPct: 35,
    driverEfficiencyPct: 89.3,
    routeEfficiencyPct: 81.7,
    avgStopsPerHour: 4.1,
  },
  ranges: {
    onTimeDeliveryPct: '91–94%',
  },
};
