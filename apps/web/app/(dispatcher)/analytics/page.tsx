import type { Metadata } from 'next';
import { ActionBar } from '@/components/ActionBar';
import { Button } from '@/components/Button';
import { BarChartPlaceholder, ChartCard, LineChartPlaceholder } from '@/components/ChartCard';
import { DataTable } from '@/components/DataTable';
import { Icon } from '@/components/icons';
import { InsightCard } from '@/components/InsightCard';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { StatusBadge, type BadgeTone } from '@/components/StatusBadge';
import { DataSourceNotice } from '@/components/DataSourceNotice';
import { loadFleetData } from '@/lib/live-data';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'KPI Analytics — RoutePulse' };

/**
 * 30-day presentational extras by leaderboard rank (the API exposes per-driver
 * rolling on-time rate; routes/miles/score aggregates arrive in a later phase).
 */
const LEADERBOARD_EXTRAS: {
  routes: number;
  milesSaved: number;
  score: number;
  status: string;
  scoreTone: BadgeTone;
  statusDot: string;
}[] = [
  { routes: 42, milesSaved: 284, score: 94, status: 'Excellent', scoreTone: 'info', statusDot: 'bg-emerald-500' },
  { routes: 39, milesSaved: 251, score: 91, status: 'Strong', scoreTone: 'info', statusDot: 'bg-emerald-500' },
  { routes: 35, milesSaved: 198, score: 88, status: 'On Track', scoreTone: 'neutral', statusDot: 'bg-blue-500' },
  { routes: 37, milesSaved: 176, score: 84, status: 'Watch', scoreTone: 'warning', statusDot: 'bg-amber-500' },
  { routes: 31, milesSaved: 142, score: 81, status: 'Needs Review', scoreTone: 'danger', statusDot: 'bg-red-500' },
];

/** Planned mileage + late-stop extras by route code (baseline not in the Route API yet). */
const ROUTE_EXTRAS: Record<string, { date: string; planned: number; late: number }> = {
  'ERP-104': { date: 'Jun 8', planned: 46.4, late: 0 },
  'ERP-112': { date: 'Jun 8', planned: 68.5, late: 1 },
  'ERP-118': { date: 'Jun 7', planned: 26.9, late: 0 },
  'ERP-121': { date: 'Jun 7', planned: 58.4, late: 2 },
};

const LATE_COLOR = (n: number) => (n === 0 ? 'text-emerald-600' : n === 1 ? 'text-amber-600' : 'text-red-600');

export default async function AnalyticsPage() {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;
  const { liveRoutes, drivers, kpis, live } = await loadFleetData(session?.access_token);
  const kpi = kpis.values;

  const ranked = [...drivers].sort((a, b) => b.onTimeRatePct - a.onTimeRatePct);
  const leaderboardRows = ranked.map((driver, i) => {
    const extra = LEADERBOARD_EXTRAS[Math.min(i, LEADERBOARD_EXTRAS.length - 1)]!;
    return {
      rank: <span className="font-bold text-slate-900">#{i + 1}</span>,
      driver: <span className="font-semibold text-slate-900">{driver.fullName}</span>,
      score: <StatusBadge tone={extra.scoreTone}>{extra.score}</StatusBadge>,
      routes: extra.routes,
      onTime: `${Math.round(driver.onTimeRatePct)}%`,
      miles: `${extra.milesSaved} mi`,
      status: (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-700">
          <span className={`h-1.5 w-1.5 rounded-full ${extra.statusDot}`} />
          {extra.status}
        </span>
      ),
    };
  });

  const performanceRows = liveRoutes.map((r) => {
    const extra = ROUTE_EXTRAS[r.code];
    return {
      code: <span className="font-bold text-slate-900">{r.code}</span>,
      date: extra?.date ?? 'Jun 8',
      driver: r.driver.fullName,
      miles: (
        <span>
          {extra ? <s className="text-slate-400">{extra.planned.toFixed(1)}</s> : null}{' '}
          <span className="font-semibold text-emerald-600">{r.miles.toFixed(1)}</span>
        </span>
      ),
      stops: r.stopsTotal,
      late: <span className={`font-semibold ${LATE_COLOR(extra?.late ?? 0)}`}>{extra?.late ?? 0}</span>,
      efficiency: `${r.efficiencyPct}%`,
    };
  });

  return (
    <>
      <PageHeader
        title="Fleet Performance Analytics"
        description="Measure route efficiency, fuel savings, delivery reliability, and driver performance across fleet operations."
        actions={
          <Button>
            <Icon name="calendar" className="h-4 w-4" />
            Last 30 Days
            <Icon name="chevronRight" className="h-3.5 w-3.5 rotate-90" />
          </Button>
        }
      />

      <DataSourceNotice live={live} />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Total Deliveries" value="2,486" icon="truck" delta="+5.2%" deltaTone="positive" sub="vs last week" />
        <MetricCard label="On-Time Rate" value="93.2%" icon="clock" delta="+1.4%" deltaTone="positive" sub="vs last week" />
        <MetricCard label="Avg Route Efficiency" value="87%" icon="route" delta="+3.8%" deltaTone="positive" sub="vs last month" />
        <MetricCard label="Miles Saved" value="1,284" unit="mi" icon="trendUp" delta="+12.1%" deltaTone="positive" sub="vs last month" />
        <MetricCard label="Fuel Cost Saved" value="$2,186" icon="fuel" delta="+9.6%" deltaTone="positive" sub="vs last month" />
        <MetricCard
          variant="warning"
          label="Late Risk Reduced"
          value={`${kpi.lateRiskReductionPct}%`}
          icon="trendDown"
          delta="−8.4%"
          deltaTone="positive"
          sub="late-risk alerts"
        />
      </div>

      {/* Charts */}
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
            <span className="tnum text-xl font-bold text-slate-900">93.2%</span>
          </p>
          <LineChartPlaceholder
            label="On-time delivery rate over the last 30 days, averaging 93.2 percent"
            points={[91.2, 92.4, 93.1, 94.0, 92.1, 95.6, 96.4, 93.8, 92.9, 94.6]}
            yLabels={['100%', '95%', '90%', '85%']}
            xLabels={['May 11', 'May 18', 'May 25', 'Jun 1', 'Jun 8']}
          />
        </ChartCard>

        <ChartCard title="Miles Saved by Week">
          <div className="mb-3 flex items-baseline justify-between">
            <p>
              <span className="block text-xs text-slate-500">Total Saved</span>
              <span className="tnum text-xl font-bold text-slate-900">1,284 mi</span>
            </p>
            <p className="text-right">
              <span className="block text-xs text-slate-500">Fuel Savings</span>
              <span className="tnum text-xl font-bold text-emerald-600">$2,186</span>
            </p>
          </div>
          <BarChartPlaceholder
            label="Miles saved per week over the last four weeks"
            bars={[
              { label: 'Week 1', value: 268 },
              { label: 'Week 2', value: 312 },
              { label: 'Week 3', value: 420, highlight: true },
              { label: 'Week 4', value: 284 },
            ]}
          />
        </ChartCard>
      </div>

      {/* Tables */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel
          title="Driver Efficiency Leaderboard"
          headerRight={
            <button type="button" className="text-sm font-semibold text-slate-500 hover:text-slate-900">
              View All
            </button>
          }
          bodyClassName=""
        >
          <DataTable
            caption="Driver efficiency leaderboard for the last 30 days"
            columns={[
              { key: 'rank', header: 'Rank' },
              { key: 'driver', header: 'Driver' },
              { key: 'score', header: 'Score' },
              { key: 'routes', header: 'Routes', align: 'right' },
              { key: 'onTime', header: 'On-Time', align: 'right' },
              { key: 'miles', header: 'Miles Saved', align: 'right' },
              { key: 'status', header: 'Status' },
            ]}
            rows={leaderboardRows}
          />
        </Panel>

        <Panel
          title="Route Performance"
          headerRight={
            <Button size="sm">
              <Icon name="filter" className="h-3.5 w-3.5" />
              Filter
            </Button>
          }
          bodyClassName=""
        >
          <DataTable
            caption="Planned versus actual performance for recent routes"
            columns={[
              { key: 'code', header: 'Route ID' },
              { key: 'date', header: 'Date' },
              { key: 'driver', header: 'Driver' },
              { key: 'miles', header: 'Planned / Actual (mi)', align: 'right' },
              { key: 'stops', header: 'Stops', align: 'right' },
              { key: 'late', header: 'Late Stops', align: 'right' },
              { key: 'efficiency', header: 'Efficiency', align: 'right' },
            ]}
            rows={performanceRows}
          />
        </Panel>
      </div>

      {/* Insights */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InsightCard tone="info" icon="star" title="Best Performing Route">
          <strong>ERP-104</strong> saved 6.2 miles and completed all stops on time.
        </InsightCard>
        <InsightCard tone="danger" icon="alertTriangle" title="Most Common Delay Reason">
          <strong>Traffic congestion</strong> caused 41% of late-risk alerts this month.
        </InsightCard>
        <InsightCard tone="accent" icon="fuel" title="Highest Fuel Savings Day">
          <strong>May 28</strong> saved an estimated $312 in fuel costs.
        </InsightCard>
        <InsightCard tone="neutral" icon="lightbulb" title="Suggested Optimization">
          Rebalance downtown routes between <strong>Truck 12</strong> and <strong>Truck 21</strong>{' '}
          to reduce time-window risk.
        </InsightCard>
      </div>

      <ActionBar>
        <Button>
          <Icon name="download" className="h-4 w-4" />
          Export CSV
        </Button>
        <Button>
          <Icon name="file" className="h-4 w-4" />
          Generate Monthly Report
        </Button>
        <Button variant="primary">
          <Icon name="share" className="h-4 w-4" />
          Share with Operations Team
        </Button>
      </ActionBar>
    </>
  );
}
