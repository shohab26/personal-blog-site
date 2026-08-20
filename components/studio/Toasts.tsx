'use client';

import { createContext, useCallback, useContext, useState } from 'react';

interface Toast {
  id: number;
  title: string;
  message?: string;
  bad?: boolean;
}

const ToastContext = createContext<(t: Omit<Toast, 'id'>) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3800);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div className={`toast${t.bad ? ' bad' : ''}`} key={t.id}>
            <b>{t.title}</b>
            {t.message ? <span>{t.message}</span> : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
