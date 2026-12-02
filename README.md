# k6 performance tests

The `scenarios/` directory contains separate test profiles:

- `smoke.js`: quick availability and response validation with one VU.
- `load.js`: gradual ramp-up, steady expected load, and ramp-down.
- `stress.js`: gradually increases load to help identify capacity limits.
- `spike.js`: rapidly jumps to a short burst of load, then ramps down.

All scenarios run the same anonymous journey: request the homepage and then
`/api/auth/session`. The endpoint list is loaded once and shared between VUs
with `SharedArray` from `data/endpoints.json`. Update that file with routes and
expected status codes for the application under test.

The shared helper records per-endpoint duration (`endpoint_duration`), success
rate (`endpoint_success`), and request count (`endpoint_requests`). The default
thresholds require a P95 below 500 ms and less than 1% failed requests. Treat
these as example SLOs and adjust them to the service's agreed targets.

Run a scenario against a local or authorized staging/preview deployment:

```sh
BASE_URL=http://127.0.0.1:3000 k6 run scenarios/smoke.js
BASE_URL=http://127.0.0.1:3000 k6 run scenarios/load.js
```

By default, the scripts target `http://localhost:3000`. Stress and spike
profiles are intentionally bounded, but should still only be run against
systems you own or are explicitly authorized to test. Do not run them against
production without approval from the service owner.

Each scenario creates an HTML summary in the repository root. Override the
filename with `K6_REPORT_FILE`:

```sh
BASE_URL=http://127.0.0.1:3000 \
K6_REPORT_FILE=smoke-report.html \
k6 run scenarios/smoke.js
```

The GitHub Actions workflow is manually triggered from **Actions → k6
performance tests → Run workflow**. Choose a scenario, provide an authorized
staging/preview base URL, and confirm authorization; the HTML report is uploaded
as a workflow artifact, including when thresholds fail (if k6 produced the
report).
