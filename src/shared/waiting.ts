/**
 * What the app is waiting on the server for. Anything that changes data starts a wait here, and WaitScreen shows it
 * if it takes long enough to notice.
 */
type Wait = { title: string };
export type Waiting = { title: string | null; /** The server was asleep and is starting up. */ waking: boolean };

let waits: Wait[] = [];
let state: Waiting = { title: null, waking: false };
const listeners = new Set<() => void>();

const update = (change: Partial<Waiting>) => {
  const next = { ...state, ...change };
  if (next.title === state.title && next.waking === state.waking) return;
  state = next;
  listeners.forEach((tell) => tell());
};

export const currentWait = () => state;
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const setWaking = (waking: boolean) => update({ waking });

/** Starts a wait and returns the function that ends it. The one that started first names the screen. */
export const startWait = (title: string) => {
  const wait = { title };
  waits.push(wait);
  const show = () => update({ title: waits[0]?.title ?? null });
  show();
  return () => {
    waits = waits.filter((w) => w !== wait);
    show();
  };
};

/** Waits for `work`, whether it succeeds or fails. Use it to give several requests one name. */
export const during = async <T,>(title: string, work: () => Promise<T>): Promise<T> => {
  const end = startWait(title);
  try { return await work(); } finally { end(); }
};

/** Runs by itself, already shows its result before the server answers, or (chat) has its own place to say it's thinking. */
const QUIET = /auth\/refresh$|messages\/with\/.+\/read$|crypto\/refresh$|bank\/sync$|deals\/\d+\/(vote|save)$|profile\/privacy$|(^|\/)chat$/;

const TITLES: [RegExp, string][] = [
  [/auth\/(login|oauth\/exchange)$/, 'Signing you in'],
  [/auth\/signup$/, 'Creating your account'],
  [/auth\/logout$/, 'Signing you out'],
  [/auth\/forgot-password$/, 'Sending your reset link'],
  [/auth\/delete$/, 'Deleting your account'],
  [/receipts\/scan$/, 'Reading your receipt'],
  [/expenses\/(create|import)$/, 'Adding to your expenses'],
  [/bank\/(connect|link-token)$/, 'Connecting your bank'],
  [/assets\/sync$/, 'Updating your balances'],
  [/revalue$/, 'Working out an estimate'],
  [/assets\/\d+\/photo$/, 'Looking for a photo'],
  [/(^|\/)messages$/, 'Sending your message'],
  [/report$/, 'Sending your report'],
];

/** The words to show while a request that changes something is running, or null when it shouldn't hold anyone up. */
export const waitTitle = (method: string, url: string): string | null => {
  if (QUIET.test(url)) return null;
  const named = TITLES.find(([pattern]) => pattern.test(url));
  if (named) return named[1];
  return method === 'delete' ? 'Removing it' : 'Saving';
};
