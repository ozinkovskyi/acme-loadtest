# acme-loadtest

k6 load test scenarios for the Acme Workflow platform. Used in CI for regression gates and ad-hoc by SREs for capacity planning.

## Scenarios

| Scenario | What it stresses | When to run |
|---|---|---|
| `smoke.js` | Basic `/health` ping on all services | Every deploy (in CI) |
| `api-gateway-baseline.js` | Sustained 100 RPS on `/v1/runs` POST | Nightly + before release |
| `workflows-engine-burst.js` | 1000-run burst, measures queue drain time | Weekly |
| `auth-svc-token-mint.js` | Token mint rate (CPU-bound) | When auth-svc CPU is bumped |
| `notifications-fanout.js` | Multi-recipient notification fan-out | Before each notifications-svc change |

## Running locally

```bash
brew install k6
k6 run scenarios/smoke.js --vus 1 --duration 30s
```

For larger runs against staging:

```bash
k6 run scenarios/api-gateway-baseline.js \
  -e BASE_URL=https://api-staging.acmeworkflow.example \
  -e API_KEY=$(op read 'op://Acme/loadtest-staging/api_key')
```

## Running in CI

The `loadtest-pr.yml` workflow runs `smoke.js` on every PR. Heavier scenarios run on a nightly cron from the GitHub Actions ubuntu-latest runner — large enough for ~500 VUs without saturating the runner itself.

## Docs

- [Reading the results](./docs/reading-results.md)
- [Adding a new scenario](./docs/adding-scenarios.md)
- [Capacity gate thresholds](./docs/thresholds.md)
