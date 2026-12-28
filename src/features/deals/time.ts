/** "now", "5m", "3h", "2d", then a short date, like a post on X. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const secs = Math.max(0, Math.round((now.getTime() - then.getTime()) / 1000));
  if (secs < 60) return 'now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const sameYear = then.getFullYear() === now.getFullYear();
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** The vote after pressing up (1) or down (-1): pressing the same arrow again clears it. */
export const nextVote = (current: -1 | 0 | 1, pressed: -1 | 1): -1 | 0 | 1 => (current === pressed ? 0 : pressed);

/** Score shown right after a press, before the server answers. */
export const optimisticScore = (score: number, from: -1 | 0 | 1, to: -1 | 0 | 1) => score - from + to;

/** Only http(s) links are shown as links; anything else stays plain text. */
export const safeLink = (url: string | null): string | null => {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
};
