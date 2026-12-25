const STYLES = {
  critical: 'bg-critical-soft text-critical',
  warning: 'bg-warn-soft text-warn',
  info: 'bg-canvas text-muted',
};
const LABELS = { critical: 'Critical', warning: 'Warning', info: 'Info' };

const SeverityTag = ({ severity }) => (
  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STYLES[severity] ?? STYLES.info}`}>
    {LABELS[severity] ?? severity}
  </span>
);

export default SeverityTag;
