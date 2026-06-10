import type { Metadata } from 'next';
import Link from 'next/link';
import { ButtonLink } from '@/components/Button';
import { BrandMark, Icon, type IconName } from '@/components/icons';

export const metadata: Metadata = { title: 'Sign in — RoutePulse' };

const TRUST: { icon: IconName; label: string }[] = [
  { icon: 'shield', label: 'Secure access' },
  { icon: 'map', label: 'Real-time visibility' },
  { icon: 'trendUp', label: 'Optimization intelligence' },
];

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[1.05fr_1fr]">
        {/* Sign-in card */}
        <section className="rounded-lg border border-slate-200 bg-white p-8 shadow-card">
          <div className="flex items-center gap-3">
            <BrandMark className="h-11 w-11" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">RoutePulse</h1>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Last-mile logistics intelligence for dispatchers and drivers.
          </p>

          <form className="mt-8 space-y-5" aria-label="Sign in">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-600"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="dispatcher@company.com"
                className="w-full rounded border border-slate-300 px-3 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label
                  htmlFor="password"
                  className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-600"
                >
                  Password
                </label>
                <Link href={'/login' as never} className="text-xs font-medium text-slate-500 hover:text-slate-700">
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full rounded border border-slate-300 px-3 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                name="remember"
                className="h-4 w-4 rounded-sm border-slate-300 accent-emerald-600"
              />
              Remember me for 30 days
            </label>

            <ButtonLink
              href="/dashboard"
              variant="primary"
              className="w-full uppercase tracking-[0.08em]"
            >
              Sign in to RoutePulse
              <Icon name="chevronRight" className="h-4 w-4" />
            </ButtonLink>
          </form>
        </section>

        {/* Role selection */}
        <div className="flex flex-col gap-5">
          <Link
            href="/dashboard"
            className="group rounded-lg border border-slate-200 bg-white p-6 shadow-card transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-overlay"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-navy-900">
                <Icon name="shield" className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 group-hover:text-navy-900">
                  Dispatcher / Admin
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage shipments, optimize routes, monitor drivers, and view high-level KPIs.
                </p>
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-700 group-hover:border-navy-900 group-hover:bg-navy-900 group-hover:text-white">
              Continue as dispatcher demo
              <Icon name="chevronRight" className="h-3.5 w-3.5" />
            </span>
          </Link>

          <article className="rounded-lg border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Icon name="truck" className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Driver App</h2>
                <p className="mt-1 text-sm text-slate-500">
                  View assigned routes, navigate stops, update delivery status, and submit proof of
                  delivery.
                </p>
              </div>
            </div>
            <span
              aria-disabled="true"
              title="The driver experience ships in the RoutePulse mobile app"
              className="mt-4 inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-400"
            >
              Continue as driver demo
            </span>
            <p className="mt-2 text-xs text-slate-400">Runs in the RoutePulse mobile app (Expo).</p>
          </article>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 px-1">
            {TRUST.map((t) => (
              <li key={t.label} className="flex items-center gap-2 text-sm text-slate-500">
                <Icon name={t.icon} className="h-4 w-4 text-slate-400" />
                {t.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
