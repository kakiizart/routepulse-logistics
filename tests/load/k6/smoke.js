// Placeholder k6 smoke test — hits /health and asserts 200.
// Real perf scenarios (route-optimization throughput, live-tracking WebSocket fan-out, etc.)
// land in Phase 7+ alongside L14 capacity planning.
//
// Run:
//   k6 run tests/load/k6/smoke.js
// Override target:
//   k6 run -e API_BASE_URL=https://staging.routepulse.example tests/load/k6/smoke.js

import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 5,
  duration: '15s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<200'],
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://localhost:8000';

export default function () {
  const res = http.get(`${BASE_URL}/health`);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'body has status ok': (r) => r.json('status') === 'ok',
  });
  sleep(1);
}
