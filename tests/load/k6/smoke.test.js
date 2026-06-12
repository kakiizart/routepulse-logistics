// L14 smoke test — proves the API is up and the core read paths answer fast
// under light load. Run this first; if it fails, skip the heavier scenarios.
//
//   pnpm load:smoke
//   k6 run tests/load/k6/smoke.test.js
//   k6 run -e BASE_URL=https://staging.routepulse.example tests/load/k6/smoke.test.js

import http from 'k6/http';
import { check, sleep } from 'k6';
import { API, BASE_URL, jsonBody } from './lib.js';

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/health`, { tags: { name: 'health' } });
  check(health, {
    'health: status 200': (r) => r.status === 200,
    'health: body status ok': (r) => {
      const body = jsonBody(r);
      return body !== null && body.status === 'ok';
    },
  });

  const drivers = http.get(`${API}/drivers`, { tags: { name: 'drivers' } });
  check(drivers, {
    'drivers: status 200': (r) => r.status === 200,
    'drivers: non-empty list': (r) => {
      const body = jsonBody(r);
      return Array.isArray(body) && body.length > 0;
    },
  });

  const routes = http.get(`${API}/routes`, { tags: { name: 'routes' } });
  check(routes, {
    'routes: status 200': (r) => r.status === 200,
    'routes: list response': (r) => Array.isArray(jsonBody(r)),
  });

  const kpis = http.get(`${API}/analytics/kpis`, { tags: { name: 'analytics_kpis' } });
  check(kpis, { 'analytics kpis: status 200': (r) => r.status === 200 });

  const overview = http.get(`${API}/analytics/overview`, { tags: { name: 'analytics_overview' } });
  check(overview, { 'analytics overview: status 200': (r) => r.status === 200 });

  sleep(1);
}
