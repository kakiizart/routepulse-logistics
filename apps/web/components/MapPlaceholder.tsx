import { Icon } from './icons';

export interface MapLegendItem {
  label: string;
  colorClass: string; // tailwind bg-* class for the dot
}

export const ROUTE_STATUS_LEGEND: MapLegendItem[] = [
  { label: 'On Time', colorClass: 'bg-emerald-500' },
  { label: 'At Risk', colorClass: 'bg-amber-500' },
  { label: 'Delayed', colorClass: 'bg-red-500' },
  { label: 'Completed', colorClass: 'bg-slate-400' },
];

interface Truck {
  x: number;
  y: number;
  label: string;
  color: string;
}

interface Stop {
  x: number;
  y: number;
  n?: number;
  done?: boolean;
  risk?: boolean;
}

const TRUCKS: Truck[] = [
  { x: 250, y: 210, label: 'Truck 04', color: '#10b981' },
  { x: 470, y: 300, label: 'Truck 12', color: '#f59e0b' },
  { x: 600, y: 150, label: 'Truck 18', color: '#3b82f6' },
  { x: 150, y: 320, label: 'Truck 21', color: '#ef4444' },
];

const STOPS: Stop[] = [
  { x: 320, y: 160, n: 1, done: true },
  { x: 420, y: 130, n: 2, done: true },
  { x: 520, y: 190, n: 3 },
  { x: 660, y: 230, n: 4 },
  { x: 360, y: 330, n: 5, risk: true },
  { x: 220, y: 270, n: 6 },
];

/**
 * Static SVG stand-in for the Mapbox canvas (no backend yet): stylized Erie
 * street grid, Presque Isle Bay, route polylines, truck/stop/depot markers.
 * Real map integration replaces this in a later phase.
 */
export function MapPlaceholder({
  variant = 'light',
  className = 'h-[380px]',
  legend = ROUTE_STATUS_LEGEND,
  legendTitle = 'Route Status',
  children,
}: {
  variant?: 'light' | 'dark';
  className?: string;
  legend?: MapLegendItem[] | null;
  legendTitle?: string;
  /** Extra overlays (segmented controls, zoom buttons) positioned by the caller. */
  children?: React.ReactNode;
}) {
  const dark = variant === 'dark';
  const bg = dark ? '#1c2740' : '#eef2f7';
  const road = dark ? '#2a3754' : '#ffffff';
  const roadMinor = dark ? '#243049' : '#e2e8f0';
  const water = dark ? '#16213a' : '#dbeafe';
  const labelFill = dark ? '#64748b' : '#94a3b8';

  return (
    <div className={`relative w-full overflow-hidden rounded-lg ${className}`} role="img" aria-label="Map of active delivery routes around Erie, Pennsylvania">
      <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <rect width="800" height="420" fill={bg} />

        {/* Presque Isle Bay */}
        <path d="M0 0h800v54c-140 26-330 38-470 24C190 64 80 70 0 56V0z" fill={water} />
        <text x="70" y="38" fontSize="11" letterSpacing="2" fill={labelFill} fontWeight="600">
          PRESQUE ISLE BAY
        </text>

        {/* minor street grid */}
        {[120, 180, 240, 300, 360].map((y) => (
          <line key={y} x1="0" y1={y} x2="800" y2={y} stroke={roadMinor} strokeWidth="2" />
        ))}
        {[100, 200, 300, 400, 500, 600, 700].map((x) => (
          <line key={x} x1={x} y1="60" x2={x} y2="420" stroke={roadMinor} strokeWidth="2" />
        ))}

        {/* arterial roads + I-90 diagonal */}
        <line x1="0" y1="150" x2="800" y2="150" stroke={road} strokeWidth="6" />
        <line x1="380" y1="60" x2="380" y2="420" stroke={road} strokeWidth="6" />
        <path d="M0 400 L800 250" stroke={road} strokeWidth="8" fill="none" />
        <text x="600" y="292" fontSize="10" fill={labelFill} transform="rotate(-10 600 292)">
          Interstate 90
        </text>

        {/* route polylines */}
        <path d="M380 110 L320 160 L420 130 L520 190 L660 230" stroke="#10b981" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M380 110 L470 300 L360 330" stroke="#f59e0b" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M380 110 L600 150 L700 120" stroke="#3b82f6" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M380 110 L220 270 L150 320" stroke="#ef4444" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* completed segment */}
        <path d="M380 110 L300 90 L200 120" stroke={dark ? '#475569' : '#94a3b8'} strokeWidth="3.5" strokeDasharray="2 7" fill="none" strokeLinecap="round" />

        {/* numbered + completed stops */}
        {STOPS.map((s) => (
          <g key={`${s.x}-${s.y}`}>
            <circle
              cx={s.x}
              cy={s.y}
              r="11"
              fill={s.done ? '#10b981' : s.risk ? '#f59e0b' : dark ? '#1c2740' : '#ffffff'}
              stroke={s.done ? '#10b981' : s.risk ? '#f59e0b' : '#64748b'}
              strokeWidth="2"
            />
            {s.done ? (
              <path
                d={`M${s.x - 4.5} ${s.y} l3 3.5 l6 -7`}
                stroke="#fff"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <text x={s.x} y={s.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill={s.risk ? '#ffffff' : dark ? '#cbd5e1' : '#334155'}>
                {s.n}
              </text>
            )}
          </g>
        ))}

        {/* trucks */}
        {TRUCKS.map((t) => (
          <g key={t.label}>
            <rect x={t.x - 13} y={t.y - 13} width="26" height="26" rx="7" fill={t.color} />
            <path
              d={`M${t.x - 6} ${t.y - 3}h7v6h-7zM${t.x + 1} ${t.y - 1}h3l2 2v2h-5z`}
              fill="#fff"
            />
            <rect x={t.x - 26} y={t.y + 16} width="52" height="15" rx="3" fill="#131b2e" />
            <text x={t.x} y={t.y + 27} textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" letterSpacing="0.5">
              {t.label.toUpperCase()}
            </text>
          </g>
        ))}

        {/* depot */}
        <g>
          <rect x="362" y="92" width="36" height="36" rx="9" fill="#131b2e" />
          <path d="M372 116v-9l8-6 8 6v9h-6v-6h-4v6z" fill="#fff" />
          <rect x="306" y="132" width="148" height="18" rx="4" fill={dark ? '#0d1322' : '#ffffff'} stroke={dark ? '#2a3754' : '#e2e8f0'} />
          <text x="380" y="145" textAnchor="middle" fontSize="10" fontWeight="600" fill={dark ? '#e2e8f0' : '#334155'}>
            Erie Distribution Center
          </text>
        </g>
      </svg>

      {legend ? (
        <div
          className={`absolute bottom-3 right-3 rounded-md border px-3 py-2 shadow-overlay ${
            dark ? 'border-navy-700 bg-navy-900/90 text-slate-200' : 'border-slate-200 bg-white/95 text-slate-700'
          }`}
        >
          <p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            {legendTitle}
          </p>
          <ul className="space-y-1">
            {legend.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-xs font-medium">
                <span className={`h-2 w-2 rounded-full ${item.colorClass}`} />
                {item.label}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {children}
    </div>
  );
}

/** Floating zoom controls for map panels. */
export function MapZoomControls({ className = 'absolute right-3 top-3' }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <button type="button" aria-label="Zoom in" className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 shadow-card hover:bg-slate-50">
        <Icon name="plus" className="h-4 w-4" />
      </button>
      <button type="button" aria-label="Zoom out" className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 shadow-card hover:bg-slate-50">
        <Icon name="minus" className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Static segmented control (e.g. Street | Satellite | Hybrid). */
export function SegmentedControl({ options, active, className = '' }: { options: string[]; active: string; className?: string }) {
  return (
    <div className={`inline-flex rounded-md border border-slate-200 bg-white p-0.5 shadow-card ${className}`} role="group" aria-label="Map view options">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={opt === active}
          className={`rounded px-3 py-1 text-xs font-semibold ${
            opt === active ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
