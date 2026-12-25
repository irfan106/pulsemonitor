import { createContext, useContext } from 'react';

export const ToastContext = createContext(() => {});

// const toast = useToast(); toast('Rule deleted', { label: 'Undo', onClick })
export const useToast = () => useContext(ToastContext);
