'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './icons';

const NAV: { label: string; href?: string; icon: IconName }[] = [
  { label: 'Overview', href: '/dashboard', icon: 'grid' },
  { label: 'Shipments', href: '/shipments', icon: 'truck' },
  { label: 'Route Optimization', href: '/routes/optimization', icon: 'route' },
  { label: 'Live Tracking', href: '/tracking/live', icon: 'mapPin' },
  { label: 'Drivers', href: '/drivers', icon: 'users' },
  { label: 'KPI Analytics', href: '/analytics', icon: 'chart' },
];

/** Fixed deep-navy navigation rail (Kinetic Precision "architectural frame"). */
export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-[260px] shrink-0 flex-col bg-navy-900 text-slate-300">
      <Link href="/dashboard" className="flex items-center gap-3 px-5 py-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy-900">
          <Icon name="truck" className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-lg font-bold leading-tight text-white">RoutePulse</span>
          <span className="block text-xs text-slate-400">Logistics Intelligence</span>
        </span>
      </Link>

      <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 px-3 py-2">
        {NAV.map((item) =>
          item.href ? (
            <Link
              key={item.label}
              href={item.href as never}
              aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                pathname.startsWith(item.href)
                  ? 'bg-navy-700 text-white'
                  : 'text-slate-300 hover:bg-navy-800 hover:text-white'
              }`}
            >
              <Icon name={item.icon} className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          ) : (
            <span
              key={item.label}
              aria-disabled="true"
              title="Coming in a later phase"
              className="flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-500"
            >
              <Icon name={item.icon} className="h-[18px] w-[18px]" />
              {item.label}
              <span className="ml-auto rounded bg-navy-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                Soon
              </span>
            </span>
          ),
        )}
      </nav>

      <div className="border-t border-navy-800 px-3 py-3">
        <Link
          href="/settings"
          aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
            pathname.startsWith('/settings')
              ? 'bg-navy-700 text-white'
              : 'text-slate-300 hover:bg-navy-800 hover:text-white'
          }`}
        >
          <Icon name="settings" className="h-[18px] w-[18px]" />
          Settings
        </Link>
      </div>
    </aside>
  );
}
