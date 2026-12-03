# k6 performance tests

These profiles implement the initial capacity matrix. VUs and durations are
starting targets for authorized local/staging/preview environments, not a
forecast of production traffic.

| Profile | Load shape | Approx. duration | Purpose |
| --- | --- | --- | --- |
| `smoke.js` | 2 VUs | 2 min | Validate the environment and read-only journey |
| `load-low.js` | Ramp to 5, hold, ramp down | 5 min | Establish a low-load baseline |
| `load.js` | Ramp to 10, hold, ramp down | 2 min | Evaluate medium/expected load |
| `load-elevated.js` | Ramp to 25, hold, ramp down | 5 min | Find bottlenecks at elevated load |
| `stress.js` | Progressive stages up to 100 VUs | about 6 min | Observe behavior as load increases |
| `spike.js` | 5 to 50 VUs in 5 sec, hold, ramp down | about 6 min | Simulate a sudden traffic increase |

The shared read-only journey is configured in `data/endpoints.json` and
executed by `lib/test-utils.js`. It requests the homepage, planner, tips list,
optional article, auth session, and vehicle catalog. The article request runs
only when `ARTICLE_SLUG` names a published article. The vehicle catalog path is
`/api/vehicles/catalog`.

The helper records request duration, expected-status success, availability,
5xx rate, and request count tagged by endpoint. Initial thresholds are:

- Availability at least 99%.
- HTTP 5xx rate below 1%.
- Failed requests below 1%.
- Checks above 99%.
- API P95 at most 1 second.

These are initial SLO candidates; agree and tune them with the service owner.
The write-category P95 threshold is a guard for future write endpoints; the
current read-only endpoint list produces no write samples. The current HTTP
profiles do not measure database integrity or browser Core Web Vitals. In
particular, HTTP request duration is not LCP, INP, or CLS. Those require
browser-based tests.

## Run locally

The default base URL is `http://localhost:3000`. Start the application first,
then run one profile:

```sh
BASE_URL=http://127.0.0.1:3000 k6 run scenarios/smoke.js
BASE_URL=http://127.0.0.1:3000 ARTICLE_SLUG=published-slug k6 run scenarios/load.js
```

In shells that do not support multiple inline assignments in that form, export
the variables first:

```sh
export BASE_URL=http://127.0.0.1:3000
export ARTICLE_SLUG=published-slug
k6 run scenarios/smoke.js
```

Each profile generates an HTML report. Override its filename with
`K6_REPORT_FILE` if needed.

## GitHub Actions

The workflow is manually triggered from **Actions → k6 performance tests → Run
workflow**. Choose a profile, provide an authorized staging/preview URL, and
confirm authorization. `ARTICLE_SLUG` is optional. The HTML report is uploaded
as an artifact, including when a threshold fails (if k6 generated the report).

## Safety and coverage boundaries

Run stress and spike only against systems you own or are explicitly authorized
to test. Prefer a staging environment with isolated test data and
the same relevant capacity settings as production. The workflow asks for
authorization but cannot verify that the supplied URL is actually staging.

The current journey intentionally uses only GET requests. It does not call
Google Maps, register users, send emails, calculate routes, or save plans:
those actions need an application-level mock for external providers, dedicated
test accounts/data, and safe cleanup/idempotency before they can be load-tested.
Do not point these profiles at production or a shared database without explicit
approval.

The endpoints currently test server responses, not a full browser navigation:
they do not download all client assets or simulate user clicks. The article CTA,
signup/login, save-planning flow, and browser LCP/INP/CLS need dedicated browser
and test-data setup before being considered covered. The current article CTA in
the application links to `/`; update/confirm the product behavior before
asserting that it should link to `/planejar`.
