import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const OPTIONS = [
  { value: 'light', label: 'Light', aria: 'Switch to light theme', icon: Sun },
  { value: 'dark', label: 'Dark', aria: 'Switch to dark theme', icon: Moon },
  { value: 'system', label: 'System', aria: 'Sync theme with system preference', icon: Monitor },
];

export default function ThemeSwitcher({ showLabels = false, className = '' }) {
  const { theme, setTheme } = useTheme();

  const handleKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = OPTIONS[(idx + 1) % OPTIONS.length];
      setTheme(next.value);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = OPTIONS[(idx - 1 + OPTIONS.length) % OPTIONS.length];
      setTheme(prev.value);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Color theme mode"
      className={`inline-flex items-center rounded-xl border p-1 ${className}`}
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-color)',
      }}
    >
      {OPTIONS.map((opt, idx) => {
        const Icon = opt.icon;
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={opt.aria}
            title={`${opt.label} theme`}
            onClick={() => setTheme(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-theme-cyan/50 ${
              showLabels ? 'flex-1' : ''
            }`}
            style={
              active
                ? {
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--accent-primary)',
                    boxShadow: '0 2px 8px -2px rgba(2, 6, 23, 0.20)',
                    border: '1px solid var(--border-color)',
                  }
                : {
                    color: 'var(--text-muted)',
                    border: '1px solid transparent',
                  }
            }
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            {showLabels && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
