import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { Counter, Rate, Trend } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/3.0.4/dist/bundle.js';

export const endpoints = new SharedArray('test endpoints', () =>
  JSON.parse(open('../data/endpoints.json')).filter(
    (endpoint) => !endpoint.requiredEnv || __ENV[endpoint.requiredEnv],
  ),
);

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const endpointDuration = new Trend('endpoint_duration', true);
export const endpointSuccess = new Rate('endpoint_success');
export const endpointRequests = new Counter('endpoint_requests');
export const availability = new Rate('availability');
export const http5xxRate = new Rate('http_5xx_rate');

export const commonThresholds = {
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
  availability: ['rate>=0.99'],
  http_5xx_rate: ['rate<0.01'],
  'endpoint_duration{category:api}': ['p(95)<=1000'],
  'endpoint_duration{category:write}': ['p(95)<=2000'],
};

export function runJourney() {
  for (const endpoint of endpoints) {
    const tags = { endpoint: endpoint.name, category: endpoint.category };
    const path = endpoint.requiredEnv
      ? endpoint.path.replace(
          `{${endpoint.requiredEnv.toLowerCase()}}`,
          encodeURIComponent(__ENV[endpoint.requiredEnv]),
        )
      : endpoint.path;
    const response = http.get(`${baseUrl}${path}`, { tags });
    const contentType =
      response.headers['Content-Type'] || response.headers['content-type'] || '';
    const checks = {
      [`${endpoint.name} returns ${endpoint.expectedStatus}`]: (result) =>
        result.status === endpoint.expectedStatus,
    };

    if (endpoint.expectedContentType) {
      checks[`${endpoint.name} returns expected content type`] = () =>
        contentType.toLowerCase().includes(endpoint.expectedContentType);
    }

    const passed = check(response, checks, tags);

    endpointDuration.add(response.timings.duration, tags);
    endpointSuccess.add(passed, tags);
    endpointRequests.add(1, tags);
    availability.add(response.status >= 200 && response.status < 400, tags);
    http5xxRate.add(response.status >= 500, tags);

    sleep(0.5);
  }
}

export function createHtmlSummary(title, defaultFilename) {
  return (data) => ({
    [__ENV.K6_REPORT_FILE || defaultFilename]: htmlReport(data, { title }),
  });
}
