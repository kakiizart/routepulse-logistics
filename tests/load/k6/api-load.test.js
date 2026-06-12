// L14 dispatcher dashboard load — simulates dispatchers refreshing the web
// app: fleet, vehicles, routes, shipments, and the analytics overview, the
// same reads apps/web fires on dashboard render.
//
//   pnpm load:api
//   k6 run tests/load/k6/api-load.test.js
//
// Ramping profile: warm up to 10 dispatchers, push to 50, ramp down.

import http from 'k6/http';
import { check, sleep } from 'k6';
import { API, jsonBody } from './lib.js';

export const options = {
  scenarios: {
    dispatcher_dashboard: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '30s', target: 10 },
        { duration: '1m', target: 10 },
        { duration: '1m', target: 50 },
        { duration: '1m', target: 50 },
        { duration: '30s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  // A dashboard render fires these reads together, so issue them as a batch.
  const responses = http.batch([
    ['GET', `${API}/drivers`, null, { tags: { name: 'drivers' } }],
    ['GET', `${API}/vehicles`, null, { tags: { name: 'vehicles' } }],
    ['GET', `${API}/routes`, null, { tags: { name: 'routes' } }],
    ['GET', `${API}/shipments`, null, { tags: { name: 'shipments' } }],
    ['GET', `${API}/analytics/overview`, null, { tags: { name: 'analytics_overview' } }],
  ]);

  check(responses[0], {
    'drivers: 200 + list': (r) => r.status === 200 && Array.isArray(jsonBody(r)),
  });
  check(responses[1], {
    'vehicles: 200 + list': (r) => r.status === 200 && Array.isArray(jsonBody(r)),
  });
  check(responses[2], {
    'routes: 200 + list': (r) => r.status === 200 && Array.isArray(jsonBody(r)),
  });
  check(responses[3], {
    'shipments: 200 + list': (r) => r.status === 200 && Array.isArray(jsonBody(r)),
  });
  check(responses[4], { 'analytics overview: 200': (r) => r.status === 200 });

  // Dispatchers dwell between refreshes; 2–5 s keeps request rate realistic.
  sleep(2 + (__ITER % 4));
}
