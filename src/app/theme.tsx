import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isSignedIn, THEME_UNSAVED_KEY } from '@/features/auth/session';
import { storage } from '@/shared/storage';

export type Theme = 'light' | 'dark';
type Ctx = { theme: Theme; toggle: () => void; setTheme: (theme: Theme) => void };

const ThemeContext = createContext<Ctx>({ theme: 'light', toggle: () => {}, setTheme: () => {} });

/** A switch the account hasn't been told about yet. Until it has, this browser's choice counts, not the account's. */
export const markThemeUnsaved = () => { try { storage().setItem(THEME_UNSAVED_KEY, '1'); } catch { /* storage unavailable */ } };
export const themeSaved = () => { try { storage().removeItem(THEME_UNSAVED_KEY); } catch { /* storage unavailable */ } };
export const themeIsUnsaved = () => { try { return storage().getItem(THEME_UNSAVED_KEY) !== null; } catch { return false; } };

const initial = (): Theme => {
  const host = document.documentElement.dataset.theme; // set by the page hosting the demo
  if (host === 'light' || host === 'dark') return host;
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* storage unavailable */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initial);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try { localStorage.setItem('theme', theme); } catch { /* ignore */ }
  }, [theme]);

  // Follow a change made in another tab, or on the page around the demo.
  useEffect(() => {
    const follow = (e: StorageEvent) => { if (e.key === 'theme' && (e.newValue === 'light' || e.newValue === 'dark')) setTheme(e.newValue); };
    window.addEventListener('storage', follow);
    return () => window.removeEventListener('storage', follow);
  }, []);

  const toggle = useCallback(() => {
    if (isSignedIn()) markThemeUnsaved(); // AccountTheme passes it on
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(() => ({ theme, toggle, setTheme }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
