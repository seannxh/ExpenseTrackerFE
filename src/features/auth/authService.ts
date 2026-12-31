import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { installGetCache } from '@/shared/getCache';
import { clearSession, isSignedIn, markSignedIn } from './session';
import { isDemo } from '@/demo/flag';
import { arrived, during, nearlyThere, setWaking, startArriving, waitTitle } from '@/shared/waiting';

/**
 * How sign-in works: the backend keeps a random session ID and refresh ID in HttpOnly cookies that page scripts
 * can't read, and the browser sends them by itself (withCredentials). Because of that, every change request also carries a CSRF
 * token: axios copies the readable XSRF-TOKEN cookie into the X-XSRF-TOKEN header (withXSRFToken).
 * This file never sees either ID.
 */

/** Base URL MUST end in /api. In production it's just "/api": Vercel forwards it to the backend (see vercel.json). */
const rawBase = import.meta.env.VITE_API_URL;
if (!rawBase) throw new Error('VITE_API_URL is not defined. Example: /api or http://localhost:5000/api');

export const API = axios.create({
  baseURL: rawBase.replace(/\/+$/, ''), // trim trailing slash
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

/** Short GET cache: revisiting a tab is instant. Cleared by any change, a 401 and signing out. */
export const getCache = installGetCache(API);

/** -------- Types -------- */
/** Sign-in endpoints answer with who signed in; the IDs themselves stay in cookies. */
export type AuthResponse = { email?: string };
export type LoginCredentials = { email: string; password: string };
export type SignupCredentials = { name: string; email: string; password: string };
export type UpdateUserData = { name?: string; email?: string; password?: string; currentPassword?: string; monthlyTakeHome?: number | null; subscriptionAlerts?: boolean };

/** -------- CSRF -------- */
const READ_ONLY = ['get', 'head', 'options'];
const hasCsrfCookie = () => document.cookie.split('; ').some((c) => c.startsWith('XSRF-TOKEN='));

/** -------- Waking the server --------
 * It sleeps after about 15 quiet minutes and takes a minute or two to start. A change sent to a sleeping server can
 * time out halfway, so wake it with a harmless read first, and send the change once. */
const NAP_MS = 10 * 60_000;
const WAKE_FOR_MS = 150_000;
const WAKE_AGAIN_MS = 4000;
let answeredAt = 0;
const mayBeAsleep = () => !isDemo && Date.now() - answeredAt > NAP_MS;

/** Resolves once the server answers. Only a gateway saying "not up yet" is asked again; any other failure is passed on. */
export const wakeServer = async () => {
  if (!mayBeAsleep()) return;
  const giveUpAt = Date.now() + WAKE_FOR_MS;
  setWaking(true);
  try {
    for (;;) {
      try {
        await API.get('/auth/csrf');
        return;
      } catch (err) {
        if (![502, 503, 504].includes((err as AxiosError).response?.status ?? 0) || Date.now() > giveUpAt) throw err;
        await new Promise((r) => setTimeout(r, WAKE_AGAIN_MS));
      }
    }
  } finally {
    setWaking(false);
  }
};

/** Before the first change request, ask the backend for a CSRF cookie so axios has something to copy. */
API.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const changesData = !READ_ONLY.includes((config.method ?? 'get').toLowerCase());
  if (changesData && !isDemo) {
    await wakeServer();
    if (!hasCsrfCookie()) await API.get('/auth/csrf');
  }
  return config;
});

/** -------- Refresh on 401 --------
 * The session ID lasts 2 hours. When it runs out, the backend answers 401, we trade the refresh ID (30 days)
 * for a new pair, and repeat the request. */
type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// One refresh at a time: requests that fail together all wait for the same refresh.
let refreshing: Promise<unknown> | null = null;
const refreshSession = () => (refreshing ??= API.post('/auth/refresh').finally(() => { refreshing = null; }));

API.interceptors.response.use(
  (r) => { answeredAt = Date.now(); return r; },
  async (err: AxiosError) => {
    if (err.response && err.response.status < 500) answeredAt = Date.now();
    const original = err.config as RetryConfig | undefined;
    // Credential/recovery calls report their own 401s; only refresh-and-retry for everything else.
    const isAuthCall = /\/auth\/(login|signup|refresh|oauth\/exchange|forgot-password|reset-password)/.test(String(original?.url ?? ''));
    if (err.response?.status !== 401 || !original || original._retry || isAuthCall) {
      return Promise.reject(err);
    }
    original._retry = true;
    try {
      await refreshSession(); // the backend swaps both cookies for new ones
    } catch (e) {
      // The refresh didn't get an answer (the server is waking up, or the network dropped): the refresh ID is
      // still good, so stay signed in and let the page show its error. Only a 401 means the session is gone.
      if ((e as AxiosError).response?.status !== 401) {
        return Promise.reject(err);
      }
      // Another tab may have refreshed a moment earlier and already set new cookies, so try once with those.
      try {
        return await API(original);
      } catch {
        signedOut();
        return Promise.reject(e);
      }
    }
    return API(original);
  },
);

declare module 'axios' {
  interface AxiosRequestConfig {
    /** This change shows its wait where it happens, such as in the chat, so the loading screen stays away. */
    quiet?: boolean;
  }
}

/** Every change shows the loading screen if it takes a while, from here so that no button can be forgotten. */
for (const method of ['post', 'put', 'patch', 'delete'] as const) {
  const send = API[method] as (url: string, ...rest: unknown[]) => Promise<unknown>;
  API[method] = ((url: string, ...rest: unknown[]) => {
    const config = rest[method === 'delete' ? 0 : 1] as { quiet?: boolean } | undefined;
    const title = config?.quiet ? null : waitTitle(method, url);
    return title ? during(title, () => send(url, ...rest)) : send(url, ...rest);
  }) as never;
}

/** The session is gone for good (expired, signed out elsewhere, or a password change): go to the login page. */
const signedOut = () => {
  const wasSignedIn = isSignedIn(); // a late answer after pressing Sign out shouldn't pull them off the front page
  clearSession();
  if (wasSignedIn && !isDemo && !/^\/(login|signup|forgot-password|reset-password|oauth2)/.test(window.location.pathname)) {
    window.location.assign('/login');
  }
};

/** -------- Auth endpoints aligned to Swagger -------- */

/** Login, signup and Google sign-in all end the same way: remember who signed in (not the IDs). */
const signIn = async (path: '/auth/login' | '/auth/signup' | '/auth/oauth/exchange', body: object, fallbackEmail = '') => {
  startArriving(waitTitle('post', path) ?? 'Signing you in');
  try {
    const res = await API.post<AuthResponse>(path, body, {
      headers: { 'Content-Type': 'application/json' },
    });
    const email = res.data?.email || fallbackEmail;
    markSignedIn(email);
    nearlyThere();
    return { email };
  } catch (err) {
    arrived();
    throw err;
  }
};

export const login = (credentials: LoginCredentials) => signIn('/auth/login', credentials, credentials.email);

export const signup = (credentials: SignupCredentials) => signIn('/auth/signup', credentials, credentials.email);

/** Trades the one-time code from the Google sign-in redirect for session cookies. */
export const exchangeOAuthCode = (code: string) => signIn('/auth/oauth/exchange', { code });

export const updateUser = async (data: UpdateUserData): Promise<void> => {
  await API.put('/auth/update', data, { headers: { 'Content-Type': 'application/json' } });
};

/** Light or dark mode. The page has already changed colour, so this goes through `request`, which shows no loading screen. */
export const saveTheme = async (theme: 'light' | 'dark'): Promise<void> => {
  await API.request({ method: 'put', url: '/auth/update', data: { theme } });
};

export const deleteUser = async (): Promise<void> => {
  await API.delete('/auth/delete');
  clearSession();
};

/** -------- Account & recovery endpoints -------- */
export type Profile = {
  id: number;
  name: string;
  email: string;
  avatarUrl?: string | null;
  oauthUser: boolean;
  createdAt?: string;
  /** Present once the backend supports it; null/0 means "not set". */
  monthlyTakeHome?: number | null;
  /** Emails before a subscription renews. Missing on older backends. */
  subscriptionAlerts?: boolean;
  /** Alerts only go to addresses the user has proven they own. */
  emailVerified?: boolean;
  /** null: never chosen. Missing on older backends. */
  theme?: 'light' | 'dark' | null;
};

export const getMe = async (signal?: AbortSignal) => (await API.get<Profile>('/auth/me', { signal })).data;

export const forgotPassword = async (email: string) =>
  (await API.post<{ message: string }>('/auth/forgot-password', { email })).data;

export const resetPassword = async (token: string, newPassword: string) =>
  (await API.post<{ message: string }>('/auth/reset-password', { token, newPassword })).data;

export const changePassword = async (currentPassword: string, newPassword: string) =>
  (await API.post<{ message: string }>('/auth/change-password', { currentPassword, newPassword })).data;

/** Revokes the session server-side and deletes the cookies. Answers whether the server confirmed it. */
export const logoutRemote = async (allDevices = false) => {
  try {
    await API.post('/auth/logout', { allDevices });
    return true;
  } catch {
    return false;
  }
};

export const signout = () => {
  getCache.clear();
  // Clear only session data: preferences such as the theme should survive signing out.
  clearSession();
  sessionStorage.clear();
};
