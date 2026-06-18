import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { createServerClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'RoutePulse — Dispatcher',
  description:
    'RoutePulse Logistics dispatcher dashboard. Last-mile route optimization, live fleet tracking, and KPI analytics for Erie, PA.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerClient();
  const session = supabase ? (await supabase.auth.getSession()).data.session : null;

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        {/* Fragment wrapper keeps the children type opaque and avoids the
            React 19 ReactPortal.children invariant across module boundaries. */}
        <AuthProvider initialSession={session}>
          <>{children}</>
        </AuthProvider>
      </body>
    </html>
  );
}
