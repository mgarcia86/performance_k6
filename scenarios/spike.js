import { commonThresholds, createHtmlSummary, runJourney } from '../lib/test-utils.js';

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '5s', target: 50 },
    { duration: '5m', target: 50 },
    { duration: '30s', target: 0 },
  ],
  thresholds: commonThresholds,
};

export default function () {
  runJourney();
}

export const handleSummary = createHtmlSummary('Teste de Pico do k6', 'spike-report.html');
