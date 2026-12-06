/**
 * ASA — theme hook (Fix Package Phase 1).
 *
 * Light is the product default. The visitor's choice is saved in
 * localStorage (`asa_theme_v1`); on the very first visit the operating
 * system's colour-scheme preference wins, and when the system expresses
 * no preference the site opens in light. The theme changes colours only —
 * layout, content and behaviour are identical in both themes.
 *
 * The initial value is applied before first paint by the inline script in
 * index.html; this hook keeps React state in sync with that choice.
 */

import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'asa_theme_v1';

function resolveInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    const applied = document.documentElement.dataset.theme;
    if (applied === 'dark' || applied === 'light') return applied;
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Storage unavailable — fall through to system/default.
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function useTheme(): {
  theme: ThemeMode;
  toggleTheme: () => void;
} {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage unavailable — the theme still applies for this session.
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggleTheme };
}
