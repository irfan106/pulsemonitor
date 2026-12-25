import { useCallback, useEffect, useRef, useState } from 'react';
import { readJsonStorage, writeJsonStorage } from '../utils/storage';

const CHANGE_EVENT = 'pulsemonitor:stored-state';

// localStorage-backed state that stays in sync between components and browser tabs.
export const useStoredState = (key, fallback) => {
  const fallbackRef = useRef(fallback);
  const [value, setValue] = useState(() => readJsonStorage(key, fallback));
  const valueRef = useRef(value);

  useEffect(() => {
    const apply = (next) => {
      valueRef.current = next;
      setValue(next);
    };
    const onLocalChange = (event) => {
      if (event.detail.key === key) apply(event.detail.value);
    };
    const onOtherTab = (event) => {
      if (event.key === key || event.key === null) {
        apply(readJsonStorage(key, fallbackRef.current));
      }
    };
    window.addEventListener(CHANGE_EVENT, onLocalChange);
    window.addEventListener('storage', onOtherTab);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onLocalChange);
      window.removeEventListener('storage', onOtherTab);
    };
  }, [key]);

  const update = useCallback(
    (updater) => {
      const next = typeof updater === 'function' ? updater(valueRef.current) : updater;
      valueRef.current = next;
      writeJsonStorage(key, next);
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { key, value: next } }));
    },
    [key]
  );

  return [value, update];
};
