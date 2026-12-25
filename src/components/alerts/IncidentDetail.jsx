import { Link } from 'react-router-dom';
import { useScope } from '../../hooks/useScope';
import { describeCondition, formatDateTime, formatDuration, formatMetric } from '../../utils/format';
import SeverityTag from '../ui/SeverityTag';

const IncidentDetail = ({ incident, onUpdate }) => {
  const { linkTo } = useScope();
  const events = [
    ['Opened', incident.triggeredAt],
    ['Acknowledged', incident.acknowledgedAt],
    ['Resolved', incident.resolvedAt],
  ].filter(([, ts]) => ts);

  return (
    <div className="space-y-5 px-4 py-5 md:px-6">
      <div>
        <SeverityTag severity={incident.severity} />
        <h2 className="mt-2 text-lg font-semibold">{incident.ruleName}</h2>
        <p className="mt-1">
          Reached{' '}
          <strong className="font-semibold">
            {formatMetric(incident.graphName, incident.observedValue)}
          </strong>
          . <span className="text-muted">Rule: {describeCondition(incident)}.</span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {incident.status === 'open' ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onUpdate(incident.id, { status: 'acknowledged', acknowledgedAt: Date.now() })}
          >
            Acknowledge
          </button>
        ) : null}
        {incident.status !== 'resolved' ? (
          <button
            type="button"
            className={`btn ${incident.status === 'acknowledged' ? 'btn-primary' : ''}`}
            onClick={() => onUpdate(incident.id, { status: 'resolved', resolvedAt: Date.now() })}
          >
            Resolve
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => onUpdate(incident.id, { status: 'open', acknowledgedAt: null, resolvedAt: null })}
          >
            Reopen
          </button>
        )}
        <Link className="btn" to={linkTo('/logs', { focusTs: incident.focusTs })}>
          View logs
        </Link>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-t border-line pt-4">
        {events.map(([label, ts], index) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd>
              {formatDateTime(ts)}
              {index > 0 ? (
                <span className="text-muted">, after {formatDuration(ts - incident.triggeredAt)}</span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>

      <label className="block">
        <span className="mb-1 block font-medium">Notes</span>
        <textarea
          className="field h-28 resize-y rounded-xl py-2"
          placeholder="What you found, what you changed"
          value={incident.notes || ''}
          onChange={(event) => onUpdate(incident.id, { notes: event.target.value })}
        />
        <span className="mt-1 block text-muted">Saved as you type, on this device.</span>
      </label>
    </div>
  );
};

export default IncidentDetail;
