/** Status legend overlay for the live Mapbox map (mirrors the placeholder's). */

const ITEMS = [
  { label: 'On Time', color: '#10b981' },
  { label: 'At Risk', color: '#f59e0b' },
  { label: 'Delayed', color: '#ef4444' },
  { label: 'Unavailable', color: '#94a3b8' },
];

export function MapLegend({ className = 'absolute bottom-3 left-3' }: { className?: string }) {
  return (
    <div className={`${className} rounded-md bg-white/95 px-3 py-2 shadow-card`}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
        Route Status
      </p>
      <ul className="mt-1.5 space-y-1">
        {ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
            <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
