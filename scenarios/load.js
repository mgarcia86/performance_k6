import { commonThresholds, createHtmlSummary, runJourney } from '../lib/test-utils.js';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 10 },
    { duration: '30s', target: 0 },
  ],
  thresholds: commonThresholds,
};

export default function () {
  runJourney();
}

export const handleSummary = createHtmlSummary('Teste de Carga do k6', 'load-report.html');
