import http from 'k6/http';
import { check, group, sleep } from 'k6';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export const options = {
  stages: [
    { duration: '30s', target: 1 },
    { duration: '30s', target: 5 },
    { duration: '1m', target: 5 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
    checks: ['rate>0.98'],
  },
};

export default function () {
  group('visita anônima', () => {
    const homepage = http.get(`${baseUrl}/`);
    check(homepage, {
      'página inicial responde com status 200': (response) =>
        response.status === 200,
    });

    sleep(1);

    const session = http.get(`${baseUrl}/api/auth/session`);
    check(session, {
      'sessão responde com status 200': (response) =>
        response.status === 200,
      'sessão retorna JSON': (response) =>
        (response.headers['Content-Type'] ||
          response.headers['content-type'] ||
          '')
          .toLowerCase()
          .includes('application/json'),
    });
  });

  sleep(1);
}
