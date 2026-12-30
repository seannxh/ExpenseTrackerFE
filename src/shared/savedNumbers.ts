import { storage } from './storage';

/**
 * The last numbers each page loaded, kept on this device so they can show at once while the server wakes up.
 * Each entry belongs to one signed-in email; nothing is read for anyone else, and it's all removed on sign-out
 * and when a different person signs in.
 */
const PREFIX = 'saved:';

type Entry<T> = { at: string; data: T };

const keyFor = (kind: string, email: string) => `${PREFIX}${kind}:${email}`;

export function readSaved<T>(kind: string, email: string | undefined): Entry<T> | null {
  if (!email) return null;
  try {
    const raw = storage().getItem(keyFor(kind, email));
    return raw ? (JSON.parse(raw) as Entry<T>) : null;
  } catch {
    return null;
  }
}

export function writeSaved<T>(kind: string, email: string | undefined, data: T) {
  if (!email) return;
  try {
    storage().setItem(keyFor(kind, email), JSON.stringify({ at: new Date().toISOString(), data }));
  } catch {
    // Storage full or blocked: the page still works, it just can't show saved numbers next time.
  }
}

/** Removes every saved entry, or every one that isn't for `keepEmail`. */
export function clearSaved(keepEmail?: string) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage().length; i++) {
      const k = storage().key(i);
      if (k?.startsWith(PREFIX) && (!keepEmail || !k.endsWith(`:${keepEmail}`))) keys.push(k);
    }
    keys.forEach((k) => storage().removeItem(k));
  } catch {
    // ignore
  }
}
