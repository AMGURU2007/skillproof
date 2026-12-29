import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4200) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  const iconMap = {
    success: { Icon: CheckCircle2, color: 'var(--accent-success)' },
    error: { Icon: AlertCircle, color: 'var(--accent-error)' },
    info: { Icon: Info, color: 'var(--accent-primary)' },
  };

  const borderMap = {
    success: 'var(--tone-emerald-border)',
    error: 'var(--tone-coral-border)',
    info: 'var(--tone-cyan-border)',
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2.5">
        {toasts.map((toast) => {
          const cfg = iconMap[toast.type] || iconMap.info;
          const Icon = cfg.Icon;
          return (
            <div
              key={toast.id}
              className="animate-fade-in flex items-start gap-3 rounded-xl border px-4 py-3 text-sm backdrop-blur-md"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: borderMap[toast.type] || borderMap.info,
                color: 'var(--text-primary)',
                boxShadow: 'var(--shadow-elevated)',
              }}
              role="status"
            >
              <Icon className="h-5 w-5 shrink-0" style={{ color: cfg.color }} />
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-theme-muted transition-colors hover:text-theme-ink"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
