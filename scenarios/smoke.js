import { commonThresholds, createHtmlSummary, runJourney } from '../lib/test-utils.js';

export const options = {
  vus: 2,
  duration: '1m',
  thresholds: commonThresholds,
};

export default function () {
  runJourney();
}

export const handleSummary = createHtmlSummary('Teste Smoke do k6', 'smoke-report.html');
