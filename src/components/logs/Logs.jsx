import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../../hooks/toastContext';
import { useLogStream } from '../../hooks/useLogStream';
import { useScope } from '../../hooks/useScope';
import { formatDateTime, formatTime } from '../../utils/format';
import { LOG_LEVELS, findNearestLog, matchesSearch, parseSearch } from '../../utils/logs';
import ExportButtons from '../ui/ExportButtons';
import Icon from '../ui/Icon';
import PageHeader from '../ui/PageHeader';
import RangePicker from '../ui/RangePicker';
import LogRow from './LogRow';
import LogVolume from './LogVolume';

const Logs = () => {
  const toast = useToast();
  const { workspace, project, rangeSeconds, focusTs, query, levels, setParams } = useScope();
  const {
    logs,
    status,
    isPaused,
    waitingCount,
    isLoadingOlder,
    pause,
    resume,
    loadOlder,
    retry,
  } = useLogStream({ workspace, project, rangeSeconds, focusTs });

  const [isFollowing, setIsFollowing] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const listRef = useRef(null);
  const searchRef = useRef(null);
  const heightBeforeOlder = useRef(null);
  const pendingFocus = useRef(null);

  const search = useMemo(() => parseSearch(query), [query]);
  const searched = useMemo(() => logs.filter((log) => matchesSearch(log, search)), [logs, search]);
  const levelKey = levels.join(',');
  const visible = useMemo(() => {
    const wanted = levelKey ? levelKey.split(',') : [];
    return wanted.length ? searched.filter((log) => wanted.includes(log.level)) : searched;
  }, [searched, levelKey]);

  const levelCounts = useMemo(
    () =>
      searched.reduce((counts, log) => {
        counts[log.level] = (counts[log.level] || 0) + 1;
        return counts;
      }, {}),
    [searched]
  );

  const focusedId = useMemo(
    () => (focusTs ? findNearestLog(visible, focusTs)?.id ?? null : null),
    [focusTs, visible]
  );

  const scrollToLog = useCallback((id) => {
    listRef.current
      ?.querySelector(`[data-log-id="${id}"]`)
      ?.scrollIntoView({ block: 'center' });
  }, []);

  // A newly focused moment scrolls into view once, after its lines have loaded.
  useEffect(() => {
    pendingFocus.current = focusTs;
    setIsFollowing(!focusTs);
    setExpandedId(null);
  }, [focusTs]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (heightBeforeOlder.current !== null && !isLoadingOlder) {
      // Older lines were added above, so keep the same lines in front of the reader.
      list.scrollTop += list.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    } else if (pendingFocus.current && focusedId) {
      scrollToLog(focusedId);
      pendingFocus.current = null;
    } else if (isFollowing) {
      list.scrollTop = list.scrollHeight;
    }
  }, [visible, isFollowing, focusedId, isLoadingOlder, scrollToLog]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const isTyping = event.target.closest?.('input, textarea, select, dialog');
      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLoadOlder = () => {
    if (isLoadingOlder) return;
    heightBeforeOlder.current = listRef.current.scrollHeight;
    setIsFollowing(false);
    loadOlder();
  };

  const handleScroll = () => {
    const list = listRef.current;
    const isAtBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 30;
    if (!focusTs && isAtBottom !== isFollowing) setIsFollowing(isAtBottom);
    const canScroll = list.scrollHeight > list.clientHeight + 60;
    if (canScroll && list.scrollTop < 40 && status === 'ready') handleLoadOlder();
  };

  const toggleLevel = (value) => {
    const next = levels.includes(value) ? levels.filter((item) => item !== value) : [...levels, value];
    setParams({ level: next.join(',') });
  };

  const toggleExpanded = useCallback((id) => {
    // Reading a line should not fight with new ones arriving.
    setIsFollowing(false);
    setExpandedId((current) => (current === id ? null : id));
  }, []);

  const copyLine = useCallback(
    async (log) => {
      try {
        await navigator.clipboard.writeText(
          `${new Date(log.timestamp).toISOString()} ${log.level} ${log.source} ${log.message}`
        );
        toast('Line copied');
      } catch (error) {
        toast('The browser blocked copying. Select the text instead.');
      }
    },
    [toast]
  );

  const showContext = useCallback(
    (log) => setParams({ focusTs: log.timestamp, q: null, level: null }),
    [setParams]
  );

  const scrollToTime = useCallback(
    (timestamp) => {
      setIsFollowing(false);
      const nearest = findNearestLog(visible, timestamp);
      if (nearest) scrollToLog(nearest.id);
    },
    [scrollToLog, visible]
  );

  const hasFilters = Boolean(query || levels.length);
  const lineCount = `${visible.length.toLocaleString()} ${visible.length === 1 ? 'line' : 'lines'}`;

  return (
    <>
      <PageHeader title="Logs" detail={status === 'ready' ? lineCount : 'Loading'}>
        <RangePicker />
        {!focusTs ? (
          <button type="button" className="btn" aria-pressed={isPaused} onClick={isPaused ? resume : pause}>
            <Icon name={isPaused ? 'play' : 'pause'} className="h-3.5 w-3.5" />
            {isPaused ? `Resume${waitingCount ? `, ${waitingCount} new` : ''}` : 'Pause'}
          </button>
        ) : null}
        <ExportButtons
          fileName={`logs-${project}`}
          disabled={!visible.length}
          getRows={() =>
            visible.map(({ timestamp, level, source, message }) => ({
              timestamp,
              isoTime: new Date(timestamp).toISOString(),
              level,
              source,
              message,
            }))
          }
        />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2.5 md:px-6">
        <div className="relative min-w-[220px] flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-muted" />
          <input
            ref={searchRef}
            type="search"
            aria-label="Search logs"
            placeholder={'Search, or exclude with "-word"'}
            className="field pl-9"
            value={query}
            onChange={(event) => setParams({ q: event.target.value })}
          />
        </div>
        <div role="group" aria-label="Filter by level" className="flex flex-wrap gap-1">
          {LOG_LEVELS.map(({ value, label, mark }) => {
            const isOn = levels.includes(value);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={isOn}
                onClick={() => toggleLevel(value)}
                className={`flex h-8 items-center gap-2 rounded-full border px-3 font-medium ${
                  isOn ? 'border-accent bg-accent-soft text-accent-dark' : 'border-transparent hover:bg-canvas'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-sm ${mark}`} />
                {label}
                <span className="font-normal text-muted">{levelCounts[value] || 0}</span>
              </button>
            );
          })}
        </div>
        {!focusTs ? (
          <label className="flex cursor-pointer items-center gap-2 text-muted hover:text-ink">
            <input
              type="checkbox"
              className="h-4 w-4 accent-accent"
              checked={isFollowing}
              onChange={(event) => setIsFollowing(event.target.checked)}
            />
            Auto-scroll
          </label>
        ) : null}
      </div>

      {focusTs ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-accent-soft px-4 py-2 md:px-6">
          <span>
            Lines around <strong className="font-semibold">{formatDateTime(focusTs)}</strong>
          </span>
          <button type="button" className="text-link" onClick={() => setParams({ focusTs: null })}>
            Back to live logs
          </button>
        </div>
      ) : null}

      <LogVolume logs={visible} onSelect={scrollToTime} />

      <div className="relative min-h-[240px] flex-1">
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="absolute inset-0 overflow-y-auto [overflow-anchor:none]"
        >
          {status === 'failed' ? (
            <p role="alert" className="px-4 py-16 text-center md:px-6">
              Logs did not load.{' '}
              <button type="button" className="text-link" onClick={retry}>
                Try again
              </button>
            </p>
          ) : null}
          {status === 'loading' ? (
            <p role="status" className="px-4 py-16 text-center text-muted">
              Loading logs for {project}
            </p>
          ) : null}
          {status === 'ready' ? (
            <>
              <div className="px-4 py-2 text-muted md:px-6">
                {isLoadingOlder ? (
                  'Loading older lines'
                ) : (
                  <button type="button" className="text-link" onClick={handleLoadOlder}>
                    Load older lines
                  </button>
                )}
                {logs.length ? <span className="ml-3">Showing from {formatTime(logs[0].timestamp)}</span> : null}
              </div>
              <ol aria-label="Log lines">
                {visible.map((log) => (
                  <LogRow
                    key={log.id}
                    log={log}
                    words={search.include}
                    isFocused={log.id === focusedId}
                    isExpanded={log.id === expandedId}
                    onToggle={toggleExpanded}
                    onCopy={copyLine}
                    onShowContext={showContext}
                  />
                ))}
              </ol>
              {!visible.length ? (
                <p className="px-4 py-12 text-center text-muted">
                  {hasFilters ? (
                    <>
                      No loaded lines match these filters.{' '}
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setParams({ q: null, level: null })}
                      >
                        Clear filters
                      </button>
                    </>
                  ) : (
                    'No lines were written in this time range.'
                  )}
                </p>
              ) : null}
            </>
          ) : null}
        </div>

        {!isFollowing && !focusTs && status === 'ready' ? (
          <button
            type="button"
            className="btn btn-primary absolute bottom-4 left-1/2 -translate-x-1/2 shadow-md"
            onClick={() => setIsFollowing(true)}
          >
            <Icon name="down" className="h-3.5 w-3.5" />
            Jump to latest
          </button>
        ) : null}
      </div>
    </>
  );
};

export default Logs;
