export const TIME_RANGE_OPTIONS = [
  { label: 'Last 5 minutes', short: '5m', seconds: 60 * 5 },
  { label: 'Last 15 minutes', short: '15m', seconds: 60 * 15 },
  { label: 'Last 30 minutes', short: '30m', seconds: 60 * 30 },
  { label: 'Last 1 hour', short: '1h', seconds: 60 * 60 },
  { label: 'Last 3 hours', short: '3h', seconds: 60 * 60 * 3 },
  { label: 'Last 6 hours', short: '6h', seconds: 60 * 60 * 6 },
];

export const DEFAULT_TIME_RANGE_SECONDS = TIME_RANGE_OPTIONS[0].seconds;

export const REFRESH_INTERVAL_OPTIONS = [
  { label: 'Refresh off', ms: 0 },
  { label: 'Every 5 seconds', ms: 5000 },
  { label: 'Every 10 seconds', ms: 10000 },
  { label: 'Every 30 seconds', ms: 30000 },
];

export const DEFAULT_REFRESH_INTERVAL_MS = REFRESH_INTERVAL_OPTIONS[2].ms;
