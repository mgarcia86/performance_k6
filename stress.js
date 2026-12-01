import http from 'k6/http';

export const options = {
  stages: [
       { duration: '30s', target: 10 }, // 10 users over 30 seconds
       { duration: '1m', target: 30 },  // stay at 100 users for 1 minute
       { duration: '2m', target: 30 },  // stay at 100 users for 1 minute
       { duration: '30s', target: 0 }    // ramp down to 0 users
  ],
  thresholds: {
    http_req_failed: ['rate<0.03'], // less than 3% of requests should fail
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
  },
};

export default function () {
  const response = http.get(`${__ENV.BASE_URL}/`);

  if (response.status === 0 || response.status >= 400) {
    console.error(
      `Falha: status=${response.status}, erro=${response.error || 'sem detalhe'}`
    );
  }
}