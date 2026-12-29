import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

/**
 * Remembers GET answers for a short time, so going back to a tab shows it at once instead of asking the server again.
 * Any change (POST, PUT, PATCH, DELETE) and any 401 clears everything, so you never see your own edits go missing.
 * Live data (messages, unread counts, sign-in) is never cached.
 */
export const CACHE_MS = 30_000;
const SKIP = /(^|\/)(auth|messages|unread|notifications|csrf|requests|username-check)(\/|$|\?)/i;

type Entry = { at: number; response: AxiosResponse };

export function keyOf(config: Pick<InternalAxiosRequestConfig, 'url' | 'params'>): string {
  const params = config.params ? JSON.stringify(config.params, Object.keys(config.params).sort()) : '';
  return `${config.url ?? ''}?${params}`;
}

export function cacheable(config: Pick<InternalAxiosRequestConfig, 'method' | 'url' | 'responseType'>): boolean {
  return (config.method ?? 'get').toLowerCase() === 'get' && !SKIP.test(config.url ?? '') && config.responseType !== 'blob';
}

export function installGetCache(api: AxiosInstance, now: () => number = Date.now) {
  const entries = new Map<string, Entry>();
  const network = axios.getAdapter(api.defaults.adapter);
  api.defaults.adapter = async (config) => {
    if (!cacheable(config)) {
      try {
        const res = await network(config);
        if ((config.method ?? 'get').toLowerCase() !== 'get') entries.clear();
        return res;
      } catch (err) {
        if ((config.method ?? 'get').toLowerCase() !== 'get' || axios.isAxiosError(err) && err.response?.status === 401) entries.clear();
        throw err;
      }
    }
    const key = keyOf(config);
    const hit = entries.get(key);
    if (hit && now() - hit.at < CACHE_MS) return { ...hit.response, config };
    const res = await network(config);
    entries.set(key, { at: now(), response: res });
    return res;
  };
  return { clear: () => entries.clear(), size: () => entries.size };
}
