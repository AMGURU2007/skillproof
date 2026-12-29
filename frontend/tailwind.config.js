/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        theme: {
          main: 'rgb(var(--bg-main-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--bg-secondary-rgb) / <alpha-value>)',
          card: 'rgb(var(--bg-card-rgb) / <alpha-value>)',
          elevated: 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
          border: 'var(--border-color)',
          ink: 'rgb(var(--text-primary-rgb) / <alpha-value>)',
          body: 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
          cyan: 'rgb(var(--accent-primary-rgb) / <alpha-value>)',
          royal: 'rgb(var(--accent-secondary-rgb) / <alpha-value>)',
          emerald: 'rgb(var(--accent-success-rgb) / <alpha-value>)',
          ai: 'rgb(var(--accent-ai-rgb) / <alpha-value>)',
          amber: 'rgb(var(--accent-warning-rgb) / <alpha-value>)',
          coral: 'rgb(var(--accent-error-rgb) / <alpha-value>)',
        },
        navy: {
          950: 'rgb(var(--bg-main-rgb) / <alpha-value>)',
          900: 'rgb(var(--bg-secondary-rgb) / <alpha-value>)',
          850: 'rgb(var(--bg-card-rgb) / <alpha-value>)',
          800: 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
          700: 'var(--border-strong)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        elevated: 'var(--shadow-elevated)',
        glow: 'var(--shadow-brand)',
      },
      backgroundImage: {
        'grid-subtle':
          'linear-gradient(to right, var(--grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
