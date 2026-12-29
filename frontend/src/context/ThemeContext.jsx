import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'skillproof_theme';
const VALID_THEMES = ['dark', 'light', 'system'];

const ThemeContext = createContext(null);

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (VALID_THEMES.includes(saved)) return saved;
  } catch {
    // Ignore storage access errors (private browsing)
  }
  return 'system';
}

function applyRootTheme(resolved, animate = false) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add('theme-transitioning');
    window.clearTimeout(window.__spThemeTimer);
    window.__spThemeTimer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 260);
  }
  root.setAttribute('data-theme', resolved);
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);
  const [resolvedTheme, setResolvedTheme] = useState(() => {
    const init = getInitialTheme();
    return init === 'system' ? getSystemTheme() : init;
  });

  const setTheme = useCallback((nextTheme) => {
    if (!VALID_THEMES.includes(nextTheme)) return;
    setThemeState(nextTheme);
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage access errors
    }
    const resolved = nextTheme === 'system' ? getSystemTheme() : nextTheme;
    setResolvedTheme(resolved);
    applyRootTheme(resolved, true);
  }, []);

  // Ensure DOM reflects state on mount (already set by blocking script; no flash)
  useEffect(() => {
    const resolved = theme === 'system' ? getSystemTheme() : theme;
    setResolvedTheme(resolved);
    applyRootTheme(resolved, false);
  }, [theme]);

  // Live OS theme synchronization when 'system' mode is active
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e) => {
      if (theme === 'system') {
        const next = e.matches ? 'dark' : 'light';
        setResolvedTheme(next);
        applyRootTheme(next, true);
      }
    };

    if (mql.addEventListener) {
      mql.addEventListener('change', handleChange);
      return () => mql.removeEventListener('change', handleChange);
    }
    mql.addListener(handleChange);
    return () => mql.removeListener(handleChange);
  }, [theme]);

  // Sync across multiple browser tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY && VALID_THEMES.includes(e.newValue)) {
        setThemeState(e.newValue);
        const resolved = e.newValue === 'system' ? getSystemTheme() : e.newValue;
        setResolvedTheme(resolved);
        applyRootTheme(resolved, true);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        isDark: resolvedTheme === 'dark',
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
