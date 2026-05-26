# Capacity gate thresholds

These are the thresholds enforced in `loadtest-pr.yml`. A PR cannot merge if any scenario fails these.

## Current thresholds (effective 2026-04)

| Scenario | Metric | Threshold | Notes |
|---|---|---|---|
| `smoke.js` | `http_req_duration{kind:health}` | p(99) < 500ms | Health endpoints are cheap; this is a sanity check |
| `smoke.js` | `http_req_failed{kind:health}` | rate == 0 | Any failure = block merge |
| `api-gateway-baseline.js` | `http_req_duration{name:trigger-run}` | p(95) < 300ms, p(99) < 800ms | The publicly-documented SLO |
| `api-gateway-baseline.js` | `http_req_failed{name:trigger-run}` | rate < 0.005 | 0.5% errors allowed |
| `workflows-engine-burst.js` | `drain_time_ms` | p(95) < 180000ms (3 min) | Measures BullMQ throughput |
| `auth-svc-token-mint.js` | `http_req_duration{name:mint}` | p(95) < 200ms | CPU-bound; thread tighter than other endpoints |

## Why these numbers

The p(95) < 300ms on `/v1/workflows/.../runs` is the externally-promised SLO. Everything else is internal — set 2-3x slower than the typical observed value so we catch regressions but don't false-alarm on natural variance.

## When to update thresholds

Tighten when:
- Recent observed values are consistently 5-10x faster than the threshold (e.g. we're at p(95)=30ms but threshold is 300ms — give yourself less room to regress)

Loosen when:
- The system has a documented capacity change (smaller instance class in dev, etc.)
- Three consecutive runs fail the same way and root-causing each was a waste

NEVER loosen a threshold just to unblock a PR. That defeats the purpose.
