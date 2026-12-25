import { useState } from 'react';
import { ALERT_COMPARATORS, ALERT_SEVERITIES } from '../../constants/alerts';
import { GRAPHS, getLineLabel } from '../../constants/metrics';
import { describeCondition } from '../../utils/format';
import Dialog from '../ui/Dialog';

const COMPARATOR_LABELS = {
  '>': 'is above',
  '<': 'is below',
  '>=': 'is at or above',
  '<=': 'is at or below',
};
const SEVERITY_LABELS = { critical: 'Critical', warning: 'Warning', info: 'Info' };

const NEW_RULE = {
  name: '',
  graphName: 'CPU Usage',
  lineName: 'Used',
  comparator: '>',
  threshold: 50,
  severity: 'warning',
  cooldownMs: 5 * 60 * 1000,
};

const Field = ({ label, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="mb-1 block font-medium">{label}</span>
    {children}
  </label>
);

const RuleDialog = ({ rule, onSave, onClose }) => {
  const [form, setForm] = useState(() => {
    const source = rule ?? NEW_RULE;
    return {
      ...source,
      threshold: String(source.threshold),
      cooldownMinutes: String(source.cooldownMs / 60000),
    };
  });
  const [showErrors, setShowErrors] = useState(false);

  const set = (key) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const threshold = Number(form.threshold);
  const cooldownMinutes = Number(form.cooldownMinutes);
  const errors = {
    name: form.name.trim() ? '' : 'Name the rule so you can recognise its incidents.',
    threshold:
      form.threshold.trim() && Number.isFinite(threshold) ? '' : 'Enter a number to compare against.',
    cooldown:
      form.cooldownMinutes.trim() && cooldownMinutes >= 0 ? '' : 'Enter 0 or more minutes.',
  };
  const isValid = !Object.values(errors).some(Boolean);

  const submit = (event) => {
    event.preventDefault();
    if (!isValid) {
      setShowErrors(true);
      return;
    }
    onSave({
      name: form.name.trim(),
      graphName: form.graphName,
      lineName: form.lineName,
      comparator: form.comparator,
      threshold,
      severity: form.severity,
      cooldownMs: Math.round(cooldownMinutes * 60000),
    });
  };

  const errorText = (key) =>
    showErrors && errors[key] ? <span className="mt-1 block text-critical">{errors[key]}</span> : null;

  return (
    <Dialog label={rule ? 'Edit rule' : 'New rule'} onClose={onClose} className="max-w-lg">
      <form onSubmit={submit} noValidate>
        <h2 className="px-5 pt-5 text-lg font-semibold">{rule ? 'Edit rule' : 'New rule'}</h2>
        <div className="grid grid-cols-2 gap-4 px-5 py-4">
          <Field label="Name" className="col-span-2">
            <input
              autoFocus
              className="field"
              value={form.name}
              onChange={set('name')}
              placeholder="High CPU on checkout"
              aria-invalid={showErrors && Boolean(errors.name)}
            />
            {errorText('name')}
          </Field>
          <Field label="Metric">
            <select
              className="field"
              value={form.graphName}
              onChange={(event) => {
                const graphName = event.target.value;
                setForm((current) => ({
                  ...current,
                  graphName,
                  lineName: GRAPHS[graphName].lines.includes(current.lineName)
                    ? current.lineName
                    : GRAPHS[graphName].lines[0],
                }));
              }}
            >
              {Object.entries(GRAPHS).map(([name, { label }]) => (
                <option key={name} value={name}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Line">
            <select className="field" value={form.lineName} onChange={set('lineName')}>
              {GRAPHS[form.graphName].lines.map((line) => (
                <option key={line} value={line}>
                  {getLineLabel(line)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Condition">
            <select className="field" value={form.comparator} onChange={set('comparator')}>
              {ALERT_COMPARATORS.map((comparator) => (
                <option key={comparator} value={comparator}>
                  {COMPARATOR_LABELS[comparator]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`Threshold, in ${GRAPHS[form.graphName].rawUnit}`}>
            <input
              type="number"
              step="any"
              className="field"
              value={form.threshold}
              onChange={set('threshold')}
              aria-invalid={showErrors && Boolean(errors.threshold)}
            />
            {errorText('threshold')}
          </Field>
          <Field label="Severity">
            <select className="field" value={form.severity} onChange={set('severity')}>
              {ALERT_SEVERITIES.map((severity) => (
                <option key={severity} value={severity}>
                  {SEVERITY_LABELS[severity]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Wait before repeating, in minutes">
            <input
              type="number"
              min="0"
              step="any"
              className="field"
              value={form.cooldownMinutes}
              onChange={set('cooldownMinutes')}
              aria-invalid={showErrors && Boolean(errors.cooldown)}
            />
            {errorText('cooldown')}
          </Field>
        </div>
        <p className="mx-5 border-l-2 border-accent pl-3 text-muted">
          Opens an incident when: {describeCondition({ ...form, threshold })}.
        </p>
        <div className="mt-5 flex justify-end gap-2 border-t border-line px-5 py-3">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Save rule
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default RuleDialog;
