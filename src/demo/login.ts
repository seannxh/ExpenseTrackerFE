import type { MouseEvent } from 'react';
import { startWait } from '@/shared/waiting';

/**
 * The login to share with anyone who wants a look around. It isn't an account on the server, and the password isn't a
 * secret: it opens the sample-data app, which runs in the visitor's own browser. So everyone gets a fresh copy, and
 * nobody can reach real people, send anything or run up a bill from it.
 */
export const DEMO_LOGIN = { username: 'demo', password: 'ledgerly' };
export const DEMO_URL = '/demo/index.html';

export const isDemoUsername = (username: string) => username.trim().toLowerCase() === DEMO_LOGIN.username;
export const isDemoLogin = (username: string, password: string) => isDemoUsername(username) && password === DEMO_LOGIN.password;

const GIVE_UP_MS = 20_000;

/** Opens the demo in this tab. If that takes a moment, the loading screen shows. */
export const openDemo = () => {
  const end = startWait('Opening the demo');
  setTimeout(end, GIVE_UP_MS);
  window.addEventListener('pageshow', end, { once: true }); // Back from the demo can restore this page as it was
  window.location.assign(DEMO_URL);
};

/** For a link to the demo: opening it in a new tab works as usual. */
export const followDemoLink = (e: MouseEvent<HTMLAnchorElement>) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openDemo();
};
