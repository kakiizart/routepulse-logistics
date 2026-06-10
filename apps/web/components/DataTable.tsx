export interface Column {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

/**
 * Dense, zebra-stripeless data table: uppercase label headers, 1px slate row
 * borders, slate-50 hover (per Kinetic Precision).
 */
export function DataTable({
  columns,
  rows,
  caption,
}: {
  columns: Column[];
  rows: Record<string, React.ReactNode>[];
  /** Screen-reader caption for accessibility. */
  caption: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={`px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500 ${ALIGN[col.align ?? 'left']} ${col.className ?? ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`tnum px-4 py-3 text-slate-700 ${ALIGN[col.align ?? 'left']} ${col.className ?? ''}`}
                >
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
