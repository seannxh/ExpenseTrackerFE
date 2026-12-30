import { useEffect, useRef } from 'react';
import { saveTheme } from '@/features/auth/authService';
import { useProfile } from '@/features/settings/profile';
import { markThemeUnsaved, themeIsUnsaved, themeSaved, useTheme } from './theme';

/**
 * Keeps light or dark mode the same on every device. The account's choice wins on a new device; an account without one
 * takes this browser's. The browser keeps its own copy, so the page still opens in the right colours.
 */
export function AccountTheme() {
  const { theme, setTheme } = useTheme();
  const { profile, patch } = useProfile();
  const latest = useRef(theme);
  latest.current = theme;

  useEffect(() => {
    if (!profile || !('theme' in profile)) return; // still loading, or an older server
    if (profile.theme === theme) { themeSaved(); return; }
    if (profile.theme && !themeIsUnsaved()) { setTheme(profile.theme); return; }
    saveTheme(theme).then(() => {
      if (latest.current === theme) themeSaved(); else markThemeUnsaved(); // switched again meanwhile
      patch({ theme });
    }, () => { /* this browser remembers it, and tries again the next time the app opens */ });
  }, [profile, theme, setTheme, patch]);

  return null;
}
