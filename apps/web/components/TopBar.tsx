import { SEED_OPERATING_DATE } from '@routepulse/shared';
import { Icon } from './icons';

const OPERATING_DATE = new Date(`${SEED_OPERATING_DATE}T12:00:00`).toLocaleDateString('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/** One demo persona everywhere (the Stitch mocks showed a different one per screen). */
export const DISPATCHER = { name: 'Alex Rivera', role: 'Lead Dispatcher', initials: 'AR' };

export function TopBar() {
  return (
    <header className="flex items-center gap-4 border-b border-slate-200 bg-white px-6 py-3">
      <label className="relative block w-full max-w-md">
        <span className="sr-only">Search</span>
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          placeholder="Search routes, drivers, or active orders…"
          className="w-full rounded-md border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </label>

      <div className="ml-auto flex items-center gap-3">
        <button
          type="button"
          aria-label="Notifications (1 unread)"
          className="relative rounded-md p-2 text-slate-500 hover:bg-slate-50"
        >
          <Icon name="bell" className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <span className="tnum inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">
          <Icon name="calendar" className="h-4 w-4 text-slate-500" />
          {OPERATING_DATE}
        </span>

        <span className="flex items-center gap-2 rounded-md bg-navy-900 py-1.5 pl-1.5 pr-4 text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-700 text-xs font-bold">
            {DISPATCHER.initials}
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-semibold">{DISPATCHER.name}</span>
            <span className="block text-[10px] uppercase tracking-wide text-slate-400">
              {DISPATCHER.role}
            </span>
          </span>
        </span>
      </div>
    </header>
  );
}
