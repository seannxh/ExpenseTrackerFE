import { clearSaved } from '@/shared/savedNumbers';
import { storage } from '@/shared/storage';
import { isDemo } from '@/demo/flag';

/**
 * Lightweight client-side view of the signed-in user. The session lives in HttpOnly cookies this code can't read,
 * so the app remembers only who signed in (an email, not a secret) to decide which pages to show. The backend
 * still checks the cookie on every request.
 */
export type SessionUser = { name: string; email: string };

const SESSION_KEY = 'sessionEmail';
/** Belongs to whoever is signed in, so it goes when they do. The theme itself stays with the browser. */
export const THEME_UNSAVED_KEY = 'themeUnsaved';

export const saveDisplayName = (name: string) => {
  try { if (name.trim()) storage().setItem('displayName', name.trim()); } catch { /* ignore */ }
};

export const markSignedIn = (email: string) => {
  // Older versions kept JWTs here; make sure none are left behind.
  ['token', 'refreshToken'].forEach((k) => storage().removeItem(k));
  const who = email.trim().toLowerCase();
  // Another person signing in on this device never sees the last person's saved numbers.
  clearSaved(who);
  storage().setItem(SESSION_KEY, who);
};

export const clearSession = () => {
  if (isDemo) return; // the demo is always open as its sample person
  ['token', 'refreshToken', 'displayName', SESSION_KEY, THEME_UNSAVED_KEY].forEach((k) => storage().removeItem(k));
  clearSaved();
};

export const isSignedIn = () => !!storage().getItem(SESSION_KEY);

export const getSessionUser = (): SessionUser | null => {
  const email = storage().getItem(SESSION_KEY);
  if (!email) return null;
  const name = storage().getItem('displayName') || email.split('@')[0] || 'there';
  return { name, email };
};

/**
 * Backend origin without the /api suffix, for the Google sign-in link. Google sign-in goes straight to the
 * backend, so this needs a full URL: VITE_BACKEND_URL, or VITE_API_URL when that is a full URL.
 */
export const backendOrigin = () => {
  const explicit = String(import.meta.env.VITE_BACKEND_URL ?? '').replace(/\/+$/, '');
  if (explicit) return explicit;
  return String(import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '').replace(/\/api$/, '');
};
