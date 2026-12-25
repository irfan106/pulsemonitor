import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { CHART_COLORS, GRAPHS, LINE_STYLES, getLineLabel } from '../../constants/metrics';
import { alertMarksPlugin, crosshairPlugin } from '../../utils/chartPlugins';
import { formatMetric, formatTime } from '../../utils/format';
import { countNearPeak, getOrderedLines, isNearPeak } from '../../utils/metricsStats';
import Icon from '../ui/Icon';

const PLUGINS = [alertMarksPlugin, crosshairPlugin];

const getIncidentIndexes = (incidents, timestamps) => {
  const first = timestamps[0];
  const last = timestamps[timestamps.length - 1];
  const step = timestamps[1] - first;
  return incidents
    .filter(({ focusTs }) => focusTs >= first && focusTs <= last)
    .map(({ focusTs }) => Math.round((focusTs - first) / step));
};

const MetricChart = ({
  graph,
  rules,
  incidents,
  showPeaks,
  hoverIndex,
  onHover,
  onSelect,
  isExpanded,
  onToggleExpand,
  className,
}) => {
  const chartRef = useRef(null);
  const [hiddenLines, setHiddenLines] = useState([]);
  const meta = GRAPHS[graph.name];
  const timestamps = useMemo(
    () => graph.graphLines[0].values.map((item) => item.timestamp),
    [graph]
  );

  // Hovering only repaints the canvas; it never rebuilds the chart.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.$hoverIndex = hoverIndex;
    chart.draw();
  }, [hoverIndex]);

  const data = useMemo(
    () => ({
      // Points closer than 30 seconds need seconds, or neighbouring labels repeat.
      labels: timestamps.map((ts) => formatTime(ts, timestamps[1] - timestamps[0] < 30000)),
      datasets: graph.graphLines.map((line) => {
        const { color, dash, fill } = LINE_STYLES[line.name];
        const maxValue = Math.max(...line.values.map((item) => item.value));
        return {
          label: line.name,
          data: line.values.map((item) => item.value * meta.scale),
          hidden: hiddenLines.includes(line.name),
          borderColor: color,
          backgroundColor: fill ?? color,
          pointBackgroundColor: color,
          fill: fill ? 'origin' : false,
          borderWidth: dash ? 1.5 : 2,
          borderDash: dash,
          borderJoinStyle: 'round',
          tension: 0.25,
          pointHoverRadius: 0,
          pointHitRadius: 0,
          pointRadius: line.values.map((item) =>
            showPeaks && !dash && isNearPeak(item.value, maxValue) ? 2.5 : 0
          ),
        };
      }),
    }),
    [graph, timestamps, meta, hiddenLines, showPeaks]
  );

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      onHover: (event, elements) => {
        const index = elements[0]?.index ?? null;
        onHover(index);
        event.native.target.style.cursor = index === null ? 'default' : 'pointer';
      },
      onClick: (_event, elements) => {
        if (elements.length) onSelect(timestamps[elements[0].index]);
      },
      scales: {
        x: {
          grid: { display: false },
          border: { color: CHART_COLORS.axis },
          ticks: { color: CHART_COLORS.muted, maxRotation: 0, maxTicksLimit: 6, autoSkipPadding: 14, font: { size: 11 } },
        },
        y: {
          position: 'right',
          beginAtZero: true,
          border: { display: false },
          grid: { color: CHART_COLORS.grid, drawTicks: false },
          ticks: { color: CHART_COLORS.muted, maxTicksLimit: 5, padding: 8, font: { size: 11 } },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: CHART_COLORS.surface,
          titleColor: CHART_COLORS.ink,
          bodyColor: CHART_COLORS.ink,
          borderColor: CHART_COLORS.axis,
          borderWidth: 1,
          cornerRadius: 6,
          padding: 10,
          boxWidth: 8,
          boxHeight: 8,
          boxPadding: 4,
          caretSize: 0,
          caretPadding: 12,
          callbacks: {
            labelColor: ({ dataset }) => ({
              backgroundColor: dataset.borderColor,
              borderColor: dataset.borderColor,
            }),
            title: (items) => (items.length ? formatTime(timestamps[items[0].dataIndex]) : ''),
            label: (item) => `${getLineLabel(item.dataset.label)}  ${formatMetric(graph.name, item.raw / meta.scale)}`,
          },
        },
        alertMarks: {
          thresholds: rules.map((rule) => ({
            value: rule.threshold * meta.scale,
            label: rule.name,
            color: rule.severity === 'info' ? CHART_COLORS.muted : CHART_COLORS[rule.severity],
          })),
          incidentIndexes: getIncidentIndexes(incidents, timestamps),
        },
      },
    }),
    [graph.name, incidents, meta, onHover, onSelect, rules, timestamps]
  );

  const chart = useMemo(
    () => (
      <Line
        ref={chartRef}
        data={data}
        options={options}
        plugins={PLUGINS}
        role="img"
        aria-label={`${meta.label} over time. Values are listed in the summary table.`}
      />
    ),
    [data, options, meta]
  );

  const toggleLine = (name) =>
    setHiddenLines((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name]
    );

  const readIndex = hoverIndex ?? timestamps.length - 1;

  return (
    <section aria-label={meta.label} className={`min-w-0 px-4 py-4 md:px-6 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold">
          {meta.label}
          {showPeaks ? (
            <span className="ml-2 text-sm font-normal text-muted">
              {countNearPeak(graph)} points near peak
            </span>
          ) : null}
        </h2>
        <button
          type="button"
          className="icon-btn hidden lg:inline-grid"
          aria-label={isExpanded ? `Shrink ${meta.label}` : `Expand ${meta.label}`}
          aria-pressed={isExpanded}
          onClick={() => onToggleExpand(graph.name)}
        >
          <Icon name={isExpanded ? 'collapse' : 'expand'} />
        </button>
      </div>

      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
        {getOrderedLines(graph).map((line) => {
          const isHidden = hiddenLines.includes(line.name);
          const { color, dash } = LINE_STYLES[line.name];
          return (
            <button
              key={line.name}
              type="button"
              aria-pressed={!isHidden}
              title={isHidden ? `Show ${line.name.toLowerCase()}` : `Hide ${line.name.toLowerCase()}`}
              onClick={() => toggleLine(line.name)}
              className={`flex items-center gap-2 rounded text-muted hover:text-ink ${isHidden ? 'line-through opacity-60' : ''}`}
            >
              <span
                className="w-4 border-t-2"
                style={{ borderColor: color, borderStyle: dash ? 'dashed' : 'solid' }}
              />
              {getLineLabel(line.name)}
              <span className="font-semibold text-ink">
                {formatMetric(graph.name, line.values[readIndex]?.value)}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`mt-3 ${isExpanded ? 'h-[420px]' : 'h-[220px]'}`}
        onMouseLeave={() => onHover(null)}
      >
        {chart}
      </div>
    </section>
  );
};

const MemoMetricChart = memo(MetricChart);

export default MemoMetricChart;
