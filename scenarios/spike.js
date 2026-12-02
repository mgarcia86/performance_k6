import { commonThresholds, createHtmlSummary, runJourney } from '../lib/test-utils.js';

export const options = {
  stages: [
    { duration: '30s', target: 1 },
    { duration: '5s', target: 15 },
    { duration: '1m', target: 15 },
    { duration: '5s', target: 1 },
    { duration: '30s', target: 0 },
  ],
  thresholds: commonThresholds,
};

export default function () {
  runJourney();
}

export const handleSummary = createHtmlSummary('k6 Spike Test', 'spike-report.html');
