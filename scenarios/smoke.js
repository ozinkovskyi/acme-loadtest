import http from "k6/http";
import { check, sleep } from "k6";
import { BASE, HEADERS, tagged } from "./lib/auth.js";

/**
 * Smoke test — runs every PR. Verifies that all services respond.
 *
 * Threshold: 99% of /health responses < 500ms, no failures.
 */
export const options = {
  vus: 1,
  duration: "30s",
  thresholds: {
    "http_req_duration{kind:health}": ["p(99)<500"],
    "http_req_failed{kind:health}": ["rate==0"],
  },
};

const SERVICES = [
  "api-gateway",
  "auth-svc",
  "billing-svc",
  "notifications-svc",
  "workflows-engine",
];

export default function () {
  for (const svc of SERVICES) {
    const res = http.get(`${BASE.replace("/v1", "")}/internal/${svc}/health`, {
      headers: HEADERS,
      tags: { kind: "health", service: svc },
    });
    check(res, {
      [`${svc} 200`]: (r) => r.status === 200,
      [`${svc} body has ok`]: (r) => r.json("status") === "ok",
    });
  }
  sleep(1);
}
