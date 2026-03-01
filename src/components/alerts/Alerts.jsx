import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ALERT_COMPARATORS,
  ALERT_SEVERITIES,
  ALERT_STORAGE_KEYS,
  DEFAULT_ALERT_RULES,
} from '../../constants/alerts';
import { readJsonStorage, writeJsonStorage } from '../../utils/storage';

const GRAPH_LINE_OPTIONS = {
  'CPU Usage': ['Used', 'Requested', 'Limits'],
  'Memory Usage': ['Used', 'Requested', 'Limits'],
  'Network Usage': ['Used', 'Requested', 'Limits'],
  'Disk IOPS': ['Read', 'Write'],
};

const getDefaultRuleForm = () => ({
  name: '',
  graphName: 'CPU Usage',
  lineName: 'Used',
  comparator: '>',
  threshold: 80,
  severity: 'warning',
  cooldownMs: 5 * 60 * 1000,
  enabled: true,
});

const Alerts = () => {
  const [searchParams] = useSearchParams();
  const workspace = searchParams.get('workspace') || 'default';
  const project = searchParams.get('project') || 'frontend-app';

  const [rules, setRules] = useState(() =>
    readJsonStorage(ALERT_STORAGE_KEYS.rules, DEFAULT_ALERT_RULES)
  );
  const [incidents, setIncidents] = useState(() =>
    readJsonStorage(ALERT_STORAGE_KEYS.incidents, [])
  );
  const [ruleForm, setRuleForm] = useState(getDefaultRuleForm);
  const [selectedIncidentId, setSelectedIncidentId] = useState('');

  const persistRules = (next) => {
    setRules(next);
    writeJsonStorage(ALERT_STORAGE_KEYS.rules, next);
  };

  const persistIncidents = (next) => {
    setIncidents(next);
    writeJsonStorage(ALERT_STORAGE_KEYS.incidents, next);
  };

  const scopedIncidents = useMemo(
    () =>
      incidents
        .filter((item) => item.workspace === workspace && item.project === project)
        .sort((a, b) => b.triggeredAt - a.triggeredAt),
    [incidents, workspace, project]
  );

  const selectedIncident = scopedIncidents.find((item) => item.id === selectedIncidentId);

  const openCount = scopedIncidents.filter((item) => item.status === 'open').length;

  const handleRuleSubmit = (event) => {
    event.preventDefault();
    if (!ruleForm.name.trim()) {
      return;
    }
    const next = [
      ...rules,
      {
        id: `rule-${Date.now()}`,
        ...ruleForm,
        threshold: Number(ruleForm.threshold),
        cooldownMs: Number(ruleForm.cooldownMs),
      },
    ];
    persistRules(next);
    setRuleForm(getDefaultRuleForm());
  };

  const toggleRule = (ruleId) => {
    persistRules(
      rules.map((rule) =>
        rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule
      )
    );
  };

  const updateIncident = (incidentId, patch) => {
    const next = incidents.map((item) =>
      item.id === incidentId ? { ...item, ...patch } : item
    );
    persistIncidents(next);
  };

  const ruleGraphLines = GRAPH_LINE_OPTIONS[ruleForm.graphName] || ['Used'];

  return (
    <div className="mx-auto mt-4 w-[97%] rounded-[15px] border-2 border-gray-200 bg-white/70">
      <div className="flex flex-wrap items-center justify-between border-b border-gray-200 px-5 py-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Alerts & Incidents</h1>
          <p className="text-sm text-gray-600">
            Workspace: {workspace} | Project: {project} | {openCount} open incidents
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/metrics?${searchParams.toString()}`} className="text-blue-600">
            Go to Metrics
          </Link>
          <Link to={`/logs?${searchParams.toString()}`} className="text-blue-600">
            Go to Logs
          </Link>
        </div>
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-[1.1fr_1.4fr_1fr]">
        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-lg font-semibold text-gray-800">Create Alert Rule</h2>
          <form className="space-y-2" onSubmit={handleRuleSubmit}>
            <input
              className="w-full rounded border border-gray-300 p-2 text-sm"
              placeholder="Rule name"
              value={ruleForm.name}
              onChange={(event) =>
                setRuleForm((current) => ({ ...current, name: event.target.value }))
              }
            />
            <select
              className="w-full rounded border border-gray-300 p-2 text-sm"
              value={ruleForm.graphName}
              onChange={(event) =>
                setRuleForm((current) => ({
                  ...current,
                  graphName: event.target.value,
                  lineName: GRAPH_LINE_OPTIONS[event.target.value][0],
                }))
              }
            >
              {Object.keys(GRAPH_LINE_OPTIONS).map((graph) => (
                <option key={graph} value={graph}>
                  {graph}
                </option>
              ))}
            </select>
            <select
              className="w-full rounded border border-gray-300 p-2 text-sm"
              value={ruleForm.lineName}
              onChange={(event) =>
                setRuleForm((current) => ({ ...current, lineName: event.target.value }))
              }
            >
              {ruleGraphLines.map((line) => (
                <option key={line} value={line}>
                  {line}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <select
                className="rounded border border-gray-300 p-2 text-sm"
                value={ruleForm.comparator}
                onChange={(event) =>
                  setRuleForm((current) => ({
                    ...current,
                    comparator: event.target.value,
                  }))
                }
              >
                {ALERT_COMPARATORS.map((operator) => (
                  <option key={operator} value={operator}>
                    {operator}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="col-span-2 rounded border border-gray-300 p-2 text-sm"
                value={ruleForm.threshold}
                onChange={(event) =>
                  setRuleForm((current) => ({
                    ...current,
                    threshold: event.target.value,
                  }))
                }
              />
            </div>
            <select
              className="w-full rounded border border-gray-300 p-2 text-sm"
              value={ruleForm.severity}
              onChange={(event) =>
                setRuleForm((current) => ({ ...current, severity: event.target.value }))
              }
            >
              {ALERT_SEVERITIES.map((severity) => (
                <option key={severity} value={severity}>
                  Severity: {severity}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="w-full rounded border border-gray-300 p-2 text-sm"
              value={ruleForm.cooldownMs}
              onChange={(event) =>
                setRuleForm((current) => ({
                  ...current,
                  cooldownMs: event.target.value,
                }))
              }
              placeholder="Cooldown (ms)"
            />
            <button
              type="submit"
              className="w-full rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
            >
              Add Rule
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-lg font-semibold text-gray-800">Alert Rules</h2>
          <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
            {rules.map((rule) => (
              <div key={rule.id} className="rounded border border-gray-200 p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-gray-800">{rule.name}</p>
                    <p className="text-gray-600">
                      {rule.graphName} / {rule.lineName} {rule.comparator} {rule.threshold}
                    </p>
                    <p className="text-xs text-gray-500">
                      severity: {rule.severity} | cooldown: {Math.round(rule.cooldownMs / 1000)}s
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`rounded px-2 py-1 text-xs font-semibold ${
                      rule.enabled
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                    onClick={() => toggleRule(rule.id)}
                  >
                    {rule.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-lg font-semibold text-gray-800">Incidents</h2>
          <div className="max-h-[210px] space-y-2 overflow-y-auto pr-1">
            {scopedIncidents.map((incident) => (
              <button
                type="button"
                key={incident.id}
                onClick={() => setSelectedIncidentId(incident.id)}
                className={`w-full rounded border p-2 text-left text-sm ${
                  selectedIncidentId === incident.id
                    ? 'border-blue-400 bg-blue-50'
                    : 'border-gray-200'
                }`}
              >
                <p className="font-semibold text-gray-800">{incident.ruleName}</p>
                <p className="text-xs text-gray-600">
                  {incident.status} | {new Date(incident.triggeredAt).toLocaleString()}
                </p>
              </button>
            ))}
            {!scopedIncidents.length ? (
              <p className="text-sm text-gray-500">No incidents in this scope yet.</p>
            ) : null}
          </div>

          <div className="mt-3 rounded border border-gray-200 p-3">
            {selectedIncident ? (
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-gray-800">{selectedIncident.ruleName}</p>
                <p className="text-gray-600">
                  {selectedIncident.graphName} / {selectedIncident.lineName}: observed{' '}
                  {selectedIncident.observedValue} {selectedIncident.comparator}{' '}
                  {selectedIncident.threshold}
                </p>
                <p className="text-xs text-gray-500">
                  severity: {selectedIncident.severity} | status: {selectedIncident.status}
                </p>
                <textarea
                  className="h-20 w-full rounded border border-gray-300 p-2 text-sm"
                  value={selectedIncident.notes || ''}
                  onChange={(event) =>
                    updateIncident(selectedIncident.id, { notes: event.target.value })
                  }
                  placeholder="Incident notes"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800"
                    onClick={() =>
                      updateIncident(selectedIncident.id, {
                        status: 'acknowledged',
                        acknowledgedAt: Date.now(),
                      })
                    }
                  >
                    Acknowledge
                  </button>
                  <button
                    type="button"
                    className="rounded bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800"
                    onClick={() =>
                      updateIncident(selectedIncident.id, {
                        status: 'resolved',
                        resolvedAt: Date.now(),
                      })
                    }
                  >
                    Resolve
                  </button>
                  <Link
                    to={`/metrics?${searchParams.toString()}`}
                    className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800"
                  >
                    Open Metrics
                  </Link>
                  <Link
                    to={`/logs?${searchParams.toString()}&focusTs=${selectedIncident.focusTs}`}
                    className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800"
                  >
                    Open Logs
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Select an incident to view details.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Alerts;
