import { useEffect, useState, type ReactNode } from 'react';

import {
  ThemeProviderContext,
  type ResolvedTheme,
  type Theme,
  type ThemeProviderState,
} from '@/lib/theme-context';

const STORAGE_KEY = 'dataroom-theme';

function resolve(theme: Theme, systemDark: boolean): ResolvedTheme {
  return theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(STORAGE_KEY) as Theme) ?? 'system',
  );
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolve(theme, window.matchMedia('(prefers-color-scheme: dark)').matches),
  );

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const resolved = resolve(theme, media.matches);
      root.classList.toggle('dark', resolved === 'dark');
      setResolvedTheme(resolved);
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const value: ThemeProviderState = {
    theme,
    resolvedTheme,
    setTheme: (next) => {
      localStorage.setItem(STORAGE_KEY, next);
      setTheme(next);
    },
  };

  return <ThemeProviderContext.Provider value={value}>{children}</ThemeProviderContext.Provider>;
}
