import { memo } from 'react';
import { formatTime } from '../../utils/format';
import { LEVEL_BY_VALUE, splitMatches } from '../../utils/logs';
import Icon from '../ui/Icon';

const LogRow = ({ log, words, isFocused, isExpanded, onToggle, onCopy, onShowContext }) => {
  const level = LEVEL_BY_VALUE[log.level];
  const message = splitMatches(log.message, words).map((part, index) =>
    part.isMatch ? (
      <mark key={index} className="rounded-sm bg-highlight text-ink">
        {part.text}
      </mark>
    ) : (
      part.text
    )
  );

  return (
    <li
      data-log-id={log.id}
      className={`log-row relative font-mono text-[13px] leading-[26px] ${
        isFocused ? 'bg-accent-soft ring-1 ring-inset ring-accent' : isExpanded ? 'bg-canvas' : 'hover:bg-canvas'
      }`}
    >
      <span className={`absolute inset-y-px left-0 w-[3px] ${level.mark}`} />
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => onToggle(log.id)}
        className="flex w-full gap-4 pl-4 pr-4 text-left -outline-offset-2 md:pl-6"
      >
        <time className="shrink-0 text-muted" dateTime={new Date(log.timestamp).toISOString()}>
          {formatTime(log.timestamp)}
        </time>
        <span className={`w-16 shrink-0 font-sans font-semibold ${level.text}`}>{level.label}</span>
        <span className="hidden w-40 shrink-0 truncate text-muted lg:block">{log.source}</span>
        <span className={`min-w-0 flex-1 ${isExpanded ? 'whitespace-pre-wrap break-words' : 'truncate'}`}>
          {message}
        </span>
      </button>
      {isExpanded ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-2.5 pl-4 pr-4 pt-1 font-sans text-sm md:pl-6">
          <span className="text-muted">
            {new Date(log.timestamp).toISOString()} on {log.source}
          </span>
          <button type="button" className="btn" onClick={() => onCopy(log)}>
            <Icon name="copy" className="h-3.5 w-3.5" />
            Copy line
          </button>
          <button type="button" className="btn" onClick={() => onShowContext(log)}>
            Show lines around this
          </button>
        </div>
      ) : null}
    </li>
  );
};

const MemoLogRow = memo(LogRow);

export default MemoLogRow;
