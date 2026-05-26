# Reading the results

## k6's terminal output

After a run, k6 prints a summary like:

```
http_req_duration..............: avg=85ms  min=42ms p(95)=210ms p(99)=380ms
http_req_failed................: 0.04%
iterations.....................: 18420
```

Key things to check:

1. **Did any threshold fail?** k6 marks failed thresholds with `✗` and exits non-zero. CI fails if anything is `✗`.
2. **p(95) vs p(99)** — gap > 3x means tail-latency problems. Check if a small subset of requests is hitting a slow path.
3. **`http_req_failed` rate** — anything over 0.1% in steady state needs investigation.

## Tagged metrics

Each scenario tags its requests so you can split metrics by endpoint:

```
http_req_duration{name:trigger-run} ... p(95)=210ms
http_req_duration{name:burst-poll}  ... p(95)=45ms
```

Use the `--summary-trend-stats="avg,min,med,p(95),p(99),p(99.9),max"` flag for richer percentiles.

## Custom metrics

`workflows-engine-burst.js` defines a `drain_time_ms` Trend metric — this is the scenario's primary signal, not request latency. Read it from the summary output's "Trend" section.

## CI artifact

CI uploads `results/<scenario>.json` (the JSON summary) as a build artifact. Compare across runs by downloading two and diffing — there's a `scripts/diff-results.sh` helper in the repo.
