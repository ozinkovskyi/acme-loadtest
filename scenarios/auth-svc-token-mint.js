import http from "k6/http";
import { check } from "k6";
import { BASE, HEADERS } from "./lib/auth.js";

/**
 * Token minting is CPU-bound (signs each JWT with ed25519). This scenario
 * ramps from 0 to 500 RPS over 2 minutes, then holds for 5, then ramps down.
 * Reveals the CPU ceiling for the current pod sizing.
 */
export const options = {
  scenarios: {
    ramp: {
      executor: "ramping-arrival-rate",
      startRate: 10,
      timeUnit: "1s",
      preAllocatedVUs: 100,
      maxVUs: 500,
      stages: [
        { target: 500, duration: "2m" },
        { target: 500, duration: "5m" },
        { target: 0, duration: "1m" },
      ],
    },
  },
  thresholds: {
    "http_req_duration{name:mint}": ["p(95)<200"],
    "http_req_failed{name:mint}": ["rate<0.01"],
  },
};

export default function () {
  const body = JSON.stringify({
    grant_type: "client_credentials",
    client_id: __ENV.OAUTH_CLIENT_ID || "loadtest-client",
    client_secret: __ENV.OAUTH_CLIENT_SECRET || "loadtest-secret",
  });
  const res = http.post(`${BASE.replace("/v1", "")}/oauth/token`, body, {
    headers: { ...HEADERS, "content-type": "application/json" },
    tags: { name: "mint" },
  });
  check(res, {
    "200 OK": (r) => r.status === 200,
    "has access_token": (r) => !!r.json("access_token"),
  });
}
