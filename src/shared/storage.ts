import { isDemo } from '@/demo/flag';

/** A stand-in for localStorage that forgets everything when the page closes. */
function inMemory(): Storage {
  const items = new Map<string, string>();
  return {
    get length() { return items.size; },
    clear: () => items.clear(),
    getItem: (k) => items.get(k) ?? null,
    key: (i) => [...items.keys()][i] ?? null,
    removeItem: (k) => { items.delete(k); },
    setItem: (k, v) => { items.set(k, String(v)); },
  };
}

const demoStorage = isDemo ? inMemory() : null;

/**
 * Where this browser keeps who is signed in and their saved numbers. The demo is served from the same address
 * as the real app, so it gets its own storage: opening it never signs anyone in or touches their saved numbers.
 */
export const storage = () => demoStorage ?? localStorage;
