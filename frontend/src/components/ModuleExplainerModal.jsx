import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

/**
 * Interactive Module Explainer Modal.
 * Opens straight from the Lobby when any platform module card is clicked so
 * visitors can explore real screens, steps, and features before signing in.
 */
export default function ModuleExplainerModal({
  modules,
  activeIndex,
  onSelectIndex,
  onClose,
  isAuthenticated,
}) {
  const mod = modules[activeIndex];

  useEffect(() => {
    if (!mod) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onSelectIndex((activeIndex + 1) % modules.length);
      if (e.key === 'ArrowLeft') onSelectIndex((activeIndex - 1 + modules.length) % modules.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mod, activeIndex, modules.length, onSelectIndex, onClose]);

  if (!mod) return null;
  const Icon = mod.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 backdrop-blur-sm"
      style={{ backgroundColor: 'var(--overlay-bg)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${mod.title} explainer`}
    >
      <div
        className="animate-scale-in flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-strong)',
          boxShadow: 'var(--shadow-elevated)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Module Tabs */}
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mod.tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-theme-cyan">
                Module {activeIndex + 1} of {modules.length}
              </p>
              <h2 className="truncate text-lg font-extrabold text-theme-ink sm:text-xl">
                {mod.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-theme-muted transition-colors hover:bg-theme-elevated hover:text-theme-ink"
            aria-label="Close explainer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12 lg:p-6">
          {/* Real App Screenshot */}
          <div className="lg:col-span-7">
            <div
              className="overflow-hidden rounded-2xl border"
              style={{
                borderColor: 'var(--border-color)',
                backgroundColor: 'var(--bg-secondary)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div
                className="flex items-center gap-1.5 border-b px-3.5 py-2"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-mono text-[11px] text-theme-muted">
                  skillproof.ai{mod.to}
                </span>
              </div>
              <img
                src={mod.previewImage}
                alt={`${mod.title} live screen preview`}
                className="aspect-video w-full object-cover object-top"
              />
            </div>

            {/* Module Quick-Switch Dots */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {modules.map((m, idx) => (
                <button
                  key={m.title}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    idx === activeIndex ? 'tone-cyan' : 'tone-neutral hover:opacity-85'
                  }`}
                >
                  {idx + 1}. {m.shortTitle}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Explainer & Interactive Breakdown */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-theme-body">{mod.fullDesc}</p>

              <div className="surface-inset p-4">
                <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-theme-cyan">
                  <Sparkles className="h-3.5 w-3.5" /> What You Can Do
                </p>
                <ul className="space-y-2 text-xs text-theme-ink">
                  {mod.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-theme-emerald" />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {mod.breakdown && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-theme-muted">
                    {mod.breakdownTitle}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {mod.breakdown.map((b) => (
                      <div key={b.label} className="surface-inset px-3 py-2">
                        <p className="font-mono text-sm font-bold text-theme-cyan">{b.value}</p>
                        <p className="text-[11px] text-theme-body">{b.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              {isAuthenticated ? (
                <Link to={mod.to} onClick={onClose} className="btn-primary w-full justify-center">
                  Launch {mod.shortTitle} <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/register" onClick={onClose} className="btn-primary justify-center py-2.5 text-xs sm:text-sm">
                    Create Account
                  </Link>
                  <Link to="/login" onClick={onClose} className="btn-secondary justify-center py-2.5 text-xs sm:text-sm">
                    Sign In
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Prev / Next */}
        <div
          className="flex items-center justify-between border-t px-5 py-3.5"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => onSelectIndex((activeIndex - 1 + modules.length) % modules.length)}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="text-xs font-medium text-theme-muted">
            Use ← / → keys to tour modules
          </span>
          <button
            type="button"
            onClick={() => onSelectIndex((activeIndex + 1) % modules.length)}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
