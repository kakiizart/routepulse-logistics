'use client';

import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-8 w-8"
              aria-hidden
            >
              <path d="M12 3 1.5 21h21L12 3zM12 10v4M12 17.5v.5" />
            </svg>
          </div>

          <div className="max-w-sm space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">RoutePulse</h1>
            <p className="text-slate-500">An unexpected error occurred.</p>
            {error.digest && (
              <p className="font-mono text-[11px] text-slate-400">Ref: {error.digest}</p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-700"
            >
              Try again
            </button>
            <Link
              href="/dashboard"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Go to dashboard
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
