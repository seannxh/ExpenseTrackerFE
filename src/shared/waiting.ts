/**
 * What the app is waiting on the server for. Anything that changes data starts a wait here, and WaitScreen shows it
 * if it takes long enough to notice.
 */
type Wait = { title: string; atOnce?: boolean };
export type Waiting = {
  title: string | null;
  /** Show the screen now instead of giving the wait a moment to finish first. */ atOnce: boolean;
  /** The server was asleep and is starting up. */ waking: boolean;
};

let waits: Wait[] = [];
let state: Waiting = { title: null, atOnce: false, waking: false };
const listeners = new Set<() => void>();

const update = (change: Partial<Waiting>) => {
  const next = { ...state, ...change };
  if (next.title === state.title && next.atOnce === state.atOnce && next.waking === state.waking) return;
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
export const startWait = (title: string, atOnce = false) => {
  const wait: Wait = { title, atOnce };
  waits.push(wait);
  const show = () => update({ title: waits[0]?.title ?? null, atOnce: waits.some((w) => w.atOnce) });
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

/** Signing in is one wait, from the button (or from coming back from Google) until the first page has its numbers. */
const ARRIVE_WITHIN_MS = 20_000; // a page that never says it's ready can't keep the screen up
let endArrival: (() => void) | null = null;
let tooLong: ReturnType<typeof setTimeout> | undefined;

export const startArriving = (title: string, atOnce = false) => { endArrival ??= startWait(title, atOnce); };
/** Signed in: the first page is loading. */
export const nearlyThere = () => { if (endArrival) tooLong = setTimeout(arrived, ARRIVE_WITHIN_MS); };
/** The first page is ready, or signing in didn't work. */
export const arrived = () => {
  clearTimeout(tooLong);
  endArrival?.();
  endArrival = null;
};

/** Runs by itself, already shows its result before the server answers, or (chat) has its own place to say it's thinking. */
const QUIET = /auth\/refresh$|messages\/with\/.+\/read$|crypto\/refresh$|bank\/sync$|deals\/\d+\/(vote|save)$|profile\/privacy$|(^|\/)chat$/;

const TITLES: [RegExp, string][] = [
  [/auth\/(login|oauth\/exchange)$/, 'Signing you in'],
  [/auth\/signup$/, 'Creating your account'],
  [/auth\/logout$/, 'Signing you out'],
  [/auth\/forgot-password$/, 'Sending your reset link'],
  [/auth\/(reset|change)-password$/, 'Saving your new password'],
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
