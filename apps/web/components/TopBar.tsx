'use client';

import { useRouter } from 'next/navigation';
import { SEED_OPERATING_DATE } from '@routepulse/shared';
import { useAuth } from '@/lib/auth-context';
import { Icon } from './icons';

const OPERATING_DATE = new Date(`${SEED_OPERATING_DATE}T12:00:00`).toLocaleDateString('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function TopBar() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? 'Dispatcher';
  const displayRole =
    (user?.user_metadata?.role as string | undefined) ?? 'Dispatcher';
  const avatarInitials = initials(displayName);

  async function handleSignOut() {
    await signOut();
    router.push('/login');
    router.refresh();
  }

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

        <span
          title="All sample data is for this seeded operating day"
          className="tnum inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
        >
          <Icon name="calendar" className="h-4 w-4 text-slate-500" />
          <span className="text-slate-500">Demo day</span>
          {OPERATING_DATE}
        </span>

        <span className="flex items-center gap-2 rounded-md bg-navy-900 py-1.5 pl-1.5 pr-4 text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-700 text-xs font-bold">
            {avatarInitials}
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-semibold">{displayName}</span>
            <span className="block text-[10px] uppercase tracking-wide text-slate-400">
              {displayRole}
            </span>
          </span>
        </span>

        <button
          type="button"
          onClick={handleSignOut}
          title="Sign out"
          aria-label="Sign out"
          className="rounded-md p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
        >
          <Icon name="logOut" className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
