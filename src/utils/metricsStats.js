import { GRAPHS } from '../constants/metrics';

// Display order: what is being consumed first, reference lines last.
export const getOrderedLines = (graph) =>
  GRAPHS[graph.name].lines
    .map((name) => graph.graphLines.find((line) => line.name === name))
    .filter(Boolean);

// A point is near peak when it is within 10% of the line's highest value.
export const isNearPeak = (value, maxValue) => maxValue > 0 && value >= maxValue * 0.9;

export const countNearPeak = (graph) =>
  graph.graphLines.reduce((count, line) => {
    const maxValue = Math.max(...line.values.map((item) => item.value));
    return count + line.values.filter((item) => isNearPeak(item.value, maxValue)).length;
  }, 0);

export const getLineStats = (line) => {
  const values = line.values.map((item) => item.value);
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return {
    latest: values[values.length - 1],
    min: sorted[0],
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
    max: sorted[sorted.length - 1],
  };
};

export const getGraphRows = (graph) =>
  graph.graphLines.flatMap((line) =>
    line.values.map(({ timestamp, value }) => ({
      graph: graph.name,
      line: line.name,
      timestamp,
      isoTime: new Date(timestamp).toISOString(),
      value,
    }))
  );
