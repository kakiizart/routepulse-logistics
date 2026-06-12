// Shared helpers for the RoutePulse k6 suite (production layer L14).
//
// Every script targets BASE_URL (default http://localhost:8000) so nothing
// ever hits production by accident. Override per run:
//   k6 run -e BASE_URL=https://staging.routepulse.example tests/load/k6/smoke.test.js

export const BASE_URL = __ENV.BASE_URL || __ENV.API_BASE_URL || 'http://localhost:8000';
export const API = `${BASE_URL}/api/v1`;
export const WS_LIVE_TRACKING_URL = `${BASE_URL.replace(/^http/, 'ws')}/api/v1/ws/dispatch/live-tracking`;

export const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Seeded demo drivers — UUIDs from supabase/seed.sql (drivers table). These
// are what the Postgres-backed stack (the default local setup) serves.
export const SEEDED_DRIVER_IDS = [
  '20000000-0000-4000-a000-000000000001', // Marcus Johnson
  '20000000-0000-4000-a000-000000000002', // Sarah Chen
  '20000000-0000-4000-a000-000000000003', // David Kim
  '20000000-0000-4000-a000-000000000004', // Elena Rodriguez
  '20000000-0000-4000-a000-000000000005', // James Carter
];

// Fixtures-mode IDs (services/api/app/db/fixtures/ids.py) — what the API
// serves when it runs WITHOUT Postgres (e.g. the CI workflow's in-runner API).
// Select with -e FIXTURE_IDS=true.
export const FIXTURES_DRIVER_IDS = [
  'drv-marcus-johnson',
  'drv-sarah-chen',
  'drv-david-kim',
  'drv-elena-rodriguez',
  'drv-james-carter',
];

export const DRIVER_IDS = __ENV.FIXTURE_IDS === 'true' ? FIXTURES_DRIVER_IDS : SEEDED_DRIVER_IDS;

// ERP-104 seeded route (supabase/seed.sql, assigned to Marcus Johnson) — pass
// as routeId when a ping must target a specific route; the ingest endpoint
// also accepts pings without one.
export const SEEDED_ROUTE_ERP_104 = '60000000-0000-4000-a000-000000000104';

// Erie, PA service area — all demo data lives here.
export const ERIE_CENTER = { lat: 42.1292, lng: -80.0851 };

export function jsonBody(res) {
  try {
    return res.json();
  } catch (err) {
    return null;
  }
}

// Deterministic pseudo-random jitter so repeated runs send comparable payloads.
// k6 seeds Math.random per VU; for strict determinism we derive values from the
// VU/iteration counters instead of Math.random.
export function jitteredEriePosition(vu, iter) {
  const latOffset = (((vu * 31 + iter * 7) % 200) - 100) / 2000; // ±0.05°
  const lngOffset = (((vu * 17 + iter * 13) % 200) - 100) / 2000;
  return {
    lat: +(ERIE_CENTER.lat + latOffset).toFixed(6),
    lng: +(ERIE_CENTER.lng + lngOffset).toFixed(6),
  };
}
