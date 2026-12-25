import { memo } from 'react';
import { GRAPHS, getLineLabel } from '../../constants/metrics';
import { formatMetric } from '../../utils/format';
import { getLineStats, getOrderedLines } from '../../utils/metricsStats';

const COLUMNS = [
  ['latest', 'Now'],
  ['min', 'Lowest'],
  ['average', 'Average'],
  ['p95', '95th percentile'],
  ['max', 'Highest'],
];

const MetricsSummary = ({ metricsData }) => (
  <section aria-labelledby="summary-title" className="px-4 py-5 md:px-6">
    <h2 id="summary-title" className="text-base font-semibold">
      Summary for this time range
    </h2>
    <div className="mt-2 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left">
        <thead className="text-muted">
          <tr className="border-b border-line-strong">
            <th scope="col" className="py-2 font-medium">Metric</th>
            <th scope="col" className="py-2 font-medium">Line</th>
            {COLUMNS.map(([key, label]) => (
              <th key={key} scope="col" className="py-2 text-right font-medium">{label}</th>
            ))}
          </tr>
        </thead>
        {metricsData.map((graph) => (
          <tbody key={graph.name} className="border-b border-line last:border-b-0">
            {getOrderedLines(graph).map((line, index) => {
              const stats = getLineStats(line);
              return (
                <tr key={line.name}>
                  {index === 0 ? (
                    <th scope="rowgroup" rowSpan={graph.graphLines.length} className="py-2 align-top font-semibold">
                      {GRAPHS[graph.name].label}
                    </th>
                  ) : null}
                  <td className="py-1.5">{getLineLabel(line.name)}</td>
                  {COLUMNS.map(([key]) => (
                    <td key={key} className="py-1.5 text-right">
                      {stats ? formatMetric(graph.name, stats[key]) : '-'}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  </section>
);

const MemoMetricsSummary = memo(MetricsSummary);

export default MemoMetricsSummary;
