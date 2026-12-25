import { GRAPHS, getLineLabel } from '../constants/metrics';

export const formatTime = (ts, withSeconds = true) =>
  new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
    hourCycle: 'h23',
  });

export const formatDateTime = (ts) =>
  `${new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${formatTime(ts)}`;

export const formatDuration = (ms) => {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return 'under a minute';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
};

export const formatAgo = (ts, now = Date.now()) =>
  now - ts < 60000 ? 'just now' : `${formatDuration(now - ts)} ago`;

export const formatMetric = (graphName, value) => {
  const graph = GRAPHS[graphName];
  if (!graph || !Number.isFinite(value)) return '-';
  const number = (value * graph.scale).toFixed(graph.digits);
  return graph.unit === '%' ? `${number}%` : `${number} ${graph.unit}`;
};

const COMPARATOR_WORDS = {
  '>': 'above',
  '<': 'below',
  '>=': 'at or above',
  '<=': 'at or below',
};

export const describeCondition = ({ graphName, lineName, comparator, threshold }) =>
  `${GRAPHS[graphName]?.label ?? graphName}, ${getLineLabel(lineName).toLowerCase()}, ${
    COMPARATOR_WORDS[comparator] ?? comparator
  } ${formatMetric(graphName, threshold)}`;
