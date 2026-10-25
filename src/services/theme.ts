import type { ThemeOption } from '../types/medication';

/**
 * Apply theme to document (light, dark, system)
 */
export function applyTheme(theme: ThemeOption) {
  if (typeof window === 'undefined') return;

  const root = document.documentElement;
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}
