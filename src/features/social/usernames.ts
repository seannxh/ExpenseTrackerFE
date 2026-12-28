/* Same rules as the backend's UsernameRules, so the form can say what's wrong before asking the server. */

export const MIN = 3;
export const MAX = 20;
const ALLOWED = /^[a-z0-9_]+$/;

/** Trims, drops one leading @ and lowercases. */
export const normalizeUsername = (raw: string) => raw.trim().replace(/^@/, '').toLowerCase();

/** null when it looks fine (the server still decides if it's taken or reserved). */
export function usernameProblem(normalized: string): string | null {
  if (normalized.length < MIN || normalized.length > MAX) return `Usernames are ${MIN} to ${MAX} characters.`;
  if (!ALLOWED.test(normalized)) return 'Use only letters, numbers and underscores.';
  return null;
}

export const handle = (username: string) => `@${username}`;

/** "Mar 3" for a date within a year, otherwise "Mar 3, 2027". */
export function friendlyDate(iso: string, now = new Date()) {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** "2:14 PM" today, otherwise the date. */
export function messageTime(iso: string, now = new Date()) {
  const d = new Date(iso);
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : friendlyDate(iso, now);
}
