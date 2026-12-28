import { beforeEach, describe, expect, it } from 'vitest';

// The tests run outside a browser, so give them a tiny stand-in for localStorage.
const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
} as Storage;

const { clearSession, getSessionUser, isSignedIn, markSignedIn } = await import('./session');

describe('session', () => {
  beforeEach(() => store.clear());

  it('remembers who signed in, never a token', () => {
    store.set('token', 'old.jwt.value');
    markSignedIn('  Sam@Example.com ');
    expect(isSignedIn()).toBe(true);
    expect(getSessionUser()).toEqual({ name: 'sam', email: 'sam@example.com' });
    expect(store.has('token')).toBe(false);
  });

  it('forgets everything on sign-out', () => {
    markSignedIn('sam@example.com');
    store.set('displayName', 'Sam');
    clearSession();
    expect(isSignedIn()).toBe(false);
    expect(getSessionUser()).toBeNull();
    expect(store.size).toBe(0);
  });
});
