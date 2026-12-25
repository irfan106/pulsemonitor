export const LOG_LEVELS = [
  { value: 'error', label: 'Error', mark: 'bg-critical-mark', text: 'text-critical' },
  { value: 'warn', label: 'Warning', mark: 'bg-warn-mark', text: 'text-warn' },
  { value: 'info', label: 'Info', mark: 'bg-line-strong', text: 'text-muted' },
  { value: 'debug', label: 'Debug', mark: 'bg-line', text: 'text-muted' },
];

export const LEVEL_BY_VALUE = Object.fromEntries(LOG_LEVELS.map((level) => [level.value, level]));

// "timeout -healthz" keeps lines containing "timeout" and drops lines containing "healthz".
export const parseSearch = (query) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return {
    include: words.filter((word) => !word.startsWith('-')),
    exclude: words.filter((word) => word.startsWith('-') && word.length > 1).map((word) => word.slice(1)),
  };
};

export const matchesSearch = (log, { include, exclude }) => {
  const text = `${log.source} ${log.message}`.toLowerCase();
  return include.every((word) => text.includes(word)) && !exclude.some((word) => text.includes(word));
};

// Splits text into [{ text, isMatch }] so matches can be highlighted.
export const splitMatches = (text, words) => {
  if (!words.length) return [{ text, isMatch: false }];
  const pattern = words
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length)
    .join('|');
  return text
    .split(new RegExp(`(${pattern})`, 'gi'))
    .map((part, index) => ({ text: part, isMatch: index % 2 === 1 }))
    .filter((part) => part.text);
};

export const findNearestLog = (logs, timestamp) =>
  logs.reduce(
    (nearest, log) =>
      !nearest || Math.abs(log.timestamp - timestamp) < Math.abs(nearest.timestamp - timestamp)
        ? log
        : nearest,
    null
  );

export const mergeLogs = (older, newer) => {
  const known = new Set(older.map((log) => log.id));
  return [...older, ...newer.filter((log) => !known.has(log.id))];
};
