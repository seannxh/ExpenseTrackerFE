import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { AxiosError } from 'axios';

// The tests run outside a browser, so give them small stand-ins for what the sign-in code touches.
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;
const assign = vi.fn();
vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=abc' });
vi.stubGlobal('window', { location: { pathname: '/dashboard', assign } });
vi.stubEnv('VITE_API_URL', '/api');

const { API } = await import('./authService');
const { isSignedIn, markSignedIn } = await import('./session');

/** Answers each request by its URL: a number is an HTTP error status, 'timeout' is no answer at all. */
const backend = (answers: Record<string, number | 'timeout'>): AxiosAdapter => async (config: InternalAxiosRequestConfig) => {
  const answer = answers[config.url ?? ''];
  if (answer === 'timeout') throw new AxiosError('timeout', 'ECONNABORTED', config);
  const response = { data: {}, status: answer ?? 200, statusText: '', headers: {}, config };
  if (response.status >= 400) throw new AxiosError('failed', undefined, config, null, response);
  return response;
};

describe('refreshing an expired session', () => {
  beforeEach(() => {
    store.clear();
    assign.mockClear();
    markSignedIn('sean@example.com');
  });

  it('stays signed in when the refresh gets no answer (the server is waking up)', async () => {
    API.defaults.adapter = backend({ '/auth/me': 401, '/auth/refresh': 'timeout' });
    await expect(API.get('/auth/me')).rejects.toBeTruthy();
    expect(isSignedIn()).toBe(true);
    expect(assign).not.toHaveBeenCalled();
  });

  it('signs out when the refresh says the session is gone', async () => {
    API.defaults.adapter = backend({ '/auth/me': 401, '/auth/refresh': 401 });
    await expect(API.get('/auth/me')).rejects.toBeTruthy();
    expect(isSignedIn()).toBe(false);
    expect(assign).toHaveBeenCalledWith('/login');
  });
});
