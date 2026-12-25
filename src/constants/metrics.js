// How each graph is labelled. `scale` converts stored values to the display unit;
// alert thresholds are stored and edited in `rawUnit`.
export const GRAPHS = {
  'CPU Usage': { label: 'CPU usage', unit: '%', rawUnit: '%', scale: 1, digits: 1, lines: ['Used', 'Requested', 'Limits'] },
  'Memory Usage': { label: 'Memory usage', unit: 'GB', rawUnit: 'MB', scale: 1 / 1024, digits: 1, lines: ['Used', 'Requested', 'Limits'] },
  'Network Usage': { label: 'Network usage', unit: 'Mbps', rawUnit: 'Mbps', scale: 1, digits: 0, lines: ['Used', 'Requested', 'Limits'] },
  'Disk IOPS': { label: 'Disk IOPS', unit: 'IOPS', rawUnit: 'IOPS', scale: 1, digits: 1, lines: ['Read', 'Write'] },
};

export const getLineLabel = (name) => (name === 'Limits' ? 'Limit' : name);

// Used/Requested pair checked for color-blind separation and 3:1 contrast on white, and kept
// away from the red and amber that mean "alert". Limits is a reference line, so it is neutral.
const PRIMARY_LINE = { color: '#2454E6', fill: 'rgba(36, 84, 230, 0.08)' };
const SECONDARY_LINE = { color: '#12A08C' };

export const LINE_STYLES = {
  Used: PRIMARY_LINE,
  Requested: SECONDARY_LINE,
  Limits: { color: '#7A849F', dash: [5, 4] },
  Read: PRIMARY_LINE,
  Write: SECONDARY_LINE,
};

// Canvas cannot read Tailwind classes, so these repeat the tokens in tailwind.config.js.
export const CHART_COLORS = {
  surface: '#FFFFFF',
  ink: '#131C3D',
  muted: '#56607F',
  grid: '#E9EDF6',
  axis: '#C3CBDD',
  critical: '#C0241C',
  warning: '#8F5400',
  incident: '#D93328',
};
