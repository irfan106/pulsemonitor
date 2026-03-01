const compare = (value, comparator, threshold) => {
  switch (comparator) {
    case '>':
      return value > threshold;
    case '<':
      return value < threshold;
    case '>=':
      return value >= threshold;
    case '<=':
      return value <= threshold;
    default:
      return false;
  }
};

const getLatestValue = (metricsData, graphName, lineName) => {
  const graph = metricsData.find((item) => item.name === graphName);
  const line = graph?.graphLines?.find((item) => item.name === lineName);
  const values = line?.values || [];
  return values.length ? values[values.length - 1] : null;
};

const canTrigger = (rule, incidents, nowTs, workspace, project) => {
  const latest = incidents
    .filter(
      (item) =>
        item.ruleId === rule.id &&
        item.workspace === workspace &&
        item.project === project
    )
    .sort((a, b) => b.triggeredAt - a.triggeredAt)[0];

  if (!latest) {
    return true;
  }
  return nowTs - latest.triggeredAt >= rule.cooldownMs;
};

export const evaluateAlertRules = ({
  metricsData,
  rules,
  incidents,
  nowTs,
  workspace,
  project,
}) => {
  const newIncidents = [];

  rules.forEach((rule) => {
    if (!rule.enabled) {
      return;
    }
    const latest = getLatestValue(metricsData, rule.graphName, rule.lineName);
    if (!latest) {
      return;
    }
    const didMatch = compare(latest.value, rule.comparator, rule.threshold);
    if (!didMatch) {
      return;
    }
    if (!canTrigger(rule, incidents, nowTs, workspace, project)) {
      return;
    }

    newIncidents.push({
      id: `incident-${rule.id}-${nowTs}-${Math.floor(Math.random() * 1000)}`,
      ruleId: rule.id,
      ruleName: rule.name,
      graphName: rule.graphName,
      lineName: rule.lineName,
      observedValue: latest.value,
      threshold: rule.threshold,
      comparator: rule.comparator,
      severity: rule.severity,
      status: 'open',
      workspace,
      project,
      triggeredAt: nowTs,
      focusTs: latest.timestamp,
      notes: '',
      acknowledgedAt: null,
      resolvedAt: null,
    });
  });

  return newIncidents;
};
