import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALERT_STORAGE_KEYS, DEFAULT_ALERT_RULES } from '../../constants/alerts';
import { useToast } from '../../hooks/toastContext';
import { useScope } from '../../hooks/useScope';
import { useStoredState } from '../../hooks/useStoredState';
import { formatAgo, formatDateTime, formatMetric } from '../../utils/format';
import PageHeader from '../ui/PageHeader';
import Segmented from '../ui/Segmented';
import SeverityTag from '../ui/SeverityTag';
import IncidentDetail from './IncidentDetail';
import RuleDialog from './RuleDialog';
import RulesTable from './RulesTable';

const NO_INCIDENTS = [];
const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
];

const Alerts = () => {
  const toast = useToast();
  const { workspace, project, linkTo } = useScope();
  const [rules, setRules] = useStoredState(ALERT_STORAGE_KEYS.rules, DEFAULT_ALERT_RULES);
  const [incidents, setIncidents] = useStoredState(ALERT_STORAGE_KEYS.incidents, NO_INCIDENTS);
  const [statusFilter, setStatusFilter] = useState('open');
  const [selectedId, setSelectedId] = useState(null);
  // null: closed, {}: new rule, a rule: editing it
  const [editing, setEditing] = useState(null);

  const scoped = useMemo(
    () =>
      incidents
        .filter((item) => item.workspace === workspace && item.project === project)
        .sort((a, b) => b.triggeredAt - a.triggeredAt),
    [incidents, workspace, project]
  );
  const openIncidents = scoped.filter((item) => item.status === 'open');
  const listed = statusFilter === 'all' ? scoped : scoped.filter((item) => item.status === statusFilter);
  // Falls back to the first listed one, but keeps a selection that just changed status.
  const selected = scoped.find((item) => item.id === selectedId) ?? listed[0];

  const updateIncident = (id, patch) => {
    setSelectedId(id);
    setIncidents((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const acknowledgeAll = () => {
    const ids = new Set(openIncidents.map((item) => item.id));
    const now = Date.now();
    setIncidents((current) =>
      current.map((item) =>
        ids.has(item.id) ? { ...item, status: 'acknowledged', acknowledgedAt: now } : item
      )
    );
    toast(`${ids.size} ${ids.size === 1 ? 'incident' : 'incidents'} acknowledged`, {
      label: 'Undo',
      onClick: () =>
        setIncidents((current) =>
          current.map((item) =>
            ids.has(item.id) && item.status === 'acknowledged'
              ? { ...item, status: 'open', acknowledgedAt: null }
              : item
          )
        ),
    });
  };

  const saveRule = (values) => {
    if (editing.id) {
      setRules((current) =>
        current.map((item) => (item.id === editing.id ? { ...item, ...values } : item))
      );
    } else {
      setRules((current) => [...current, { id: `rule-${Date.now()}`, enabled: true, ...values }]);
    }
    setEditing(null);
    toast('Rule saved');
  };

  const deleteRule = (rule) => {
    const index = rules.findIndex((item) => item.id === rule.id);
    setRules((current) => current.filter((item) => item.id !== rule.id));
    toast(`Deleted "${rule.name}"`, {
      label: 'Undo',
      onClick: () =>
        setRules((current) => [...current.slice(0, index), rule, ...current.slice(index)]),
    });
  };

  return (
    <>
      <PageHeader title="Alerts" detail={`${openIncidents.length} open in ${project}`}>
        {openIncidents.length > 1 ? (
          <button type="button" className="btn" onClick={acknowledgeAll}>
            Acknowledge all {openIncidents.length}
          </button>
        ) : null}
        <button type="button" className="btn btn-primary" onClick={() => setEditing({})}>
          New rule
        </button>
      </PageHeader>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid lg:min-h-[420px] lg:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label="Incidents" className="min-w-0">
            <div className="flex items-center overflow-x-auto px-4 py-3 md:px-6">
              <Segmented
                label="Incident status"
                value={statusFilter}
                onChange={(value) => {
                  setStatusFilter(value);
                  setSelectedId(null);
                }}
                options={STATUSES.map(({ value, label }) => {
                  const count =
                    value === 'all' ? scoped.length : scoped.filter((item) => item.status === value).length;
                  return {
                    value,
                    label: (
                      <>
                        {label} <span className="font-normal">{count}</span>
                      </>
                    ),
                  };
                })}
              />
            </div>

            {listed.length ? (
              <ul className="max-h-[520px] overflow-y-auto border-t border-line">
                {listed.map((incident) => {
                  const isSelected = selected?.id === incident.id;
                  return (
                    <li key={incident.id} className="border-b border-line last:border-b-0">
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedId(incident.id)}
                        className={`grid w-full grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-left -outline-offset-2 md:px-6 ${
                          isSelected ? 'bg-accent-soft' : 'hover:bg-canvas'
                        }`}
                      >
                        <span>
                          <SeverityTag severity={incident.severity} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{incident.ruleName}</span>
                          <span className="block truncate text-muted">
                            Reached {formatMetric(incident.graphName, incident.observedValue)}
                            {incident.notes ? `. ${incident.notes}` : ''}
                          </span>
                        </span>
                        <time
                          className="text-muted"
                          dateTime={new Date(incident.triggeredAt).toISOString()}
                          title={formatDateTime(incident.triggeredAt)}
                        >
                          {formatAgo(incident.triggeredAt)}
                        </time>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="border-t border-line px-4 py-12 text-muted md:px-6">
                {statusFilter === 'open' || statusFilter === 'all'
                  ? 'Nothing to handle here. Incidents open when a rule matches while the '
                  : `No ${statusFilter} incidents. New ones open from the `}
                <Link to={linkTo('/metrics')} className="text-link">
                  Metrics page
                </Link>
                {statusFilter === 'open' || statusFilter === 'all' ? ' is running.' : '.'}
              </p>
            )}
          </section>

          <section aria-label="Incident details" className="border-t border-line lg:border-l lg:border-t-0">
            {selected ? (
              <IncidentDetail key={selected.id} incident={selected} onUpdate={updateIncident} />
            ) : (
              <p className="px-4 py-5 text-muted md:px-6">
                Select an incident to see its timeline and notes.
              </p>
            )}
          </section>
        </div>

        <RulesTable
          rules={rules}
          onToggle={(rule) =>
            setRules((current) =>
              current.map((item) => (item.id === rule.id ? { ...item, enabled: !item.enabled } : item))
            )
          }
          onEdit={setEditing}
          onDelete={deleteRule}
          onCreate={() => setEditing({})}
        />
      </div>

      {editing ? (
        <RuleDialog
          rule={editing.id ? editing : null}
          onSave={saveRule}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
};

export default Alerts;
