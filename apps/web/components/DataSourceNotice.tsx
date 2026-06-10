import { Icon } from '@/components/icons';

/**
 * Shown when a page is rendering bundled demo data because the FastAPI backend
 * could not be reached. Invisible when live data is flowing.
 */
export function DataSourceNotice({ live }: { live: boolean }) {
  if (live) return null;
  return (
    <div
      role="status"
      className="mb-5 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800"
    >
      <Icon name="info" className="h-4 w-4 shrink-0" />
      <span>
        <strong className="font-semibold">Live API unavailable</strong> — showing bundled demo
        data. Start the backend (<code className="font-mono text-xs">uvicorn app.main:app</code>)
        to see database-backed values.
      </span>
    </div>
  );
}
