// L14 route optimization load — runs the Google OR-Tools solver repeatedly
// over the seeded demo fleet (5 drivers / 5 trucks / plannable shipments) and
// reads the job record back:
//
//   POST /api/v1/optimization/jobs      -> full VRP solve, job persisted
//   GET  /api/v1/optimization/jobs/{id} -> job lifecycle record
//
// The solver is CPU-bound, so this is a low-concurrency throughput test, not a
// VU stampede. Each iteration creates one optimization_jobs row when Postgres
// is connected — acceptable demo noise, but don't aim this at a database you
// care about.
//
// POST /jobs/{id}/save (which writes routes + route_stops) is NEVER called
// unless -e SAVE_RESULTS=true is set.
//
//   pnpm load:optimization
//   k6 run tests/load/k6/optimization-load.test.js
//   k6 run -e VUS=5 -e ITERATIONS=30 tests/load/k6/optimization-load.test.js
//
// Against the seeded demo database the run reports demoCalibration "applied".
// If you load-test after importing extra shipments (which dilutes the seeded
// share below 75%), disable that assertion with -e EXPECT_DEMO_CALIBRATION=false.

import http from 'k6/http';
import { check, sleep } from 'k6';
import { API, JSON_HEADERS, jsonBody } from './lib.js';

const SAVE_RESULTS = __ENV.SAVE_RESULTS === 'true';
const EXPECT_DEMO_CALIBRATION = __ENV.EXPECT_DEMO_CALIBRATION !== 'false';

export const options = {
  scenarios: {
    optimization_jobs: {
      executor: 'shared-iterations',
      vus: Number(__ENV.VUS || 3),
      iterations: Number(__ENV.ITERATIONS || 15),
      maxDuration: '5m',
    },
  },
  thresholds: {
    'http_req_duration{name:create_job}': ['p(95)<3000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const createRes = http.post(`${API}/optimization/jobs`, JSON.stringify({}), {
    headers: JSON_HEADERS,
    tags: { name: 'create_job' },
    timeout: '30s',
  });

  const run = jsonBody(createRes);
  const runChecks = {
    'create job: status 200': (r) => r.status === 200,
    'create job: run completed': () => run !== null && run.status === 'completed',
    'create job: solver is Google OR-Tools': () => run !== null && run.solver === 'Google OR-Tools',
    'create job: routes returned': () => run !== null && run.routes.length > 0,
  };
  if (EXPECT_DEMO_CALIBRATION) {
    runChecks['create job: demoCalibration applied (seeded demo)'] = () =>
      run !== null && run.solverStatus.demoCalibration === 'applied';
  }
  check(createRes, runChecks);

  if (run === null || !run.jobId) {
    sleep(1);
    return;
  }

  const jobRes = http.get(`${API}/optimization/jobs/${run.jobId}`, {
    tags: { name: 'get_job' },
  });
  check(jobRes, {
    'get job: status 200': (r) => r.status === 200,
    'get job: lifecycle succeeded': (r) => {
      const job = jsonBody(r);
      return job !== null && job.status === 'succeeded';
    },
  });

  if (SAVE_RESULTS) {
    const saveRes = http.post(`${API}/optimization/jobs/${run.jobId}/save`, null, {
      tags: { name: 'save_job' },
    });
    check(saveRes, { 'save job: status 200': (r) => r.status === 200 });
  }

  sleep(1);
}
