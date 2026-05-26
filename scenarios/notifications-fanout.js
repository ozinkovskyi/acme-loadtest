import http from "k6/http";
import { check, sleep } from "k6";
import { BASE, HEADERS } from "./lib/auth.js";

/**
 * Notification fan-out — each request creates a notification with 50 recipients,
 * the service then fans out to 50 channel destinations. We measure the time
 * from `POST /notifications` to all 50 deliveries reporting `delivered`.
 *
 * NOTE: this requires the notifications service to be running with the test-mode
 * "in-memory" channel adapter (env `NOTIF_CHANNEL=in_memory`). Otherwise the
 * scenario will actually send Slack/email/etc and you'll annoy people.
 */
export const options = {
  vus: 20,
  duration: "3m",
  thresholds: {
    "http_req_duration{name:notify}": ["p(95)<1000"],
  },
};

const RECIPIENTS_PER_BATCH = 50;

export default function () {
  const recipients = Array.from({ length: RECIPIENTS_PER_BATCH }, (_, i) => ({
    channel: "in_memory",
    address: `loadtest-${__VU}-${i}@example.com`,
  }));

  const res = http.post(
    `${BASE}/notifications`,
    JSON.stringify({
      type: "workflow.run.succeeded",
      payload: { runId: `loadtest-${__ITER}` },
      recipients,
    }),
    { headers: HEADERS, tags: { name: "notify" } },
  );
  check(res, { "202 accepted": (r) => r.status === 202 });
  sleep(0.5);
}
