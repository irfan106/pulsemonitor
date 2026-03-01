export const ALERT_STORAGE_KEYS = {
  rules: 'pulsemonitor.alertRules',
  incidents: 'pulsemonitor.incidents',
};

export const DEFAULT_ALERT_RULES = [
  {
    id: 'rule-cpu-used',
    name: 'High CPU Used',
    graphName: 'CPU Usage',
    lineName: 'Used',
    comparator: '>',
    threshold: 55,
    severity: 'critical',
    enabled: true,
    cooldownMs: 5 * 60 * 1000,
  },
  {
    id: 'rule-mem-used',
    name: 'High Memory Used',
    graphName: 'Memory Usage',
    lineName: 'Used',
    comparator: '>',
    threshold: 19000,
    severity: 'warning',
    enabled: true,
    cooldownMs: 5 * 60 * 1000,
  },
];

export const ALERT_SEVERITIES = ['critical', 'warning', 'info'];
export const ALERT_COMPARATORS = ['>', '<', '>=', '<='];
