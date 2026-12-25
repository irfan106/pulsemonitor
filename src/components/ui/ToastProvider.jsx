import { useCallback, useEffect, useState } from 'react';
import { ToastContext } from '../../hooks/toastContext';

const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null);

  const show = useCallback((message, action) => {
    setToast({ id: Date.now() + Math.random(), message, action });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = setTimeout(() => setToast(null), toast.action ? 7000 : 3000);
    return () => clearTimeout(timeout);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        {toast ? (
          <div className="pointer-events-auto flex items-center gap-4 rounded-full bg-ink px-5 py-2.5 text-white shadow-lg">
            <span>{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                className="font-semibold underline underline-offset-2 focus-visible:outline-white"
                onClick={() => {
                  toast.action.onClick();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
