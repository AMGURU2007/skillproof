import React from 'react';

const ACCENT_MAP = {
  cyan: { bg: 'var(--tone-cyan-bg)', border: 'var(--tone-cyan-border)', text: 'var(--tone-cyan-text)' },
  royal: { bg: 'var(--tone-royal-bg)', border: 'var(--tone-royal-border)', text: 'var(--tone-royal-text)' },
  blue: { bg: 'var(--tone-royal-bg)', border: 'var(--tone-royal-border)', text: 'var(--tone-royal-text)' },
  emerald: { bg: 'var(--tone-emerald-bg)', border: 'var(--tone-emerald-border)', text: 'var(--tone-emerald-text)' },
  amber: { bg: 'var(--tone-amber-bg)', border: 'var(--tone-amber-border)', text: 'var(--tone-amber-text)' },
  purple: { bg: 'var(--tone-ai-bg)', border: 'var(--tone-ai-border)', text: 'var(--tone-ai-text)' },
  ai: { bg: 'var(--tone-ai-bg)', border: 'var(--tone-ai-border)', text: 'var(--tone-ai-text)' },
  coral: { bg: 'var(--tone-coral-bg)', border: 'var(--tone-coral-border)', text: 'var(--tone-coral-text)' },
};

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'cyan' }) {
  const tone = ACCENT_MAP[accent] || ACCENT_MAP.cyan;
  return (
    <div
      className="glass-card relative overflow-hidden p-5"
      style={{
        background: `linear-gradient(145deg, ${tone.bg}, var(--bg-card) 72%)`,
        borderColor: tone.border,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-theme-body">{title}</p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-theme-ink">{value}</p>
          {subtitle && <p className="mt-1.5 text-xs text-theme-muted">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: tone.border,
              color: tone.text,
            }}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
