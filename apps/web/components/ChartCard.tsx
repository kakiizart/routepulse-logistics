/** Card wrapper + static SVG chart placeholders (real charts come with the API phase). */
export function ChartCard({
  title,
  headerRight,
  children,
}: {
  title: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-card">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {headerRight}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function LineChartPlaceholder({
  points,
  yLabels,
  xLabels,
  label,
}: {
  /** Values normalized however the caller likes; rendered to fit. */
  points: number[];
  yLabels: string[];
  xLabels: string[];
  label: string;
}) {
  const min = Math.min(...points);
  const span = Math.max(...points) - min || 1;
  const coords = points.map((p, i) => ({
    x: 40 + (i / (points.length - 1)) * 540,
    y: 150 - ((p - min) / span) * 120,
  }));
  const path = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const first = coords[0]!;
  const last = coords[coords.length - 1]!;
  const area = `${path} L${last.x} 160 L${first.x} 160 Z`;

  return (
    <div aria-label={label}>
      <svg viewBox="0 0 600 185" aria-hidden="true" className="w-full">
        {yLabels.map((yl, i) => {
          const y = 30 + (i / (yLabels.length - 1)) * 120;
          return (
            <g key={yl}>
              <line x1="40" y1={y} x2="580" y2={y} stroke="#f1f5f9" strokeWidth="1" />
              <text x="34" y={y + 3} textAnchor="end" fontSize="9" fill="#94a3b8">
                {yl}
              </text>
            </g>
          );
        })}
        <path d={area} fill="#10b981" opacity="0.08" />
        <path d={path} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="2.5" fill="#10b981" />
        ))}
        {xLabels.map((xl, i) => (
          <text
            key={xl}
            x={40 + (i / (xLabels.length - 1)) * 540}
            y="178"
            textAnchor="middle"
            fontSize="9"
            fill="#94a3b8"
          >
            {xl}
          </text>
        ))}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            {xLabels.map((xl) => (
              <th key={xl} scope="col">{xl}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {points.map((p, i) => (
              <td key={i}>{p}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function BarChartPlaceholder({
  bars,
  label,
}: {
  bars: { label: string; value: number; highlight?: boolean }[];
  label: string;
}) {
  const max = Math.max(...bars.map((b) => b.value)) || 1;
  const bw = 560 / bars.length;

  return (
    <div aria-label={label}>
      <svg viewBox="0 0 600 185" aria-hidden="true" className="w-full">
        {bars.map((b, i) => {
          const h = (b.value / max) * 130;
          const x = 30 + i * bw + bw * 0.18;
          return (
            <g key={b.label}>
              {b.highlight ? (
                <text x={x + bw * 0.32} y={152 - h - 8} textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                  {b.value}
                </text>
              ) : null}
              <rect
                x={x}
                y={152 - h}
                width={bw * 0.64}
                height={h}
                rx="4"
                fill={b.highlight ? '#10b981' : '#e2e8f0'}
              />
              <text x={x + bw * 0.32} y="172" textAnchor="middle" fontSize="9" fill="#94a3b8">
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((b) => (
            <tr key={b.label}>
              <td>{b.label}</td>
              <td>{b.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
