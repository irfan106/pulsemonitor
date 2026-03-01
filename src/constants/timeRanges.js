export const TIME_RANGE_OPTIONS = [
  { label: 'Last 5 minutes', seconds: 60 * 5 },
  { label: 'Last 15 minutes', seconds: 60 * 15 },
  { label: 'Last 30 minutes', seconds: 60 * 30 },
  { label: 'Last 1 hour', seconds: 60 * 60 },
  { label: 'Last 3 hours', seconds: 60 * 60 * 3 },
  { label: 'Last 6 hours', seconds: 60 * 60 * 6 },
];

export const DEFAULT_TIME_RANGE_SECONDS = TIME_RANGE_OPTIONS[0].seconds;

export const REFRESH_INTERVAL_OPTIONS = [
  { label: 'No auto refresh', ms: 0 },
  { label: '5 seconds', ms: 5000 },
  { label: '10 seconds', ms: 10000 },
  { label: '30 seconds', ms: 30000 },
];

export const DEFAULT_REFRESH_INTERVAL_MS = REFRESH_INTERVAL_OPTIONS[2].ms;
