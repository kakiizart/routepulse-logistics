import type { Metadata } from 'next';
import { FLEET_HQ } from '@routepulse/shared';
import { ActionBar } from '@/components/ActionBar';
import { Button } from '@/components/Button';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MapPlaceholder, MapZoomControls } from '@/components/MapPlaceholder';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { RouteCard } from '@/components/RouteCard';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { OPTIMIZATION } from '@/lib/demo-data';
import { loadFleetData } from '@/lib/live-data';

export const metadata: Metadata = { title: 'Route Optimization — RoutePulse' };

const SETUP_CONSTRAINTS = [
  'Respect time windows',
  'Balance workload',
  'Avoid overloaded vehicles',
  'Prioritize high-priority deliveries',
];

/** Mocked solver-result decorations by route code (real results arrive with OR-Tools). */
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
  const { liveRoutes, vehicles, kpis, live } = await loadFleetData();
  const kpi = kpis.values;

  // Optimization run numbers stay mocked until the OR-Tools task; savings KPIs
  // and fleet inputs come from the API when it is available.
  const o = {
    ...OPTIMIZATION,
    milesSaved: kpi.milesSaved,
    fuelSavedUsd: kpi.fuelCostSavedUsd,
    lateRiskReductionPct: kpi.lateRiskReductionPct,
    vehicles: vehicles.length,
    stops: kpi.deliveriesToday,
  };

  const constraintRows = liveRoutes.map((r) => {
    const extra = CONSTRAINT_EXTRAS[r.vehicle.label] ?? {
      loadPct: 75,
      shift: '8:00 – 17:00',
      status: 'On Route',
      tone: 'info' as BadgeTone,
    };
    return {
      truck: <span className="font-bold text-slate-900">{r.vehicle.label}</span>,
      driver: r.driver.fullName,
      capacity: `${r.vehicle.capacityWeightLb.toLocaleString('en-US')} lb`,
      load: <span className="font-semibold">{extra.loadPct}%</span>,
      shift: extra.shift,
      status: <StatusBadge tone={extra.tone}>{extra.status}</StatusBadge>,
    };
  });

  return (
    <>
      <PageHeader
        title="Route Optimization"
        description="Assign shipments to trucks using distance, capacity, traffic, and delivery time-window constraints."
      />

      <DataSourceNotice live={live} />

      <div className="grid gap-6 xl:grid-cols-[280px_1fr_300px]">
        {/* Setup rail */}
        <div className="space-y-6">
          <Panel
            title="Setup"
            icon={<Icon name="settings" className="h-5 w-5 text-slate-400" />}
            bodyClassName="p-5 space-y-4"
          >
            <div>
              <label htmlFor="depot" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Depot
              </label>
              <select
                id="depot"
                defaultValue={FLEET_HQ.name}
                className="w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option>{FLEET_HQ.name}</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="vehicles" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Vehicles
                </label>
                <input
                  id="vehicles"
                  type="number"
                  defaultValue={o.vehicles}
                  className="tnum w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label htmlFor="stops" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Stops
                </label>
                <input
                  id="stops"
                  type="number"
                  defaultValue={o.stops}
                  className="tnum w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
            <div>
              <label htmlFor="objective" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Optimization Objective
              </label>
              <select
                id="objective"
                defaultValue="Minimize distance"
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option>Minimize distance</option>
                <option>Minimize duration</option>
                <option>Balance workload</option>
              </select>
            </div>
            <fieldset className="space-y-2.5">
              <legend className="sr-only">Constraints</legend>
              {SETUP_CONSTRAINTS.map((c) => (
                <label key={c} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded-sm accent-navy-900" />
                  {c}
                </label>
              ))}
            </fieldset>
            <Button variant="primary" className="w-full">
              <Icon name="zap" className="h-4 w-4" />
              Run Optimization
            </Button>
          </Panel>

          {/* Solver status */}
          <section className="rounded-lg bg-navy-900 p-5 text-slate-300 shadow-card">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Solver Status
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ['Solver', 'Google OR-Tools'],
                ['Matrix', 'Generated'],
                ['Constraints', 'Applied'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <dt className="text-slate-400">{k}:</dt>
                  <dd className="font-medium text-white">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-navy-700 pt-2">
                <dt className="text-slate-400">Status:</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-white">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Completed
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Center column */}
        <div className="min-w-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Baseline vs Optimized
              </p>
              <p className="tnum mt-2 text-lg font-bold text-slate-900">
                {o.baselineMiles.toFixed(1)} <span aria-hidden>→</span>
                <span className="sr-only">down to</span> {o.optimizedMiles.toFixed(1)} mi
              </p>
              <p className="tnum mt-1 text-xs font-semibold text-emerald-600">
                ≈18% less distance
              </p>
            </div>
            <MetricCard label="Miles Saved" value={o.milesSaved.toFixed(1)} unit="mi" deltaTone="positive" />
            <MetricCard label="Fuel Saved" value={`$${o.fuelSavedUsd.toFixed(2)}`} sub="Daily estimate" />
            <MetricCard label="Time Saved" value={o.timeSaved} sub="Total fleet" />
            <MetricCard
              variant="warning"
              label="Late Risk"
              value={`${o.lateRiskReductionPct}%`}
              sub="Reduction vs yesterday"
              icon="trendDown"
            />
          </div>

          <Panel bodyClassName="p-3">
            <MapPlaceholder variant="dark" className="h-[330px]" legendTitle="Stop Status">
              <MapZoomControls />
            </MapPlaceholder>
          </Panel>

          <Panel
            title="Fleet Constraints"
            headerRight={
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Active constraints applied
              </span>
            }
            bodyClassName=""
          >
            <DataTable
              caption="Vehicle constraints used by the optimizer"
              columns={[
                { key: 'truck', header: 'Truck' },
                { key: 'driver', header: 'Driver' },
                { key: 'capacity', header: 'Capacity', align: 'right' },
                { key: 'load', header: 'Load', align: 'right' },
                { key: 'shift', header: 'Shift' },
                { key: 'status', header: 'Status' },
              ]}
              rows={constraintRows}
            />
          </Panel>
        </div>

        {/* Results rail */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Optimized Routes</h2>
            <Button size="sm" aria-label="Filter routes">
              <Icon name="filter" className="h-3.5 w-3.5" />
            </Button>
          </div>
          {liveRoutes.map((r) => {
            const result = RESULT_STATUS[r.code] ?? { status: 'Optimized', tone: 'success' as BadgeTone };
            return (
              <RouteCard
                key={r.code}
                code={r.code}
                driver={r.driver.fullName}
                vehicle={r.vehicle.label}
                stops={r.stopsTotal}
                miles={r.miles}
                efficiencyPct={r.efficiencyPct}
                status={result.status}
                statusTone={result.tone}
              />
            );
          })}
        </div>
      </div>

      <ActionBar
        left={
          <>
            <span className="shrink-0">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Estimated daily savings
              </span>
              <span className="tnum block text-lg font-bold text-emerald-600">
                ${o.estimatedDailySavingsUsd.toFixed(2)}
              </span>
            </span>
            <span className="hidden border-l border-slate-200 pl-3 text-sm text-slate-500 lg:block">
              Optimized result generated 2 minutes ago. All {o.stops} shipments successfully
              allocated to {o.vehicles} vehicles.
            </span>
          </>
        }
      >
        <Button>Save Optimization</Button>
        <Button>Review Routes</Button>
        <Button variant="primary">
          <Icon name="share" className="h-4 w-4" />
          Publish Routes to Drivers
        </Button>
      </ActionBar>
    </>
  );
}
