'use client';

import { useEffect, useState } from 'react';
import { BarChartPlaceholder, ChartCard, LineChartPlaceholder } from '@/components/ChartCard';
import { getTimeSeries, type TimeSeriesResponse } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';

// ---------------------------------------------------------------------------
// Fallback data — matches the original hardcoded arrays exactly
// ---------------------------------------------------------------------------

const FALLBACK_ON_TIME: TimeSeriesResponse = {
  metric: 'on_time_rate',
  labels: ['May 11', 'May 18', 'May 25', 'Jun 1', 'Jun 8'],
  values: [91.2, 92.4, 93.1, 94.0, 92.1, 95.6, 96.4, 93.8],
  unit: '%',
};

const FALLBACK_MILES: TimeSeriesResponse = {
  metric: 'miles_saved',
  labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
  values: [268, 312, 420, 284],
  unit: 'mi',
};

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------

function ChartSkeleton({ wide }: { wide?: boolean }) {
  return (
    <section
      className={`rounded-lg border border-slate-200 bg-white shadow-card ${wide ? 'xl:col-span-1' : ''}`}
      aria-busy="true"
      aria-label="Loading chart"
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <div className="h-3.5 w-36 animate-pulse rounded bg-slate-200" />
      </header>
      <div className="p-5">
        <div className="mb-3 h-3.5 w-20 animate-pulse rounded bg-slate-200" />
        <div className="h-[185px] animate-pulse rounded-md bg-slate-100" />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function AnalyticsTimeSeriesCharts() {
  const { token } = useAuth();
  const [onTime, setOnTime] = useState<TimeSeriesResponse | null>(null);
  const [miles, setMiles] = useState<TimeSeriesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [ot, ms] = await Promise.all([
          getTimeSeries('on_time_rate', 8, token ?? undefined),
          getTimeSeries('miles_saved', 8, token ?? undefined),
        ]);
        if (!cancelled) {
          setOnTime(ot);
          setMiles(ms);
        }
      } catch {
        if (!cancelled) {
          setOnTime(FALLBACK_ON_TIME);
          setMiles(FALLBACK_MILES);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
    );
  }

  const ot = onTime ?? FALLBACK_ON_TIME;
  const ms = miles ?? FALLBACK_MILES;

  // For the bar chart: highlight the week with the highest miles saved
  const maxMiles = Math.max(...ms.values);
  const msBars = ms.labels.map((label, i) => ({
    label,
    value: Math.round(ms.values[i] ?? 0),
    highlight: ms.values[i] === maxMiles,
  }));

  // For the line chart: subsample x-axis labels so they don't overlap
  const xStep = Math.ceil(ot.labels.length / 5);
  const xLabels = ot.labels.filter((_, i) => i % xStep === 0 || i === ot.labels.length - 1);

  const totalMiles = ms.values.reduce((s, v) => s + v, 0);
  const fuelSaved = Math.round(totalMiles * 1.7); // ~$1.70 / mi saved heuristic

  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-[3fr_2fr]">
      <ChartCard
        title="On-Time Delivery Rate"
        headerRight={
          <div className="flex rounded-md border border-slate-200 p-0.5" role="group" aria-label="Chart granularity">
            {['Daily', 'Weekly', 'Monthly'].map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={g === 'Daily'}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${
                  g === 'Daily' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        }
      >
        <p className="mb-3">
          <span className="block text-xs text-slate-500">Current Avg</span>
          <span className="tnum text-xl font-bold text-slate-900">
            {(ot.values.reduce((s, v) => s + v, 0) / ot.values.length).toFixed(1)}%
          </span>
        </p>
        <LineChartPlaceholder
          label={`On-time delivery rate over the last ${ot.values.length} weeks`}
          points={ot.values}
          yLabels={['100%', '95%', '90%', '85%']}
          xLabels={xLabels}
        />
      </ChartCard>

      <ChartCard title="Miles Saved by Week">
        <div className="mb-3 flex items-baseline justify-between">
          <p>
            <span className="block text-xs text-slate-500">Total Saved</span>
            <span className="tnum text-xl font-bold text-slate-900">
              {Math.round(totalMiles).toLocaleString()} mi
            </span>
          </p>
          <p className="text-right">
            <span className="block text-xs text-slate-500">Fuel Savings</span>
            <span className="tnum text-xl font-bold text-emerald-600">${fuelSaved.toLocaleString()}</span>
          </p>
        </div>
        <BarChartPlaceholder
          label={`Miles saved per week over the last ${ms.values.length} weeks`}
          bars={msBars}
        />
      </ChartCard>
    </div>
  );
}
