import { beforeEach, describe, expect, it } from 'vitest';

// The tests run outside a browser, so give them a small stand-in for localStorage.
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
} as Storage;

const { readSaved, writeSaved } = await import('./savedNumbers');
const { clearSession, markSignedIn } = await import('@/features/auth/session');

describe('saved numbers', () => {
  beforeEach(() => store.clear());

  it('shows each person only their own numbers', () => {
    writeSaved('netWorth', 'sam@example.com', { netWorth: 100 });
    expect(readSaved('netWorth', 'sam@example.com')?.data).toEqual({ netWorth: 100 });
    expect(readSaved('netWorth', 'ana@example.com')).toBeNull();
    expect(readSaved('netWorth', undefined)).toBeNull();
  });

  it('forgets them on sign-out and when someone else signs in', () => {
    markSignedIn('sam@example.com');
    writeSaved('expenses', 'sam@example.com', [1, 2]);
    markSignedIn('sam@example.com');
    expect(readSaved('expenses', 'sam@example.com')).not.toBeNull();

    markSignedIn('ana@example.com');
    expect(readSaved('expenses', 'sam@example.com')).toBeNull();

    writeSaved('expenses', 'ana@example.com', [3]);
    clearSession();
    expect(readSaved('expenses', 'ana@example.com')).toBeNull();
  });
});
