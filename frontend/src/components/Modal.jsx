import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
      style={{ backgroundColor: 'var(--overlay-bg)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`animate-fade-in max-h-[90vh] w-full overflow-y-auto rounded-2xl border p-6 ${maxWidth}`}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-elevated)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mb-5 flex items-start justify-between gap-4 border-b pb-4"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div>
            <h2 className="text-lg font-bold text-theme-ink">{title}</h2>
            {subtitle && <p className="mt-1 text-xs text-theme-body">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-theme-muted transition-colors hover:bg-theme-elevated hover:text-theme-ink"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
