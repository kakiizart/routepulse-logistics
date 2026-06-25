import type { Metadata } from 'next';
import { FLEET_HQ } from '@routepulse/shared';
import { PageHeader } from '@/components/PageHeader';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import {
  OptimizationWorkbench,
  type ConstraintRowData,
  type InitialRouteCardData,
} from '@/components/OptimizationWorkbench';
import { type BadgeTone } from '@/components/StatusBadge';
import { OPTIMIZATION } from '@/lib/demo-data';
import { loadFleetData } from '@/lib/live-data';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Route Optimization — RoutePulse' };

const LIVE_STATUS_TONE: Record<string, BadgeTone> = {
  'On Time': 'success',
  'At Risk': 'warning',
  'Delayed': 'danger',
  'Scheduled': 'neutral',
};

export default async function RouteOptimizationPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const { liveRoutes, vehicles, kpis, live } = await loadFleetData(session?.access_token);
  const kpi = kpis.values;

  // Pre-run metrics: savings KPIs and fleet inputs come from the API when it is
  // available; the rest is the locked demo state. A "Run Optimization" click in
  // the workbench replaces all of it with live OR-Tools results.
  const metrics = {
    ...OPTIMIZATION,
    milesSaved: kpi.milesSaved,
    fuelSavedUsd: kpi.fuelCostSavedUsd,
    lateRiskReductionPct: kpi.lateRiskReductionPct,
    vehicles: vehicles.length,
    stops: kpi.deliveriesToday,
  };

  const constraintRows: ConstraintRowData[] = liveRoutes.map((r) => ({
    truck: r.vehicle.label,
    driver: r.driver.fullName,
    capacity: `${r.vehicle.capacityWeightLb.toLocaleString('en-US')} lb`,
    loadPct: null,
    shift: null,
    status: r.status,
    tone: LIVE_STATUS_TONE[r.status] ?? 'neutral',
  }));

  const initialRoutes: InitialRouteCardData[] = liveRoutes.map((r) => ({
    code: r.code,
    driver: r.driver.fullName,
    vehicle: r.vehicle.label,
    stops: r.stopsTotal,
    miles: r.miles,
    efficiencyPct: r.efficiencyPct,
    status: 'Pending',
    tone: 'neutral' as BadgeTone,
  }));

  return (
    <>
      <PageHeader
        title="Route Optimization"
        description="Assign shipments to trucks using distance, capacity, traffic, and delivery time-window constraints."
      />

      <DataSourceNotice live={live} />

      <OptimizationWorkbench
        depotName={FLEET_HQ.name}
        metrics={metrics}
        constraintRows={constraintRows}
        initialRoutes={initialRoutes}
      />
    </>
  );
}
