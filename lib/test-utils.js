import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/3.0.4/dist/bundle.js';

export const endpoints = new SharedArray('test endpoints', () =>
  JSON.parse(open('../data/endpoints.json')),
);

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const endpointDuration = new Trend('endpoint_duration', true);
export const endpointSuccess = new Rate('endpoint_success');
export const endpointRequests = new Counter('endpoint_requests');

export const commonThresholds = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<500'],
  checks: ['rate>0.99'],
  'endpoint_duration{endpoint:homepage}': ['p(95)<500'],
  'endpoint_duration{endpoint:auth_session}': ['p(95)<500'],
  'endpoint_success{endpoint:homepage}': ['rate>0.99'],
  'endpoint_success{endpoint:auth_session}': ['rate>0.99'],
};

export function runJourney() {
  for (const endpoint of endpoints) {
    const tags = { endpoint: endpoint.name };
    const response = http.get(`${baseUrl}${endpoint.path}`, { tags });
    const passed = check(
      response,
      {
        [`${endpoint.name} returns ${endpoint.expectedStatus}`]: (result) =>
          result.status === endpoint.expectedStatus,
      },
      tags,
    );

    endpointDuration.add(response.timings.duration, tags);
    endpointSuccess.add(passed, tags);
    endpointRequests.add(1, tags);

    sleep(0.5);
  }
}

export function createHtmlSummary(title, defaultFilename) {
  return (data) => ({
    [__ENV.K6_REPORT_FILE || defaultFilename]: htmlReport(data, { title }),
  });
}
