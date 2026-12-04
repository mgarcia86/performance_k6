import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/3.0.4/dist/bundle.js';

export const endpoints = new SharedArray('test endpoints', () =>
  JSON.parse(open('../data/endpoints.json')).filter(
    (endpoint) => !endpoint.requiredEnv || __ENV[endpoint.requiredEnv],
  ),
);

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const commonThresholds = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<=1000'],
  checks: ['rate==1'],
};

export function runJourney() {
  for (const endpoint of endpoints) {
    const tags = { endpoint: endpoint.name };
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

    check(response, checks, tags);

    sleep(0.5);
  }
}

export function createHtmlSummary(title, defaultFilename) {
  return (data) => ({
    [__ENV.K6_REPORT_FILE || defaultFilename]: htmlReport(data, { title }),
  });
}
