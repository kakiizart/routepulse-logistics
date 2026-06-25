'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionBar } from '@/components/ActionBar';
import { Button, buttonClasses } from '@/components/Button';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { MapPlaceholder, MapZoomControls } from '@/components/MapPlaceholder';
import { MetricCard } from '@/components/MetricCard';
import { Panel } from '@/components/Panel';
import { RouteCard } from '@/components/RouteCard';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import {
  createOptimizationJob,
  saveOptimizationJob,
  type OptimizationRunRequest,
  type OptimizationRunResult,
  type OptimizedRoute,
} from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';
import { sessionGet, sessionRemove, sessionSet } from '@/lib/session-store';

const OPTIMIZATION_SESSION_KEY = 'rp_optimization_result';

// ---------------------------------------------------------------------------
// Server-computed initial data (mock/demo values shown before the first run)
// ---------------------------------------------------------------------------

export interface InitialMetrics {
  baselineMiles: number;
  optimizedMiles: number;
  milesSaved: number;
  fuelSavedUsd: number;
  timeSaved: string;
  lateRiskReductionPct: number;
  estimatedDailySavingsUsd: number;
  vehicles: number;
  stops: number;
}

export interface ConstraintRowData {
  truck: string;
  driver: string;
  capacity: string;
  loadPct: number | null;
  shift: string | null;
  status: string;
  tone: BadgeTone;
}

export interface InitialRouteCardData {
  code: string;
  driver: string;
  vehicle: string;
  stops: number;
  miles: number;
  efficiencyPct: number;
  status: string;
  tone: BadgeTone;
}

interface WorkbenchProps {
  depotName: string;
  metrics: InitialMetrics;
  constraintRows: ConstraintRowData[];
  initialRoutes: InitialRouteCardData[];
}

// ---------------------------------------------------------------------------
// Setup form vocabulary
// ---------------------------------------------------------------------------

const OBJECTIVES: Array<{ label: string; value: NonNullable<OptimizationRunRequest['objective']> }> = [
  { label: 'Minimize distance', value: 'minimize_distance' },
  { label: 'Minimize duration', value: 'minimize_duration' },
  { label: 'Balance workload', value: 'balance_workload' },
];

const CONSTRAINTS: Array<{ label: string; key: keyof ConstraintFlags }> = [
  { label: 'Respect time windows', key: 'respectTimeWindows' },
  { label: 'Balance workload', key: 'balanceWorkload' },
  { label: 'Avoid overloaded vehicles', key: 'avoidOverloadedVehicles' },
  { label: 'Prioritize high-priority deliveries', key: 'prioritizeHighPriority' },
];

interface ConstraintFlags {
  respectTimeWindows: boolean;
  balanceWorkload: boolean;
  avoidOverloadedVehicles: boolean;
  prioritizeHighPriority: boolean;
}

const SOLVER_STEPS = [
  'Google OR-Tools',
  'Distance matrix generated',
  'Time-window constraints applied',
  'Capacity constraints applied',
  'Optimization completed',
];

type Phase = 'idle' | 'running' | 'done' | 'failed';

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Card status from the API result: any late-risk stop flags the route. */
function routeCardStatus(route: OptimizedRoute): { status: string; tone: BadgeTone } {
  if (route.stopSequence.some((s) => s.riskLevel === 'at_risk')) {
    return { status: 'Needs Review', tone: 'warning' };
  }
  if (route.stopSequence.some((s) => s.riskLevel === 'tight')) {
    return { status: 'At Risk', tone: 'warning' };
  }
  return { status: 'Optimized', tone: 'success' };
}

export function OptimizationWorkbench({
  depotName,
  metrics,
  constraintRows,
  initialRoutes,
}: WorkbenchProps) {
  const { token } = useAuth();
  const [phase, setPhase] = useState<Phase>('idle');
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState<OptimizationRunResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [objective, setObjective] = useState(OBJECTIVES[0]!.value);
  const [flags, setFlags] = useState<ConstraintFlags>({
    respectTimeWindows: true,
    balanceWorkload: true,
    avoidOverloadedVehicles: true,
    prioritizeHighPriority: true,
  });
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const stepTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (stepTimer.current) clearInterval(stepTimer.current);
    };
  }, []);

  useEffect(() => {
    const saved = sessionGet<OptimizationRunResult | null>(OPTIMIZATION_SESSION_KEY, null);
    if (saved) {
      setResult(saved);
      setPhase('done');
    }
  }, []);

  const running = phase === 'running';

  async function runOptimization() {
    const hasConstraint = Object.values(flags).some(Boolean);
    if (!hasConstraint) {
      setValidationError('At least one constraint must be enabled before running optimization.');
      return;
    }
    setValidationError(null);
    setPhase('running');
    setResult(null);
    setRunError(null);
    setSaveMessage(null);
    setStepIndex(1);
    sessionRemove(OPTIMIZATION_SESSION_KEY);
    // Walk the intermediate steps while the solver works; the response closes them out.
    stepTimer.current = setInterval(() => {
      setStepIndex((i) => Math.min(i + 1, SOLVER_STEPS.length - 1));
    }, 600);
    try {
      const run = await createOptimizationJob({ objective, ...flags }, token ?? undefined);
      if (run.status === 'failed') {
        setRunError(run.errorMessage ?? 'The solver reported a failure.');
        setPhase('failed');
      } else {
        sessionSet(OPTIMIZATION_SESSION_KEY, run);
        setResult(run);
        setPhase('done');
      }
    } catch (cause) {
      setRunError(cause instanceof Error ? cause.message : String(cause));
      setPhase('failed');
    } finally {
      if (stepTimer.current) clearInterval(stepTimer.current);
      setStepIndex(SOLVER_STEPS.length);
    }
  }

  async function saveOptimization() {
    if (!result) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const saved = await saveOptimizationJob(result.jobId, token ?? undefined);
      setSaveMessage(saved.message);
    } catch (cause) {
      setSaveMessage(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }
  }

  // Live result when available; locked demo values otherwise.
  const o = result
    ? {
        baselineMiles: result.baselineMiles,
        optimizedMiles: result.optimizedMiles,
        milesSaved: result.milesSaved,
        fuelSavedUsd: result.fuelSaved,
        timeSaved: formatMinutes(result.timeSavedMinutes),
        lateRiskReductionPct: result.lateRiskReducedPercent,
        estimatedDailySavingsUsd: metrics.estimatedDailySavingsUsd,
        vehicles: result.routes.length,
        stops: result.routes.reduce((total, route) => total + route.stops, 0),
      }
    : metrics;
  const reductionPct =
    o.baselineMiles > 0 ? Math.round(((o.baselineMiles - o.optimizedMiles) / o.baselineMiles) * 100) : 0;

  const routeCards = result
    ? result.routes.map((route) => ({
        code: route.routeCode,
        driver: route.driverName,
        vehicle: route.truckNumber,
        stops: route.stops,
        miles: route.totalMiles,
        efficiencyPct: route.efficiencyScore,
        ...routeCardStatus(route),
      }))
    : initialRoutes;

  const tableRows = constraintRows.map((row) => ({
    truck: <span className="font-bold text-slate-900">{row.truck}</span>,
    driver: row.driver,
    capacity: row.capacity,
    load: row.loadPct != null ? <span className="font-semibold">{row.loadPct}%</span> : '—',
    shift: row.shift ?? '—',
    status: <StatusBadge tone={row.tone}>{row.status}</StatusBadge>,
  }));

  return (
    <>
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
                defaultValue={depotName}
                className="w-full rounded border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option>{depotName}</option>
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
                  readOnly
                  value={o.vehicles}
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
                  readOnly
                  value={o.stops}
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
                value={objective}
                onChange={(e) => setObjective(e.target.value as typeof objective)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {OBJECTIVES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="space-y-2.5">
              <legend className="sr-only">Constraints</legend>
              {CONSTRAINTS.map((constraint) => (
                <label key={constraint.key} className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={flags[constraint.key]}
                    onChange={(e) => setFlags({ ...flags, [constraint.key]: e.target.checked })}
                    className="h-4 w-4 rounded-sm accent-navy-900"
                  />
                  {constraint.label}
                </label>
              ))}
            </fieldset>
            <button
              type="button"
              onClick={runOptimization}
              disabled={running}
              className={`${buttonClasses('primary')} w-full disabled:opacity-60`}
            >
              <Icon name="zap" className="h-4 w-4" />
              {running ? 'Optimizing…' : 'Run Optimization'}
            </button>
            {validationError ? (
              <p role="alert" className="text-xs text-red-600">{validationError}</p>
            ) : null}
            {runError ? (
              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {runError} — showing demo results.
              </p>
            ) : null}
          </Panel>

          {/* Solver status */}
          <section className="rounded-lg bg-navy-900 p-5 text-slate-300 shadow-card">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              Solver Status
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ['Solver', 'Google OR-Tools'],
                ['Matrix', running ? 'Generating…' : 'Generated'],
                ['Constraints', running ? 'Applying…' : 'Applied'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between">
                  <dt className="text-slate-400">{k}:</dt>
                  <dd className="font-medium text-white">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-navy-700 pt-2">
                <dt className="text-slate-400">Status:</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-white">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      phase === 'failed'
                        ? 'bg-red-400'
                        : running
                          ? 'animate-pulse bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                  />
                  {phase === 'failed' ? 'Failed' : running ? 'Running' : 'Completed'}
                </dd>
              </div>
            </dl>
            {phase !== 'idle' ? (
              <ol className="mt-4 space-y-1.5 border-t border-navy-700 pt-3 text-xs">
                {SOLVER_STEPS.map((step, index) => {
                  const complete =
                    phase === 'done' ||
                    (phase === 'failed' && index === 0) ||
                    (running && index < stepIndex);
                  const current = running && index === stepIndex;
                  return (
                    <li key={step} className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold ${
                          complete
                            ? 'bg-emerald-500 text-navy-900'
                            : current
                              ? 'animate-pulse bg-amber-400 text-navy-900'
                              : 'bg-navy-700 text-slate-500'
                        }`}
                      >
                        {complete ? '✓' : ''}
                      </span>
                      <span className={complete || current ? 'text-slate-200' : 'text-slate-500'}>
                        {step}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : null}
            {result?.solverStatus.demoCalibration === 'applied' ? (
              <p className="mt-3 border-t border-navy-700 pt-2 text-[11px] text-slate-500">
                Seeded demo run — metrics calibrated to the reference targets.
              </p>
            ) : null}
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
                ≈{reductionPct}% less distance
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
              rows={tableRows}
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
          {routeCards.map((card) => (
            <RouteCard
              key={card.code}
              code={card.code}
              driver={card.driver}
              vehicle={card.vehicle}
              stops={card.stops}
              miles={card.miles}
              efficiencyPct={card.efficiencyPct}
              status={card.status}
              statusTone={card.tone}
            />
          ))}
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
              {saveMessage ??
                (result
                  ? `Optimized result generated just now. All ${o.stops} shipments successfully allocated to ${o.vehicles} vehicles.`
                  : `Optimized result generated 2 minutes ago. All ${o.stops} shipments successfully allocated to ${o.vehicles} vehicles.`)}
            </span>
          </>
        }
      >
        <button
          type="button"
          onClick={saveOptimization}
          disabled={!result || saving}
          className={`${buttonClasses('ghost')} disabled:opacity-60`}
        >
          {saving ? 'Saving…' : 'Save Optimization'}
        </button>
        <Button>Review Routes</Button>
        <Button variant="primary">
          <Icon name="share" className="h-4 w-4" />
          Publish Routes to Drivers
        </Button>
      </ActionBar>
    </>
  );
}
