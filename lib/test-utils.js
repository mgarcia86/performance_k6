import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';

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
  return (data) => {
    const metrics = data.metrics;
    const failedRate = metrics.http_req_failed?.values.rate;
    const p95Duration = metrics.http_req_duration?.values['p(95)'];
    const requestCount = metrics.http_reqs?.values.count;
    const requestRate = metrics.http_reqs?.values.rate;
    const checksRate = metrics.checks?.values.rate;
    const checksPassed = metrics.checks?.values.passes;
    const checksFailed = metrics.checks?.values.fails;
    const vusPeak = metrics.vus?.values.max;
    const vusMax = metrics.vus_max?.values.max;
    const formatNumber = (value, digits = 2) =>
      Number.isFinite(value) ? value.toFixed(digits) : 'N/D';
    const formatPercent = (value) =>
      Number.isFinite(value) ? `${(value * 100).toFixed(2)}%` : 'N/D';

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    body{font-family:Arial,sans-serif;margin:2rem auto;max-width:900px;padding:0 1rem;color:#172033}
    h1{color:#152b4a}table{border-collapse:collapse;width:100%;margin-top:1.5rem}
    th,td{border:1px solid #d6deea;padding:.8rem;text-align:left}
    th{background:#edf3fa}caption{text-align:left;font-size:1.1rem;font-weight:bold;margin-bottom:.5rem}
    .note{color:#526174;line-height:1.5}
  </style>
</head>
<body>
  <h1>${title}</h1>
  <p class="note">Resumo das métricas principais da execução. N/D significa que a métrica não foi registrada.</p>
  <table>
    <caption>Resultados</caption>
    <thead><tr><th>Métrica</th><th>Resultado</th><th>Referência</th></tr></thead>
    <tbody>
      <tr><td>Requisições com falha</td><td>${formatPercent(failedRate)}</td><td>Abaixo de 1%</td></tr>
      <tr><td>Duração das requisições (P95)</td><td>${formatNumber(p95Duration)} ms</td><td>Até 1.000 ms</td></tr>
      <tr><td>Total de requisições / vazão</td><td>${formatNumber(requestCount, 0)} / ${formatNumber(requestRate)} req/s</td><td>Informativo</td></tr>
      <tr><td>Checks aprovados</td><td>${formatPercent(checksRate)} (${formatNumber(checksPassed, 0)} passaram; ${formatNumber(checksFailed, 0)} falharam)</td><td>100%</td></tr>
      <tr><td>VUs ativos (pico) / VUs máximos configurados</td><td>${formatNumber(vusPeak, 0)} / ${formatNumber(vusMax, 0)}</td><td>Informativo</td></tr>
    </tbody>
  </table>
</body>
</html>`;

    return {
      [__ENV.K6_REPORT_FILE || defaultFilename]: html,
    };
  };
}
