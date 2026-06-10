import { Icon, type IconName } from './icons';

type DeltaTone = 'positive' | 'negative' | 'neutral';

const DELTA_TONES: Record<DeltaTone, string> = {
  positive: 'text-emerald-600',
  negative: 'text-red-600',
  neutral: 'text-slate-500',
};

function Sparkline({ points, className = 'text-slate-900' }: { points: number[]; className?: string }) {
  const min = Math.min(...points);
  const span = Math.max(...points) - min || 1;
  const d = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * 100;
      const y = 28 - ((p - min) / span) * 24;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 100 32" aria-hidden="true" className={`h-8 w-full ${className}`}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * KPI card: uppercase top-aligned label, display-weight tabular number,
 * delta/sparkline footer. `variant="warning"` renders the amber risk card.
 */
export function MetricCard({
  label,
  value,
  unit,
  icon,
  delta,
  deltaTone = 'neutral',
  sub,
  sparkline,
  variant = 'default',
}: {
  label: string;
  value: string;
  unit?: string;
  icon?: IconName;
  delta?: string;
  deltaTone?: DeltaTone;
  sub?: string;
  sparkline?: number[];
  variant?: 'default' | 'warning';
}) {
  const warning = variant === 'warning';
  return (
    <div
      className={`rounded-lg border p-4 shadow-card ${
        warning ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
            warning ? 'text-amber-700' : 'text-slate-500'
          }`}
        >
          {label}
        </span>
        {icon ? (
          <Icon name={icon} className={`h-4 w-4 ${warning ? 'text-amber-500' : 'text-slate-400'}`} />
        ) : null}
      </div>
      <div className="tnum mt-2 flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tracking-tight text-slate-900">{value}</span>
        {unit ? <span className="text-sm font-medium text-slate-500">{unit}</span> : null}
        {delta ? (
          <span className={`ml-1 text-xs font-semibold ${DELTA_TONES[deltaTone]}`}>{delta}</span>
        ) : null}
      </div>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
      {sparkline ? (
        <Sparkline points={sparkline} className={warning ? 'text-amber-500' : 'text-emerald-500'} />
      ) : null}
    </div>
  );
}
