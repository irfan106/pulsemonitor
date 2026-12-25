// Mock telemetry. Everything is derived from the timestamp and the scope, so the same
// moment always returns the same data: refreshing a chart slides it instead of redrawing it,
// and following a chart point into the logs shows lines from that same moment.

const DEFAULT_SCOPE = { workspace: 'default', project: 'frontend-app' };

const hashText = (text) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
};

// Repeatable pseudo-random number in [0, 1) for a seed and an integer.
const randomAt = (seed, n) => {
  let h = Math.imul(seed ^ n, 2654435761);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const smoothNoise = (seed, x) => {
  const i = Math.floor(x);
  const f = x - i;
  const eased = f * f * (3 - 2 * f);
  return randomAt(seed, i) * (1 - eased) + randomAt(seed, i + 1) * eased;
};

const OCTAVES = [
  { period: 45 * 60000, weight: 0.4 },
  { period: 11 * 60000, weight: 0.3 },
  { period: 150000, weight: 0.16 },
  { period: 25000, weight: 0.09 },
  { period: 7000, weight: 0.05 },
];

// Load-like curve in [0, 1]: slow drift with short bursts on top.
const loadAt = (seed, ts) => {
  const total = OCTAVES.reduce(
    (sum, { period, weight }, i) => sum + weight * smoothNoise(seed + i * 101, ts / period),
    0
  );
  return Math.min(1, Math.max(0, (total - 0.5) * 1.9 + 0.5));
};

const seedFor = (scope, name) =>
  hashText(`${scope.workspace}/${scope.project}/${name}`);

/* ---------------------------------- Logs ---------------------------------- */

const PROJECT_DETAILS = {
  'frontend-app': {
    routes: ['/', '/products', '/products/4821', '/cart', '/checkout', '/account/orders'],
    services: ['payments-api', 'catalog', 'session-store'],
    tables: ['sessions', 'products'],
    jobs: ['sitemap-refresh', 'image-cache-warmup'],
  },
  'payments-api': {
    routes: ['/v1/charges', '/v1/refunds', '/v1/customers', '/v1/webhooks', '/v1/payouts'],
    services: ['card-gateway', 'ledger', 'fraud-check'],
    tables: ['charges', 'ledger_entries', 'refunds'],
    jobs: ['settle-payouts', 'retry-webhooks'],
  },
  'analytics-worker': {
    routes: ['/ingest', '/ingest/batch', '/reports/daily', '/healthz'],
    services: ['event-queue', 'warehouse', 'object-store'],
    tables: ['events_raw', 'daily_rollup'],
    jobs: ['daily-rollup', 'compact-partitions'],
  },
};

const SLOT_MS = 1200;

const buildMessage = (level, project, rand) => {
  const details = PROJECT_DETAILS[project] || PROJECT_DETAILS['frontend-app'];
  const pick = (list, n) => list[Math.floor(rand(n) * list.length)];
  const between = (min, max, n) => Math.round(min + rand(n) * (max - min));
  const route = pick(details.routes, 11);
  const service = pick(details.services, 12);
  const table = pick(details.tables, 13);
  const acceptsPost = /cart|checkout|v1|ingest/.test(route);
  const method = acceptsPost && rand(14) > 0.5 ? 'POST' : 'GET';

  const templates = {
    error: [
      () => `${method} ${route} 503 in ${between(3000, 5200, 20)}ms: ${service} timed out`,
      () =>
        `${method} ${route} 500 in ${between(20, 180, 20)}ms\nTypeError: Cannot read properties of undefined (reading 'items')\n    at buildResponse (/app/dist/handlers/response.js:118:22)\n    at async handle (/app/dist/server.js:64:5)`,
      () => `Connection to ${service} refused after 3 attempts`,
    ],
    warn: [
      () => `Slow query on ${table}: ${between(520, 1900, 20)}ms, budget is 500ms`,
      () => `Retrying request to ${service}, attempt ${between(2, 3, 20)} of 3`,
      () => `${method} ${route} 429 in ${between(2, 9, 20)}ms: rate limit reached for client ${between(1000, 9999, 21)}`,
    ],
    info: [
      () => `${method} ${route} 200 in ${between(12, 240, 20)}ms`,
      () => `${method} ${route} 200 in ${between(12, 240, 20)}ms`,
      () => `GET ${route} 304 in ${between(3, 20, 20)}ms`,
      () => `Job ${pick(details.jobs, 20)} finished in ${between(2, 48, 21)}s`,
    ],
    debug: [
      () => `Took connection from ${table} pool, ${between(3, 18, 20)} of 20 in use`,
      () => `Cache miss for ${route}, reading from ${service}`,
    ],
  };
  return pick(templates[level], 10)();
};

const getSlotLogs = (scope, seed, cpuSeed, slot) => {
  const load = loadAt(cpuSeed, slot * SLOT_MS);
  const roll = randomAt(seed, slot);
  let count = 1;
  if (roll < 0.25) count = 0;
  else if (load > 0.7 && roll > 0.5) count = 2;

  return Array.from({ length: count }, (_, i) => {
    const lineSeed = hashText(`${seed}:${slot}:${i}`);
    const rand = (n) => randomAt(lineSeed, n);
    const errorShare = 0.008 + load * load * 0.05;
    const levelRoll = rand(1);
    let level = 'info';
    if (levelRoll < errorShare) level = 'error';
    else if (levelRoll < errorShare * 3.5) level = 'warn';
    else if (levelRoll > 0.78) level = 'debug';

    return {
      id: `${slot}-${i}`,
      timestamp: Math.floor((slot + (i + rand(2)) / count) * SLOT_MS),
      level,
      source: `${scope.project}-${1 + Math.floor(rand(3) * 3)}`,
      message: buildMessage(level, scope.project, rand),
    };
  });
};

const getLogsBetween = ({ startTs, endTs, limit, scope }) => {
  const seed = seedFor(scope, 'logs');
  const cpuSeed = seedFor(scope, 'CPU Usage/Used');
  const firstSlot = Math.floor(startTs / SLOT_MS);
  const logs = [];
  for (let slot = Math.floor(endTs / SLOT_MS); slot >= firstSlot && logs.length < limit; slot -= 1) {
    getSlotLogs(scope, seed, cpuSeed, slot)
      .reverse()
      .forEach((log) => {
        if (log.timestamp >= startTs && log.timestamp <= endTs) logs.push(log);
      });
  }
  return logs.slice(0, limit);
};

const respond = (getValue) =>
  new Promise((resolve) => {
    setTimeout(() => resolve(getValue()), 200 + Math.random() * 500);
  });

export class MimicLogs {
  /**
   * Newest first: up to `limit` lines between startTs and endTs.
   * @returns {Promise<{id: string; timestamp: number; level: string; source: string; message: string}[]>}
   */
  static fetchPreviousLogs({ startTs, endTs, limit, scope = DEFAULT_SCOPE }) {
    return respond(() => getLogsBetween({ startTs, endTs, limit, scope }));
  }

  /** Calls back once per line written after `since`. Returns an unsubscribe function. */
  static subscribeToLiveLogs(callback, { scope = DEFAULT_SCOPE, since = Date.now() } = {}) {
    let lastTs = since;
    const interval = setInterval(() => {
      const now = Date.now();
      const logs = getLogsBetween({ startTs: lastTs + 1, endTs: now, limit: 500, scope });
      lastTs = now;
      logs.reverse().forEach(callback);
    }, 400);
    return () => clearInterval(interval);
  }
}

/* --------------------------------- Metrics -------------------------------- */

const STEP_BY_WINDOW = [
  [60 * 5, 1],
  [60 * 15, 5],
  [60 * 30, 15],
  [60 * 60, 30],
  [60 * 60 * 3, 60],
  [60 * 60 * 6, 300],
  [60 * 60 * 12, 600],
  [60 * 60 * 24, 900],
  [60 * 60 * 24 * 2, 1800],
  [60 * 60 * 24 * 7, 3600],
  [60 * 60 * 24 * 30, 21600],
];

const getStepSize = (startTs, endTs) => {
  const seconds = (endTs - startTs) / 1000;
  const match =
    STEP_BY_WINDOW.find(([window]) => window > seconds) ||
    STEP_BY_WINDOW[STEP_BY_WINDOW.length - 1];
  return match[1];
};

const SHAPES = {
  // Actual consumption.
  load: loadAt,
  // Requests change in steps, when something scales up or down.
  steps: (seed, ts) => randomAt(seed, Math.floor(ts / (14 * 60000))),
  // Limits are configuration, so they hold still.
  constant: (seed) => randomAt(seed, 1),
};

const GRAPH_CONFIG = [
  { name: 'CPU Usage', peak: 100 },
  { name: 'Memory Usage', peak: 32768 },
  { name: 'Network Usage', peak: 512 },
  {
    name: 'Disk IOPS',
    peak: 25,
    lines: [
      ['Read', 80, 100, 'load'],
      ['Write', 10, 60, 'load'],
    ],
  },
];

const RESOURCE_LINES = [
  ['Limits', 88, 100, 'constant'],
  ['Requested', 60, 85, 'steps'],
  ['Used', 10, 60, 'load'],
];

export class MimicMetrics {
  static fetchMetrics({ startTs, endTs, scope = DEFAULT_SCOPE }) {
    const stepMs = getStepSize(startTs, endTs) * 1000;
    const firstTs = Math.ceil(startTs / stepMs) * stepMs;

    return respond(() =>
      GRAPH_CONFIG.map(({ name, peak, lines = RESOURCE_LINES }) => ({
        name,
        graphLines: lines.map(([lineName, min, max, shape]) => {
          const seed = seedFor(scope, `${name}/${lineName}`);
          const values = [];
          for (let ts = firstTs; ts <= endTs; ts += stepMs) {
            const percent = min + (max - min) * SHAPES[shape](seed, ts);
            values.push({ timestamp: ts, value: Math.round(percent * peak) / 100 });
          }
          return { name: lineName, values };
        }),
      }))
    );
  }
}
