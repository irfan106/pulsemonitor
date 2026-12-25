import { useCallback, useEffect, useRef, useState } from 'react';
import { MimicLogs } from '../api/api-mimic';
import { mergeLogs } from '../utils/logs';

const PAGE_SIZE = 250;
const MAX_LINES = 3000;
const CONTEXT_MS = 150000;
const BACKFILL_WINDOW_MS = 6 * 60 * 60 * 1000;

// Loads history oldest-first, then follows new lines. While paused, new lines wait in a buffer.
// With focusTs set it loads the minutes around that moment instead and does not follow.
export const useLogStream = ({ workspace, project, rangeSeconds, focusTs }) => {
  const [logs, setLogs] = useState([]);
  const [waiting, setWaiting] = useState([]);
  const [isPaused, setIsPaused] = useState(false);
  const [status, setStatus] = useState('loading');
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const isPausedRef = useRef(false);
  const loadId = useRef(0);

  useEffect(() => {
    loadId.current += 1;
    const id = loadId.current;
    const scope = { workspace, project };
    const now = Date.now();
    const window = focusTs
      ? { startTs: focusTs - CONTEXT_MS, endTs: Math.min(now, focusTs + CONTEXT_MS) }
      : { startTs: now - rangeSeconds * 1000, endTs: now };
    let unsubscribe = () => {};

    setStatus('loading');
    setLogs([]);
    setWaiting([]);
    setIsLoadingOlder(false);

    MimicLogs.fetchPreviousLogs({ ...window, limit: focusTs ? 2 * PAGE_SIZE : PAGE_SIZE, scope })
      .then((newestFirst) => {
        if (id !== loadId.current) return;
        setLogs(newestFirst.reverse());
        setStatus('ready');
        if (focusTs) return;
        unsubscribe = MimicLogs.subscribeToLiveLogs(
          (log) => {
            const append = (current) => [...current, log].slice(-MAX_LINES);
            if (isPausedRef.current) setWaiting(append);
            else setLogs(append);
          },
          { scope, since: now }
        );
      })
      .catch(() => {
        if (id === loadId.current) setStatus('failed');
      });

    return () => {
      loadId.current += 1;
      unsubscribe();
    };
  }, [workspace, project, rangeSeconds, focusTs, attempt]);

  const pause = useCallback(() => {
    isPausedRef.current = true;
    setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    isPausedRef.current = false;
    setIsPaused(false);
    setLogs((current) => mergeLogs(current, waiting).slice(-MAX_LINES));
    setWaiting([]);
  }, [waiting]);

  const loadOlder = useCallback(async () => {
    if (isLoadingOlder || !logs.length) return;
    const id = loadId.current;
    const endTs = logs[0].timestamp - 1;
    setIsLoadingOlder(true);
    try {
      const newestFirst = await MimicLogs.fetchPreviousLogs({
        startTs: endTs - BACKFILL_WINDOW_MS,
        endTs,
        limit: PAGE_SIZE,
        scope: { workspace, project },
      });
      const older = newestFirst.reverse();
      if (id === loadId.current) setLogs((current) => mergeLogs(older, current));
    } finally {
      if (id === loadId.current) setIsLoadingOlder(false);
    }
  }, [isLoadingOlder, logs, project, workspace]);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  return {
    logs,
    status,
    isPaused,
    waitingCount: waiting.length,
    isLoadingOlder,
    pause,
    resume,
    loadOlder,
    retry,
  };
};
