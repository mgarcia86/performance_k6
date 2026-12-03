import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const connectionRefused = new Counter('connection_refused');

export const options = {
  stages: [
       { duration: '30s', target: 5 }, // 10 usuários por 30 segundoss
       { duration: '1m', target: 10 },  // manter até 100 usuários por 1 minuto
       { duration: '2m', target: 10 },  // manter até 100 usuários por 2 minutos
       { duration: '30s', target: 0 }   // baixar para 0 usuários
  ],
  thresholds: {
    http_req_failed: ['rate<0.03'], // menos de 3% de falhas
    http_req_duration: ['p(95)<1000'], // 95% das requisições devem durar < 1000ms

    checks: ['rate>0.97'],
    connection_refused: ['count==0'],
  },
};

const baseUrl = __ENV.BASE_URL || "http://localhost:3000";

export default function () {
  const response = http.get(`${baseUrl}/`);

  if (response.status === 0 || response.status >= 400) {
    console.error(
      `Falha: status=${response.status}, erro=${response.error || 'sem detalhe'}`
    );
  }

  check(response, {
  'status HTTP esperado': (r) => r.status >= 200 && r.status < 400,
});

    if (
    response.status === 0 &&
    typeof response.error === 'string' &&
    response.error.includes('connection refused')
    ) {
    connectionRefused.add(1);
    }
}