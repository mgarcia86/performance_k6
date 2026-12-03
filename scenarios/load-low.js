import { commonThresholds, createHtmlSummary, runJourney } from '../lib/test-utils.js';

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '4m', target: 5 },
    { duration: '30s', target: 0 },
  ],
  thresholds: commonThresholds,
};

export default function () {
  runJourney();
}

export const handleSummary = createHtmlSummary('Teste de Carga Baixa do k6', 'load-low-report.html');
