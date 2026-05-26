import http from "k6/http";
import { check } from "k6";
import { Trend } from "k6/metrics";
import { BASE, HEADERS } from "./lib/auth.js";

/**
 * Burst test: 1000 runs queued in 60s, then we measure how long until
 * all 1000 reach a terminal state. The custom `drain_time_ms` metric is
 * the load-test signal — not request latency.
 */
export const options = {
  scenarios: {
    queue_burst: {
      executor: "shared-iterations",
      vus: 50,
      iterations: 1000,
      maxDuration: "10m",
    },
  },
  thresholds: {
    "drain_time_ms": ["p(95)<180000"], // 95% of runs drain within 3 minutes
  },
};

const drainTime = new Trend("drain_time_ms", true);

const WORKFLOW_ID = __ENV.WORKFLOW_ID || "wf_loadtest_5s";

export default function () {
  const startedAt = Date.now();
  const post = http.post(
    `${BASE}/workflows/${WORKFLOW_ID}/runs`,
    JSON.stringify({ input: { it: __ITER } }),
    { headers: HEADERS, tags: { name: "burst-trigger" } },
  );
  check(post, { "202 accepted": (r) => r.status === 202 });
  const runId = post.json("id");
  if (!runId) return;

  // Poll until terminal state. Cap polling at 5 min.
  const deadline = Date.now() + 5 * 60 * 1000;
  let status = "queued";
  while (Date.now() < deadline) {
    const res = http.get(`${BASE}/runs/${runId}`, { headers: HEADERS, tags: { name: "burst-poll" } });
    status = res.json("status") || "unknown";
    if (status === "succeeded" || status === "failed") break;
    // Adaptive sleep: short while pending, longer once running.
    const sleepMs = status === "running" ? 1000 : 250;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, sleepMs);
  }
  drainTime.add(Date.now() - startedAt);
}
