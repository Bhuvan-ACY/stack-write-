import React, { createContext, useCallback, useContext, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  const toneClasses: Record<ToastItem['tone'], string> = {
    success: 'bg-action-green text-white',
    info: 'bg-action-blue text-white',
    warning: 'bg-accent-yellow text-primary-black',
    error: 'bg-hazard-red text-white',
  };

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-[1500] flex w-full max-w-sm flex-col gap-3 px-4 sm:px-0 no-print"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'border-3 border-primary-black shadow-brutal-md p-3.5 flex items-start justify-between gap-3',
              toneClasses[t.tone]
            )}
          >
            <div>
              <p className="font-display text-sm font-bold uppercase">{t.title}</p>
              {t.description && <p className="mt-0.5 text-xs font-sans">{t.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="border-2 border-primary-black bg-white p-1 text-primary-black hover:bg-accent-yellow"
            >
              <X className="h-3.5 w-3.5" strokeWidth={3} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
