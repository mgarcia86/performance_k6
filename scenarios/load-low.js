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

export const handleSummary = createHtmlSummary('k6 Low Load Test', 'load-low-report.html');
