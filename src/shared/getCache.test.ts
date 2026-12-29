import { describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { CACHE_MS, cacheable, installGetCache } from './getCache';

function setup() {
  const api = axios.create();
  const calls: string[] = [];
  api.defaults.adapter = async (config) => {
    calls.push(`${config.method} ${config.url}`);
    return { data: { n: calls.length }, status: 200, statusText: 'OK', headers: {}, config };
  };
  let t = 0;
  const cache = installGetCache(api, () => t);
  return { api, calls, cache, tick: (ms: number) => { t += ms; } };
}

describe('getCache', () => {
  it('answers a repeat GET from memory until it goes stale', async () => {
    const { api, calls, tick } = setup();
    expect((await api.get('budgets')).data.n).toBe(1);
    expect((await api.get('budgets')).data.n).toBe(1);
    expect(calls).toHaveLength(1);
    tick(CACHE_MS);
    expect((await api.get('budgets')).data.n).toBe(2);
  });

  it('keeps different params apart', async () => {
    const { api, calls } = setup();
    await api.get('expenses/myexpense', { params: { page: 0 } });
    await api.get('expenses/myexpense', { params: { page: 1 } });
    expect(calls).toHaveLength(2);
  });

  it('forgets everything after any change', async () => {
    const { api, calls } = setup();
    await api.get('budgets');
    await api.post('budgets', {});
    await api.get('budgets');
    expect(calls.filter((c) => c === 'get budgets')).toHaveLength(2);
  });

  it('never caches live data', () => {
    for (const url of ['messages', 'messages/unread', '/auth/me', 'friends/requests', 'profile/username-check'])
      expect(cacheable({ method: 'get', url })).toBe(false);
    expect(cacheable({ method: 'get', url: 'deals' })).toBe(true);
    expect(cacheable({ method: 'get', url: 'expenses/export', responseType: 'blob' })).toBe(false);
    vi.restoreAllMocks();
  });
});
