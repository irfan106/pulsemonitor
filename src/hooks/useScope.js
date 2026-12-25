import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_REFRESH_INTERVAL_MS,
  DEFAULT_TIME_RANGE_SECONDS,
} from '../constants/timeRanges';

// Params that only make sense on the page that set them.
const PAGE_PARAMS = ['focusTs', 'q', 'level'];

const toNumber = (raw, fallback) => {
  const value = Number(raw);
  return raw === null || !Number.isFinite(value) || value < 0 ? fallback : value;
};

// The URL is the single source of truth for everything shared between pages.
export const useScope = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const setParams = useCallback(
    (changes) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(changes).forEach(([key, value]) => {
            if (value === null || value === '') next.delete(key);
            else next.set(key, String(value));
          });
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const linkTo = useCallback(
    (pathname, extra = {}) => {
      const next = new URLSearchParams(searchParams);
      PAGE_PARAMS.forEach((key) => next.delete(key));
      Object.entries(extra).forEach(([key, value]) => next.set(key, String(value)));
      const query = next.toString();
      return query ? `${pathname}?${query}` : pathname;
    },
    [searchParams]
  );

  return useMemo(
    () => ({
      workspace: searchParams.get('workspace') || 'default',
      project: searchParams.get('project') || 'frontend-app',
      rangeSeconds: toNumber(searchParams.get('range'), 0) || DEFAULT_TIME_RANGE_SECONDS,
      refreshMs: toNumber(searchParams.get('refresh'), DEFAULT_REFRESH_INTERVAL_MS),
      isSignedIn: searchParams.get('auth') !== 'off',
      focusTs: toNumber(searchParams.get('focusTs'), 0) || null,
      query: searchParams.get('q') || '',
      levels: (searchParams.get('level') || '').split(',').filter(Boolean),
      setParams,
      linkTo,
    }),
    [searchParams, setParams, linkTo]
  );
};
