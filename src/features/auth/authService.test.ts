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

const { API, forgotPassword, logoutRemote } = await import('./authService');
const { currentWait } = await import('@/shared/waiting');
const { isSignedIn, markSignedIn } = await import('./session');

/** Answers each request by its URL: a number is an HTTP error status, 'timeout' is no answer at all. */
const backend = (answers: Record<string, number | 'timeout'>): AxiosAdapter => async (config: InternalAxiosRequestConfig) => {
  const answer = answers[config.url ?? ''];
  if (answer === 'timeout') throw new AxiosError('timeout', 'ECONNABORTED', config);
  const response = { data: {}, status: answer ?? 200, statusText: '', headers: {}, config };
  if (response.status >= 400) throw new AxiosError('failed', undefined, config, null, response);
  return response;
};

// First in the file: it needs a server that hasn't answered anything yet.
describe('a sleeping server', () => {
  it('is woken with a read, and the change is sent once', async () => {
    vi.useFakeTimers();
    const asked: string[] = [];
    let naps = 2;
    API.defaults.adapter = async (config) => {
      asked.push(`${config.method} ${config.url}`);
      return backend({ '/auth/csrf': naps-- > 0 ? 502 : 200 })(config);
    };
    const sent = forgotPassword('sean@example.com');
    await vi.advanceTimersByTimeAsync(0);
    expect(currentWait()).toMatchObject({ title: 'Sending your reset link', waking: true });
    await vi.advanceTimersByTimeAsync(10_000);
    await sent;
    expect(asked).toEqual(['get /auth/csrf', 'get /auth/csrf', 'get /auth/csrf', 'post /auth/forgot-password']);
    expect(currentWait()).toMatchObject({ title: null, waking: false });
    vi.useRealTimers();
  });

  it('says so when signing out could not be confirmed', async () => {
    API.defaults.adapter = backend({ '/auth/logout': 500 });
    expect(await logoutRemote()).toBe(false);
    API.defaults.adapter = backend({});
    expect(await logoutRemote()).toBe(true);
  });
});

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

  it('leaves someone who just signed out on the front page', async () => {
    store.clear();
    API.defaults.adapter = backend({ '/unread': 401, '/auth/refresh': 401 });
    await expect(API.get('/unread')).rejects.toBeTruthy();
    expect(assign).not.toHaveBeenCalled();
  });
});

describe('the loading screen', () => {
  it('covers a change, but not one that shows its own wait', async () => {
    const titles: (string | null)[] = [];
    API.defaults.adapter = async (config) => { titles.push(currentWait().title); return backend({})(config); };
    await API.post('expenses/create', {});
    await API.post('expenses/create', {}, { quiet: true });
    await API.delete('expenses/4', { quiet: true });
    await API.post('messages', { to: 'maya', body: 'hi' });
    expect(titles).toEqual(['Adding to your expenses', null, null, null]);
  });
});
