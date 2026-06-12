// Shared helpers for the RoutePulse k6 suite (production layer L14).
//
// Every script targets BASE_URL (default http://localhost:8000) so nothing
// ever hits production by accident. Override per run:
//   k6 run -e BASE_URL=https://staging.routepulse.example tests/load/k6/smoke.test.js

export const BASE_URL = __ENV.BASE_URL || __ENV.API_BASE_URL || 'http://localhost:8000';
export const API = `${BASE_URL}/api/v1`;
export const WS_LIVE_TRACKING_URL = `${BASE_URL.replace(/^http/, 'ws')}/api/v1/ws/dispatch/live-tracking`;

export const JSON_HEADERS = { 'Content-Type': 'application/json' };

// Seeded demo drivers (services/api/app/db/fixtures/ids.py):
// Marcus Johnson, Sarah Chen, David Kim, Elena Rodriguez, James Carter.
export const SEEDED_DRIVER_IDS = [
  'drv-marcus-johnson',
  'drv-sarah-chen',
  'drv-david-kim',
  'drv-elena-rodriguez',
  'drv-james-carter',
];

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
