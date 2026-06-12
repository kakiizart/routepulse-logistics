// L14 GPS ingest load — simulates the driver mobile app posting location
// pings to POST /api/v1/drivers/{driverId}/location. Each ping is cached in
// Redis, persisted to driver_locations, and fanned out to dispatcher
// WebSockets, so this stresses the full write path.
//
// VUs cycle through the five seeded drivers (Marcus Johnson, Sarah Chen,
// David Kim, Elena Rodriguez, James Carter); 100 VUs = 100 simulated devices
// pinging once per second (real cadence is one ping / 10 s, so 100 VUs here
// represents a fleet of ~1000 drivers).
//
// Stages: 25 virtual drivers -> 100 -> (optionally) 250.
//
//   pnpm load:gps
//   k6 run tests/load/k6/gps-ingest.test.js
//   k6 run -e INCLUDE_PEAK=true tests/load/k6/gps-ingest.test.js   # adds the 250-VU stage
//
// Pings land in Redis + driver_locations; run against the local stack, not a
// shared environment.

import http from 'k6/http';
import { check, sleep } from 'k6';
import { API, DRIVER_IDS, JSON_HEADERS, jitteredEriePosition, jsonBody } from './lib.js';

const INCLUDE_PEAK = __ENV.INCLUDE_PEAK === 'true';

const stages = [
  { duration: '30s', target: 25 },
  { duration: '1m', target: 25 },
  { duration: '30s', target: 100 },
  { duration: '1m', target: 100 },
];
if (INCLUDE_PEAK) {
  stages.push({ duration: '30s', target: 250 }, { duration: '1m', target: 250 });
}
stages.push({ duration: '30s', target: 0 });

export const options = {
  scenarios: {
    gps_ingest: {
      executor: 'ramping-vus',
      startVUs: 5,
      stages,
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
  },
};

export default function () {
  const driverId = DRIVER_IDS[__VU % DRIVER_IDS.length];
  const position = jitteredEriePosition(__VU, __ITER);

  // routeId is intentionally omitted — the ingest endpoint accepts pings
  // without one. To pin pings to a route, send SEEDED_ROUTE_ERP_104 (lib.js).
  const payload = JSON.stringify({
    lat: position.lat,
    lng: position.lng,
    speed: (__ITER % 45) + 5, // 5–49 mph around Erie
    heading: (__VU * 37 + __ITER * 11) % 360,
    batteryPct: 100 - (__ITER % 60),
  });

  const res = http.post(`${API}/drivers/${driverId}/location`, payload, {
    headers: JSON_HEADERS,
    tags: { name: 'driver_location' },
  });

  check(res, {
    'ping: status 200': (r) => r.status === 200,
    'ping: echoes driver + position': (r) => {
      const body = jsonBody(r);
      return body !== null && body.driverId === driverId && body.location.latitude === position.lat;
    },
  });

  sleep(1); // one ping per second per simulated device
}
