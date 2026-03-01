import { useCallback, useEffect, useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Chart from 'chart.js/auto';
import { MimicMetrics } from '../../api/api-mimic';
import {
  ALERT_STORAGE_KEYS,
  DEFAULT_ALERT_RULES,
} from '../../constants/alerts';
import {
  DEFAULT_REFRESH_INTERVAL_MS,
  DEFAULT_TIME_RANGE_SECONDS,
} from '../../constants/timeRanges';
import { evaluateAlertRules } from '../../utils/alertsEngine';
import { exportAsCsv, exportAsJson } from '../../utils/export';
import { readJsonStorage, writeJsonStorage } from '../../utils/storage';

const getColor = (name) => {
  switch (name) {
    case 'Used':
    case 'Write':
      return 'rgb(220, 38, 38)';
    case 'Requested':
    case 'Read':
      return 'rgb(37, 99, 235)';
    case 'Limits':
      return 'rgb(22, 163, 74)';
    default:
      return 'rgb(75, 85, 99)';
  }
};

const getGraphRows = (graph) => {
  const rows = [];
  graph.graphLines.forEach((line) => {
    line.values.forEach((value) => {
      rows.push({
        graph: graph.name,
        line: line.name,
        timestamp: value.timestamp,
        isoTime: new Date(value.timestamp).toISOString(),
        value: value.value,
      });
    });
  });
  return rows;
};

const getAnomalyCount = (graph) =>
  graph.graphLines.reduce((count, line) => {
    const maxValue = Math.max(...line.values.map((item) => item.value));
    if (!Number.isFinite(maxValue) || maxValue === 0) {
      return count;
    }
    return (
      count + line.values.filter((item) => item.value >= maxValue * 0.9).length
    );
  }, 0);

const Metrics = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [metricsData, setMetricsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [windowRange, setWindowRange] = useState({ fromTs: 0, toTs: 0 });
  const [notifications, setNotifications] = useState([]);

  const rangeSeconds = Number(searchParams.get('range') || DEFAULT_TIME_RANGE_SECONDS);
  const refreshIntervalMs = Number(
    searchParams.get('refresh') || DEFAULT_REFRESH_INTERVAL_MS
  );
  const workspace = searchParams.get('workspace') || 'default';
  const project = searchParams.get('project') || 'frontend-app';
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const endTs = Date.now();
      const startTs = endTs - rangeSeconds * 1000;
      const data = await MimicMetrics.fetchMetrics({ startTs, endTs });
      setMetricsData(data);
      setWindowRange({ fromTs: startTs, toTs: endTs });

      const rules = readJsonStorage(ALERT_STORAGE_KEYS.rules, DEFAULT_ALERT_RULES);
      const existingIncidents = readJsonStorage(ALERT_STORAGE_KEYS.incidents, []);
      const freshIncidents = evaluateAlertRules({
        metricsData: data,
        rules,
        incidents: existingIncidents,
        nowTs: endTs,
        workspace,
        project,
      });
      if (freshIncidents.length) {
        const merged = [...freshIncidents, ...existingIncidents];
        writeJsonStorage(ALERT_STORAGE_KEYS.incidents, merged);
        setNotifications((current) =>
          [...freshIncidents, ...current].slice(0, 6)
        );
      }
    } catch (error) {
      setErrorMessage('Failed to fetch metrics.');
    } finally {
      setLoading(false);
    }
  }, [project, rangeSeconds, workspace]);

  useEffect(() => {
    Chart.defaults.animation = false;
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!refreshIntervalMs) {
      return undefined;
    }
    const interval = setInterval(fetchData, refreshIntervalMs);
    return () => clearInterval(interval);
  }, [fetchData, refreshIntervalMs]);

  const exportRows = useMemo(
    () => metricsData.flatMap((graph) => getGraphRows(graph)),
    [metricsData]
  );

  const chartWindowLabel =
    windowRange.fromTs && windowRange.toTs
      ? `${new Date(windowRange.fromTs).toLocaleString()} -> ${new Date(
          windowRange.toTs
        ).toLocaleString()}`
      : 'Loading time range...';

  const handleChartClick = (graph, elementIndex, datasetIndex) => {
    const selectedLine = graph.graphLines[datasetIndex];
    const selectedPoint = selectedLine?.values[elementIndex];
    if (!selectedPoint) {
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.set('focusTs', String(selectedPoint.timestamp));
    navigate(`/logs?${next.toString()}`);
  };

  return (
    <div>
      <div className="container mx-auto mt-4 w-[97%] rounded-[15px] border border-gray-200 bg-white/75 shadow-sm">
        <div className="flex flex-wrap items-center justify-between border-b-2 border-gray-200 bg-white px-5 py-3">
          <div>
            <div className="text-[30px] font-bold">Metrics</div>
            <div className="text-[15px] font-semibold text-gray-600">{chartWindowLabel}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/alerts?${searchParams.toString()}`} className="text-blue-500">
              Go to Alerts
            </Link>
            <Link to={`/logs?${searchParams.toString()}`} className="text-blue-500">
              Go to Logs
            </Link>
            <button
              type="button"
              onClick={() => exportAsCsv(exportRows, 'metrics-export.csv')}
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => exportAsJson(exportRows, 'metrics-export.json')}
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            >
              Export JSON
            </button>
          </div>
        </div>
        <div className="container mx-auto w-[95%] py-8">
          {notifications.length ? (
            <div className="mb-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              {notifications[0].severity.toUpperCase()}: {notifications[0].ruleName} triggered at{' '}
              {new Date(notifications[0].triggeredAt).toLocaleTimeString()} for{' '}
              {notifications[0].workspace}/{notifications[0].project}
            </div>
          ) : null}
          {loading ? <p>Loading metrics...</p> : null}
          {errorMessage ? <p className="text-red-600">{errorMessage}</p> : null}
          {!loading ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {metricsData.map((graph) => {
                const anomalyCount = getAnomalyCount(graph);
                const labels =
                  graph.graphLines[0]?.values.map((entry) =>
                    new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: false,
                    })
                  ) || [];

                return (
                  <div
                    key={graph.name}
                    className="rounded-[8px] border-2 border-gray-200 bg-white p-3"
                  >
                    <div className="mb-4 ml-4 flex items-center gap-2">
                      <h2 className="text-lg font-[600] text-gray-500">{graph.name}</h2>
                      <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
                        {anomalyCount} anomalies
                      </span>
                    </div>
                    <div className="h-[320px]">
                      <Line
                        data={{
                          labels,
                          datasets: graph.graphLines.map((line) => {
                            const maxValue = Math.max(
                              ...line.values.map((item) => item.value)
                            );
                            return {
                              label: line.name,
                              data: line.values.map((item) => item.value),
                              fill: graph.name === 'Disk IOPS',
                              borderColor: getColor(line.name),
                              backgroundColor: `${getColor(line.name)}33`,
                              tension: 0.15,
                              borderWidth: 2,
                              pointRadius: line.values.map((item) =>
                                item.value >= maxValue * 0.9 ? 3 : 0
                              ),
                              pointHoverRadius: 4,
                            };
                          }),
                        }}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          onClick: (_, elements) => {
                            if (!elements?.length) {
                              return;
                            }
                            const { index, datasetIndex } = elements[0];
                            handleChartClick(graph, index, datasetIndex);
                          },
                          scales: {
                            x: {
                              ticks: {
                                maxRotation: 0,
                                minRotation: 0,
                                autoSkip: true,
                              },
                            },
                            y: {
                              position: 'right',
                            },
                          },
                          plugins: {
                            legend: {
                              display: true,
                              position: 'bottom',
                              labels: {
                                boxWidth: 7,
                                boxHeight: 6,
                              },
                            },
                            tooltip: {
                              callbacks: {
                                title: (items) => {
                                  const index = items[0]?.dataIndex ?? 0;
                                  const timestamp =
                                    graph.graphLines[0]?.values[index]?.timestamp;
                                  return timestamp
                                    ? new Date(timestamp).toLocaleString()
                                    : '';
                                },
                              },
                            },
                          },
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default Metrics;
