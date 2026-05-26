import http from "k6/http";
import { check, sleep } from "k6";
import { BASE, HEADERS } from "./lib/auth.js";

/**
 * Sustained 100 RPS on the run-trigger endpoint. The test runs against a
 * pre-seeded workflow (`wf_loadtest_noop`) that immediately returns success
 * — we're measuring HTTP edge throughput, not workflow execution time.
 *
 * Thresholds:
 *   - p(95) < 300ms (the API gateway's documented SLO)
 *   - p(99) < 800ms
 *   - error rate < 0.5%
 */
export const options = {
  scenarios: {
    sustained: {
      executor: "constant-arrival-rate",
      rate: 100,
      timeUnit: "1s",
      duration: "5m",
      preAllocatedVUs: 50,
      maxVUs: 150,
    },
  },
  thresholds: {
    "http_req_duration{name:trigger-run}": ["p(95)<300", "p(99)<800"],
    "http_req_failed{name:trigger-run}": ["rate<0.005"],
  },
};

const WORKFLOW_ID = __ENV.WORKFLOW_ID || "wf_loadtest_noop";

export default function () {
  const body = JSON.stringify({ input: { iteration: __ITER } });
  const res = http.post(`${BASE}/workflows/${WORKFLOW_ID}/runs`, body, {
    headers: HEADERS,
    tags: { name: "trigger-run" },
  });
  check(res, {
    "202 accepted": (r) => r.status === 202,
    "has run id": (r) => !!r.json("id"),
  });
}
