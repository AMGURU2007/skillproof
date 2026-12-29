import { useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Provides theme-synchronized color tokens for Recharts and data visualizations.
 * Guaranteed WCAG-legible contrast in both Dark (#080D18) and Light (#F5F7FB) modes.
 */
export function useChartTheme() {
  const { isDark } = useTheme();

  return useMemo(() => {
    if (isDark) {
      return {
        isDark: true,
        grid: 'rgba(148, 163, 184, 0.16)',
        axis: '#A8B3C5',
        axisMuted: '#748197',
        primary: '#20C5E8',
        secondary: '#3985F6',
        success: '#39C98A',
        ai: '#8B7CF6',
        warning: '#F5B041',
        error: '#F06A6A',
        tooltipStyle: {
          backgroundColor: '#1A2638',
          borderColor: 'rgba(148, 163, 184, 0.28)',
          borderRadius: '12px',
          fontSize: '12px',
          color: '#F4F7FB',
          boxShadow: '0 14px 32px rgba(2, 6, 23, 0.6)',
        },
        labelStyle: { color: '#F4F7FB', fontWeight: 600 },
        itemStyle: { color: '#A8B3C5' },
      };
    }

    return {
      isDark: false,
      grid: '#DCE4EE',
      axis: '#172033',
      axisMuted: '#526176',
      primary: '#089FC5',
      secondary: '#356DEB',
      success: '#16865B',
      ai: '#6D5CE7',
      warning: '#D9820B',
      error: '#D93F4C',
      tooltipStyle: {
        backgroundColor: '#FFFFFF',
        borderColor: '#DCE4EE',
        borderRadius: '12px',
        fontSize: '12px',
        color: '#172033',
        boxShadow: '0 12px 28px -8px rgba(23, 32, 51, 0.16)',
      },
      labelStyle: { color: '#172033', fontWeight: 600 },
      itemStyle: { color: '#526176' },
    };
  }, [isDark]);
}
