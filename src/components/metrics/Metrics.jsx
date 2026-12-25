import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { Link, useNavigate } from 'react-router-dom';
import { MimicMetrics } from '../../api/api-mimic';
import { ALERT_STORAGE_KEYS, DEFAULT_ALERT_RULES } from '../../constants/alerts';
import { REFRESH_INTERVAL_OPTIONS } from '../../constants/timeRanges';
import { useToast } from '../../hooks/toastContext';
import { useScope } from '../../hooks/useScope';
import { useStoredState } from '../../hooks/useStoredState';
import { evaluateAlertRules } from '../../utils/alertsEngine';
import { formatAgo, formatTime } from '../../utils/format';
import { getGraphRows } from '../../utils/metricsStats';
import { readJsonStorage } from '../../utils/storage';
import ExportButtons from '../ui/ExportButtons';
import Icon from '../ui/Icon';
import PageHeader from '../ui/PageHeader';
import RangePicker from '../ui/RangePicker';
import MetricChart from './MetricChart';
import MetricsSummary from './MetricsSummary';

Chart.defaults.font.family = '"Public Sans Variable", system-ui, sans-serif';

const NO_INCIDENTS = [];
const MAX_STORED_INCIDENTS = 300;

const Metrics = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { workspace, project, rangeSeconds, refreshMs, setParams, linkTo } = useScope();
  const [rules] = useStoredState(ALERT_STORAGE_KEYS.rules, DEFAULT_ALERT_RULES);
  const [incidents, setIncidents] = useStoredState(ALERT_STORAGE_KEYS.incidents, NO_INCIDENTS);

  const [metricsData, setMetricsData] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [isFetching, setIsFetching] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);
  const [hoverIndex, setHoverIndex] = useState(null);
  const [showPeaks, setShowPeaks] = useState(false);
  const [expandedGraph, setExpandedGraph] = useState(null);
  const latestRequest = useRef(0);

  const fetchData = useCallback(async () => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    setIsFetching(true);
    try {
      const endTs = Date.now();
      const data = await MimicMetrics.fetchMetrics({
        startTs: endTs - rangeSeconds * 1000,
        endTs,
        scope: { workspace, project },
      });
      // The range or project changed while this was loading, so a newer request owns the page.
      if (request !== latestRequest.current) return;

      setMetricsData(data);
      setUpdatedAt(endTs);
      setHasFailed(false);
      setHoverIndex(null);

      const triggered = evaluateAlertRules({
        metricsData: data,
        rules: readJsonStorage(ALERT_STORAGE_KEYS.rules, DEFAULT_ALERT_RULES),
        incidents: readJsonStorage(ALERT_STORAGE_KEYS.incidents, NO_INCIDENTS),
        nowTs: endTs,
        workspace,
        project,
      });
      if (triggered.length) {
        setIncidents((current) => [...triggered, ...current].slice(0, MAX_STORED_INCIDENTS));
        toast(
          triggered.length === 1
            ? `New incident: ${triggered[0].ruleName}`
            : `${triggered.length} new incidents`
        );
      }
    } catch (error) {
      if (request === latestRequest.current) setHasFailed(true);
    } finally {
      if (request === latestRequest.current) setIsFetching(false);
    }
  }, [project, rangeSeconds, setIncidents, toast, workspace]);

  useEffect(() => {
    // Never show one project's charts under another project's name.
    setMetricsData([]);
    fetchData();
    return () => {
      latestRequest.current += 1;
    };
  }, [fetchData]);

  useEffect(() => {
    if (!refreshMs) return undefined;
    const interval = setInterval(fetchData, refreshMs);
    return () => clearInterval(interval);
  }, [fetchData, refreshMs]);

  const scopedIncidents = useMemo(
    () => incidents.filter((item) => item.workspace === workspace && item.project === project),
    [incidents, project, workspace]
  );
  const openIncidents = scopedIncidents.filter((item) => item.status === 'open');

  // Stable per-graph lists, so hovering one chart does not rebuild the others.
  const marksByGraph = useMemo(
    () =>
      Object.fromEntries(
        metricsData.map(({ name }) => [
          name,
          {
            rules: rules.filter((rule) => rule.enabled && rule.graphName === name),
            incidents: scopedIncidents.filter((item) => item.graphName === name),
          },
        ])
      ),
    [metricsData, rules, scopedIncidents]
  );

  const openLogsAt = useCallback(
    (timestamp) => navigate(linkTo('/logs', { focusTs: timestamp })),
    [linkTo, navigate]
  );
  const toggleExpand = useCallback(
    (name) => setExpandedGraph((current) => (current === name ? null : name)),
    []
  );

  const visibleGraphs = expandedGraph
    ? metricsData.filter((graph) => graph.name === expandedGraph)
    : metricsData;

  return (
    <>
      <PageHeader title="Metrics" detail={updatedAt ? `Updated ${formatTime(updatedAt)}` : 'Loading'}>
        <RangePicker />
        <div className="flex">
          <select
            aria-label="Refresh interval"
            className="field w-40 rounded-r-none"
            value={refreshMs}
            onChange={(event) => setParams({ refresh: event.target.value })}
          >
            {REFRESH_INTERVAL_OPTIONS.map((option) => (
              <option key={option.ms} value={option.ms}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn -ml-px rounded-l-none px-2"
            aria-label="Refresh now"
            title="Refresh now"
            disabled={isFetching}
            onClick={fetchData}
          >
            <Icon name="refresh" />
          </button>
        </div>
        <ExportButtons
          fileName={`metrics-${project}`}
          getRows={() => metricsData.flatMap(getGraphRows)}
          disabled={!metricsData.length}
        />
      </PageHeader>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-2.5 md:px-6">
          {openIncidents.length ? (
            <p>
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-critical-mark" />
              <strong className="font-semibold">
                {openIncidents.length} open {openIncidents.length === 1 ? 'incident' : 'incidents'}.
              </strong>{' '}
              Latest: {openIncidents[0].ruleName}, {formatAgo(openIncidents[0].triggeredAt)}.{' '}
              <Link to={linkTo('/alerts')} className="text-link">
                Review incidents
              </Link>
            </p>
          ) : (
            <p>
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-ok-mark" />
              No open incidents in {project}.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted">
            <span className="hidden xl:inline">Select a point to open its logs</span>
            <label className="flex cursor-pointer items-center gap-2 hover:text-ink">
              <input
                type="checkbox"
                className="h-4 w-4 accent-accent"
                checked={showPeaks}
                onChange={(event) => setShowPeaks(event.target.checked)}
              />
              Mark peaks
            </label>
          </div>
        </div>

        {hasFailed ? (
          <p role="alert" className="flex items-center gap-3 border-b border-line bg-critical-soft px-4 py-2.5 text-critical md:px-6">
            Metrics did not load.
            <button type="button" className="font-semibold underline" onClick={fetchData}>
              Try again
            </button>
          </p>
        ) : null}

        {metricsData.length ? (
          <>
            <div className={`grid border-b border-line ${expandedGraph ? '' : 'lg:grid-cols-2'}`}>
              {visibleGraphs.map((graph, index) => (
                <MetricChart
                  key={graph.name}
                  graph={graph}
                  rules={marksByGraph[graph.name].rules}
                  incidents={marksByGraph[graph.name].incidents}
                  showPeaks={showPeaks}
                  hoverIndex={hoverIndex}
                  onHover={setHoverIndex}
                  onSelect={openLogsAt}
                  isExpanded={expandedGraph === graph.name}
                  onToggleExpand={toggleExpand}
                  className={
                    expandedGraph
                      ? ''
                      : `border-line ${index > 0 ? 'border-t' : ''} ${index === 1 ? 'lg:border-t-0' : ''} ${
                          index % 2 ? 'lg:border-l' : ''
                        }`
                  }
                />
              ))}
            </div>
            <MetricsSummary metricsData={metricsData} />
          </>
        ) : !hasFailed ? (
          <p role="status" className="px-4 py-24 text-center text-muted">
            Loading metrics for {project}
          </p>
        ) : null}
      </div>
    </>
  );
};

export default Metrics;
