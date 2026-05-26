# Adding a new scenario

## Template

```javascript
import http from "k6/http";
import { check } from "k6";
import { BASE, HEADERS } from "./lib/auth.js";

export const options = {
  vus: 10,
  duration: "1m",
  thresholds: {
    "http_req_duration{name:my-endpoint}": ["p(95)<500"],
    "http_req_failed{name:my-endpoint}": ["rate<0.01"],
  },
};

export default function () {
  const res = http.get(`${BASE}/my-endpoint`, {
    headers: HEADERS,
    tags: { name: "my-endpoint" },
  });
  check(res, { "200": (r) => r.status === 200 });
}
```

## Choosing an executor

| Executor | When to use |
|---|---|
| `constant-vus` | Simple "N concurrent users for X seconds" |
| `constant-arrival-rate` | "N requests per second, regardless of latency" — best for SLO testing |
| `ramping-arrival-rate` | Stress test: ramp from low to high RPS |
| `shared-iterations` | "Run exactly N total iterations across all VUs" — good for burst tests |

Avoid `per-vu-iterations` — it produces hard-to-interpret total-throughput numbers.

## Required tags

Every HTTP call must have a `tags: { name: "..." }` so metrics can be split per endpoint. Threshold queries reference these tags.

## Don't

- Don't run scenarios against prod from a laptop. If you need prod data, use staging (cloned daily).
- Don't put credentials in the scenario file. Use `__ENV` only.
- Don't disable thresholds to make a flaky scenario pass. Either fix the threshold or fix the system.

## Adaptive sleep helper (planned)

Multiple scenarios reimplement the "short sleep while pending, longer sleep once running" pattern. Extract this into `lib/poll.js` so all scenarios use the same backoff. Tracked in OPS-2087.
