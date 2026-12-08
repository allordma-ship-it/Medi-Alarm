import type { FontSizeOption, ThemeOption } from '../types/medication';

let systemMediaQuery: MediaQueryList | null = null;
let systemMediaListener: ((e: MediaQueryListEvent) => void) | null = null;

function setDarkClass(isDark: boolean) {
  const root = document.documentElement;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

/**
 * Apply theme to document (light, dark, system) and listen for live OS changes in system mode.
 */
export function applyTheme(theme: ThemeOption) {
  if (typeof window === 'undefined') return;

  if (systemMediaQuery && systemMediaListener) {
    systemMediaQuery.removeEventListener('change', systemMediaListener);
    systemMediaQuery = null;
    systemMediaListener = null;
  }

  if (theme === 'system') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setDarkClass(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setDarkClass(e.matches);
    mq.addEventListener('change', onChange);
    systemMediaQuery = mq;
    systemMediaListener = onChange;
    return;
  }

  setDarkClass(theme === 'dark');
}

/**
 * Apply root font scaling for readability (normal | large | xlarge).
 */
export function applyFontSize(fontSize?: FontSizeOption) {
  if (typeof document === 'undefined') return;
  const scale = fontSize || 'normal';
  if (scale === 'normal') {
    delete document.documentElement.dataset.fontScale;
  } else {
    document.documentElement.dataset.fontScale = scale;
  }
}
