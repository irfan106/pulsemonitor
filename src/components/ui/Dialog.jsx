import { useEffect, useRef } from 'react';

// Native modal dialog: focus trap, Escape and inert background come from the browser.
const Dialog = ({ label, onClose, className = '', children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={`w-[calc(100%-2rem)] rounded-lg border border-line-strong bg-white p-0 text-ink shadow-xl ${className}`}
    >
      {children}
    </dialog>
  );
};

export default Dialog;
