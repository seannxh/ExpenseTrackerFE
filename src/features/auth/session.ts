/** Lightweight client-side view of the signed-in user (derived from the JWT + a stored display name). */
export type SessionUser = { name: string; email: string };

const decode = (token: string): Record<string, unknown> => {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  } catch {
    return {};
  }
};

export const saveDisplayName = (name: string) => {
  try { if (name.trim()) localStorage.setItem('displayName', name.trim()); } catch { /* ignore */ }
};

export const getSessionUser = (): SessionUser | null => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  const claims = decode(token);
  const email = String(claims.sub ?? claims.email ?? '');
  const stored = localStorage.getItem('displayName');
  const name = stored || (email ? email.split('@')[0] : 'there');
  return { name, email };
};

/** True when the JWT has an exp claim in the past. */
export const isTokenExpired = (token: string) => {
  const exp = Number(decode(token).exp);
  return Number.isFinite(exp) && exp * 1000 < Date.now();
};

/** Backend origin without the /api suffix (used for the Google OAuth redirect). */
export const backendOrigin = () =>
  String(import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '').replace(/\/api$/, '');
