import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RoutePulse — Dispatcher',
  description:
    'RoutePulse Logistics dispatcher dashboard. Last-mile route optimization, live fleet tracking, and KPI analytics for Erie, PA.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
