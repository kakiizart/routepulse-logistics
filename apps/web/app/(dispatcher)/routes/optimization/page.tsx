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

/** Mocked solver-result decorations by route code (pre-run fallback state). */
const RESULT_STATUS: Record<string, { status: string; tone: BadgeTone }> = {
  'ERP-104': { status: 'Optimized', tone: 'success' },
  'ERP-112': { status: 'At Risk', tone: 'warning' },
  'ERP-118': { status: 'Ready to Publish', tone: 'info' },
  'ERP-121': { status: 'Needs Review', tone: 'warning' },
};

/** Load factors + shifts by truck label (not modeled by the API yet). */
const CONSTRAINT_EXTRAS: Record<string, { loadPct: number; shift: string; status: string; tone: BadgeTone }> = {
  'Truck 04': { loadPct: 88, shift: '8:00 – 17:00', status: 'Available', tone: 'success' },
  'Truck 12': { loadPct: 76, shift: '7:30 – 16:30', status: 'On Route', tone: 'info' },
  'Truck 18': { loadPct: 64, shift: '7:15 – 16:15', status: 'On Route', tone: 'info' },
  'Truck 21': { loadPct: 91, shift: '7:30 – 16:30', status: 'On Route', tone: 'info' },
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

  const constraintRows: ConstraintRowData[] = liveRoutes.map((r) => {
    const extra = CONSTRAINT_EXTRAS[r.vehicle.label] ?? {
      loadPct: 75,
      shift: '8:00 – 17:00',
      status: 'On Route',
      tone: 'info' as BadgeTone,
    };
    return {
      truck: r.vehicle.label,
      driver: r.driver.fullName,
      capacity: `${r.vehicle.capacityWeightLb.toLocaleString('en-US')} lb`,
      ...extra,
    };
  });

  const initialRoutes: InitialRouteCardData[] = liveRoutes.map((r) => {
    const result = RESULT_STATUS[r.code] ?? { status: 'Optimized', tone: 'success' as BadgeTone };
    return {
      code: r.code,
      driver: r.driver.fullName,
      vehicle: r.vehicle.label,
      stops: r.stopsTotal,
      miles: r.miles,
      efficiencyPct: r.efficiencyPct,
      ...result,
    };
  });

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
