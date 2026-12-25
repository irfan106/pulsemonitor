import { memo, useMemo, useState } from 'react';
import { formatTime } from '../../utils/format';

const BIN_COUNT = 60;
const STACK = [
  { key: 'error', label: 'errors', className: 'bg-critical-mark' },
  { key: 'warn', label: 'warnings', className: 'bg-warn-mark' },
  { key: 'other', label: 'other', className: 'bg-line-strong' },
];

const getBins = (logs) => {
  if (logs.length < 2) return [];
  const start = logs[0].timestamp;
  const size = Math.max(1, (logs[logs.length - 1].timestamp - start) / BIN_COUNT);
  const bins = Array.from({ length: BIN_COUNT }, (_, i) => ({
    start: start + i * size,
    end: start + (i + 1) * size,
    error: 0,
    warn: 0,
    other: 0,
    total: 0,
  }));
  logs.forEach((log) => {
    const bin = bins[Math.min(BIN_COUNT - 1, Math.floor((log.timestamp - start) / size))];
    bin[log.level === 'error' || log.level === 'warn' ? log.level : 'other'] += 1;
    bin.total += 1;
  });
  return bins;
};

// Lines over time for whatever is loaded and matching. Selecting a bar scrolls to that moment.
const LogVolume = ({ logs, onSelect }) => {
  const [hovered, setHovered] = useState(null);
  const bins = useMemo(() => getBins(logs), [logs]);
  const peak = Math.max(1, ...bins.map((bin) => bin.total));
  const bin = hovered === null ? null : bins[hovered];

  if (!bins.length) return null;

  return (
    <div className="border-b border-line px-4 pb-2 pt-3 md:px-6">
      <div
        className="flex h-14 items-end"
        role="img"
        aria-label={`Log volume from ${formatTime(bins[0].start)} to ${formatTime(bins[BIN_COUNT - 1].end)}, ${logs.length} lines`}
        onMouseLeave={() => setHovered(null)}
      >
        {bins.map((item, index) => (
          <div
            key={index}
            className={`flex h-full flex-1 cursor-pointer flex-col justify-end px-px ${hovered === index ? 'bg-accent-soft' : ''}`}
            onMouseEnter={() => setHovered(index)}
            onClick={() => onSelect((item.start + item.end) / 2)}
          >
            {[...STACK].reverse().map(({ key, className }) =>
              item[key] ? (
                <div key={key} className={className} style={{ height: `${(item[key] / peak) * 100}%` }} />
              ) : null
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>{formatTime(bins[0].start)}</span>
        {bin ? (
          <span className="text-ink">
            {formatTime(bin.start)}: {STACK.map(({ key, label }) => `${bin[key]} ${label}`).join(', ')}
          </span>
        ) : null}
        <span>{formatTime(bins[BIN_COUNT - 1].end)}</span>
      </div>
    </div>
  );
};

const MemoLogVolume = memo(LogVolume);

export default MemoLogVolume;
