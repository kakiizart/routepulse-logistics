// L14 GPS ingest load — simulates the driver mobile app posting location
// pings to POST /api/v1/drivers/{driverId}/location. Each ping is cached in
// Redis, persisted to driver_locations, and fanned out to dispatcher
// WebSockets, so this stresses the full write path.
//
// Cadence model: real drivers ping every ~5 s. We drive a fixed *arrival rate*
// (constant-arrival-rate executor), so the request rate matches a fleet size
// regardless of response time — N drivers ÷ 5 s ≈ N/5 req/s. This is the
// difference from a looping-VU model, where each VU fires as fast as latency
// allows and overstates the real fleet cadence. Iterations rotate through the
// five seeded driver UUIDs (Marcus Johnson, Sarah Chen, David Kim, Elena
// Rodriguez, James Carter); the arrival *rate*, not the VU count, models fleet
// size.
//
// Profiles (select with -e PROFILE=…; default normal):
//   normal     25 drivers /5 s ≈  5 req/s   p95 < 300 ms   realistic SLO check
//   capacity  100 drivers /5 s ≈ 20 req/s   p95 < 600 ms   planned operating capacity
//   stress   →250 drivers /5 s ≈ 50 req/s   latency observed, error-rate safety net
//
//   pnpm load:gps                              # normal
//   pnpm load:gps -- -e PROFILE=capacity       # 100-driver capacity
//   pnpm load:gps -- -e PROFILE=stress         # ramp toward the knee
//   k6 run -e PROFILE=capacity tests/load/k6/gps-ingest.test.js
//
// Pings land in Redis + driver_locations; run against the local stack, not a
// shared environment.

import http from 'k6/http';
import exec from 'k6/execution';
import { check } from 'k6';
import { API, DRIVER_IDS, JSON_HEADERS, jitteredEriePosition, jsonBody } from './lib.js';

const PROFILE = (__ENV.PROFILE || 'normal').toLowerCase();

// Each profile fixes a steady GPS arrival rate (req/s) modelling a fleet that
// pings every 5 s, plus the thresholds appropriate to that load. Latency
// budgets widen with fleet size; stress asserts only an error-rate safety net
// and reports latency as an observed result.
const PROFILES = {
  normal: {
    summary: '25 drivers /5 s ≈ 5 req/s, p95 < 300 ms',
    scenario: {
      executor: 'constant-arrival-rate',
      rate: 5, // 25 drivers ÷ 5 s cadence
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 10,
      maxVUs: 25,
    },
    thresholds: {
      http_req_failed: ['rate<0.01'],
      http_req_duration: ['p(95)<300'],
      checks: ['rate>0.99'],
    },
  },
  capacity: {
    summary: '100 drivers /5 s ≈ 20 req/s, p95 < 600 ms',
    scenario: {
      executor: 'constant-arrival-rate',
      rate: 20, // 100 drivers ÷ 5 s cadence — planned operating capacity
      timeUnit: '1s',
      duration: '3m',
      preAllocatedVUs: 30,
      maxVUs: 80,
    },
    thresholds: {
      http_req_failed: ['rate<0.01'],
      http_req_duration: ['p(95)<600'],
      checks: ['rate>0.99'],
    },
  },
  stress: {
    summary: '→250 drivers /5 s ≈ 50 req/s (ramped, latency observed)',
    // Ramping arrival rate climbs past capacity to find the knee. Dropped
    // iterations or an inability to hold the target rate (maxVUs exhausted)
    // are themselves breaking-point signals — read them with the latency.
    scenario: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 200,
      stages: [
        { duration: '1m', target: 20 }, // warm to capacity
        { duration: '1m', target: 35 }, // past capacity
        { duration: '1m', target: 50 }, // ~250 drivers
        { duration: '1m', target: 50 }, // hold at the edge
        { duration: '30s', target: 0 },
      ],
    },
    // Safety net only: stress hunts the breaking point, so latency is recorded
    // as an observed result, NOT asserted. The error-rate guard is a
    // catastrophic-failure rail (not the production SLO) so a true collapse
    // still fails the run.
    thresholds: {
      http_req_failed: ['rate<0.05'],
    },
  },
};

const profile = PROFILES[PROFILE];
if (!profile) {
  throw new Error(`Unknown PROFILE "${PROFILE}". Use one of: ${Object.keys(PROFILES).join(', ')}.`);
}

export const options = {
  scenarios: { gps_ingest: profile.scenario },
  thresholds: profile.thresholds,
};

export function setup() {
  console.log(`[gps-ingest] PROFILE=${PROFILE} — ${profile.summary}`);
}

export default function () {
  // Rotate evenly across the seeded drivers using the scenario-wide iteration
  // counter (arrival-rate VUs are recycled, so __VU is not a stable identity).
  const driverId = DRIVER_IDS[exec.scenario.iterationInTest % DRIVER_IDS.length];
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
      // Guard body.location so a degraded/error response fails the check
      // instead of throwing (stress deliberately pushes non-200 responses).
      return (
        body !== null &&
        body.driverId === driverId &&
        body.location != null &&
        body.location.latitude === position.lat
      );
    },
  });

  // No sleep: the arrival-rate executor controls cadence, not per-VU pacing.
}
